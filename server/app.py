"""Zero-dependency pure Python asyncio HTTP + HTTPS + RFC6455 WebSocket server."""

from __future__ import annotations

import asyncio
import base64
import hashlib
import json
import mimetypes
import ssl
import struct
import time
import urllib.parse
from pathlib import Path
from typing import Any, Dict, Optional, Set, Tuple

from server.certs import ensure_self_signed_cert, get_lan_ip
from server.llm_engine import (
    LEVEL_PROFILES,
    chat_with_npc,
    evaluate_shadowing,
    generate_npc_demo_dialogue,
    generate_parent_report,
    generate_scene_draft_from_request,
    test_llm_connection,
    transcribe_child_audio,
)
from server.storage import Storage
from server.tts_engine import HAS_EDGE_TTS, synthesize_speech_mp3

WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


class WebSocketClient:
    def __init__(
        self,
        reader: asyncio.StreamReader,
        writer: asyncio.StreamWriter,
        room: str,
        role: str,
    ) -> None:
        self.reader = reader
        self.writer = writer
        self.room = room
        self.role = role
        self.closed = False
        self._send_lock = asyncio.Lock()

    async def send_json(self, data: Dict[str, Any]) -> None:
        if self.closed:
            return
        payload = json.dumps(data, ensure_ascii=False).encode("utf-8")
        await self.send_frame(0x1, payload)

    async def send_frame(self, opcode: int, payload: bytes) -> None:
        if self.closed:
            return
        header = bytearray()
        header.append(0x80 | (opcode & 0x0F))
        length = len(payload)
        if length < 126:
            header.append(length)
        elif length < 65536:
            header.append(126)
            header.extend(struct.pack("!H", length))
        else:
            header.append(127)
            header.extend(struct.pack("!Q", length))

        try:
            async with self._send_lock:
                self.writer.write(bytes(header) + payload)
                await self.writer.drain()
        except Exception:
            self.closed = True

    async def recv_text(self) -> Optional[str]:
        while not self.closed:
            try:
                head = await self.reader.readexactly(2)
            except (asyncio.IncompleteReadError, ConnectionError, OSError):
                self.closed = True
                return None

            b1, b2 = head[0], head[1]
            opcode = b1 & 0x0F
            masked = bool(b2 & 0x80)
            length = b2 & 0x7F

            try:
                if length == 126:
                    length = struct.unpack("!H", await self.reader.readexactly(2))[0]
                elif length == 127:
                    length = struct.unpack("!Q", await self.reader.readexactly(8))[0]

                mask_key = await self.reader.readexactly(4) if masked else b""
                data = await self.reader.readexactly(length) if length else b""
            except (asyncio.IncompleteReadError, ConnectionError, OSError):
                self.closed = True
                return None

            if masked and mask_key:
                data = bytes(b ^ mask_key[i % 4] for i, b in enumerate(data))

            if opcode == 0x8:  # Close
                self.closed = True
                return None
            if opcode == 0x9:  # Ping
                await self.send_frame(0xA, data)
                continue
            if opcode == 0xA:  # Pong
                continue
            if opcode in (0x1, 0x0):
                return data.decode("utf-8", errors="replace")
        return None


class RoomHub:
    """Manages pairing between TV big-screen clients and Mobile camera controllers."""

    def __init__(self) -> None:
        self.rooms: Dict[str, Set[WebSocketClient]] = {}

    def join(self, client: WebSocketClient) -> None:
        self.rooms.setdefault(client.room, set()).add(client)

    def leave(self, client: WebSocketClient) -> None:
        peers = self.rooms.get(client.room)
        if peers:
            peers.discard(client)
            if not peers:
                self.rooms.pop(client.room, None)

    def room_counts(self, room: str) -> Dict[str, int]:
        peers = self.rooms.get(room, set())
        tv_count = sum(1 for p in peers if p.role == "tv" and not p.closed)
        mobile_count = sum(1 for p in peers if p.role == "mobile" and not p.closed)
        return {"tv": tv_count, "mobile": mobile_count}

    async def broadcast_presence(self, room: str) -> None:
        counts = self.room_counts(room)
        msg = {"type": "presence", "room": room, "counts": counts}
        await self.broadcast(room, msg)

    async def broadcast(
        self,
        room: str,
        message: Dict[str, Any],
        exclude: Optional[WebSocketClient] = None,
        target_role: Optional[str] = None,
    ) -> None:
        peers = list(self.rooms.get(room, set()))
        for peer in peers:
            if peer is exclude or peer.closed:
                continue
            if target_role and peer.role != target_role:
                continue
            await peer.send_json(message)


class WonderEnglishServer:
    def __init__(self, root_dir: Path, http_port: int = 8080, https_port: int = 8443) -> None:
        self.root_dir = root_dir
        self.started_at = time.time()
        self.web_dir = root_dir / "web"
        self.data_dir = root_dir / "data"
        self.http_port = http_port
        self.https_port = https_port
        self.lan_ip = get_lan_ip()
        self.storage = Storage(self.data_dir)
        self.hub = RoomHub()

    async def handle_client(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        try:
            request_line = await asyncio.wait_for(reader.readline(), timeout=15)
            if not request_line:
                writer.close()
                return
            parts = request_line.decode("utf-8", errors="replace").strip().split(" ")
            if len(parts) < 2:
                writer.close()
                return
            method, raw_target = parts[0].upper(), parts[1]

            headers: Dict[str, str] = {}
            while True:
                line = await asyncio.wait_for(reader.readline(), timeout=10)
                if not line or line in (b"\r\n", b"\n"):
                    break
                decoded = line.decode("utf-8", errors="replace").strip()
                if ":" in decoded:
                    k, v = decoded.split(":", 1)
                    headers[k.strip().lower()] = v.strip()

            parsed = urllib.parse.urlsplit(raw_target)
            path = parsed.path
            query = urllib.parse.parse_qs(parsed.query)

            # Handle WebSocket upgrade
            if headers.get("upgrade", "").lower() == "websocket" and path == "/ws":
                await self._handle_websocket(reader, writer, headers, query)
                return

            # Read request body if present
            content_length = int(headers.get("content-length", "0") or "0")
            body = b""
            if content_length > 0:
                body = await asyncio.wait_for(reader.readexactly(min(content_length, 5_000_000)), timeout=20)

            status, content_type, payload = await self._route_http(method, path, query, body)
            await self._send_http_response(writer, status, content_type, payload)
        except Exception:
            pass
        finally:
            if not writer.is_closing():
                writer.close()
                try:
                    await writer.wait_closed()
                except Exception:
                    pass

    async def _handle_websocket(
        self,
        reader: asyncio.StreamReader,
        writer: asyncio.StreamWriter,
        headers: Dict[str, str],
        query: Dict[str, Any],
    ) -> None:
        ws_key = headers.get("sec-websocket-key", "")
        if not ws_key:
            return
        accept = base64.b64encode(hashlib.sha1((ws_key + WS_GUID).encode("utf-8")).digest()).decode("ascii")
        handshake = (
            "HTTP/1.1 101 Switching Protocols\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
        )
        writer.write(handshake.encode("utf-8"))
        await writer.drain()

        room = (query.get("room", ["1024"])[0] or "1024").strip()[:16]
        role = (query.get("role", ["tv"])[0] or "tv").strip().lower()
        if role not in ("tv", "mobile"):
            role = "tv"

        client = WebSocketClient(reader, writer, room, role)
        self.hub.join(client)
        await self.hub.broadcast_presence(room)

        try:
            while True:
                text = await client.recv_text()
                if text is None:
                    break
                try:
                    msg = json.loads(text)
                except json.JSONDecodeError:
                    continue
                msg_type = msg.get("type", "")
                if msg_type == "ping":
                    await client.send_json({"type": "pong"})
                    continue
                msg["fromRole"] = role
                msg["room"] = room
                if role == "mobile":
                    await self.hub.broadcast(room, msg, exclude=client, target_role="tv")
                else:
                    await self.hub.broadcast(room, msg, exclude=client, target_role="mobile")
        finally:
            self.hub.leave(client)
            await self.hub.broadcast_presence(room)

    async def _send_http_response(
        self,
        writer: asyncio.StreamWriter,
        status: str,
        content_type: str,
        payload: bytes,
    ) -> None:
        response = (
            f"HTTP/1.1 {status}\r\n"
            f"Content-Type: {content_type}\r\n"
            f"Content-Length: {len(payload)}\r\n"
            "Access-Control-Allow-Origin: *\r\n"
            "Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS\r\n"
            "Access-Control-Allow-Headers: Content-Type\r\n"
            "Cache-Control: no-cache\r\n"
            "Connection: close\r\n\r\n"
        ).encode("utf-8") + payload
        writer.write(response)
        await writer.drain()

    @staticmethod
    def _json_resp(data: Any, status: str = "200 OK") -> Tuple[str, str, bytes]:
        return status, "application/json; charset=utf-8", json.dumps(data, ensure_ascii=False).encode("utf-8")

    async def _route_http(
        self,
        method: str,
        path: str,
        query: Dict[str, Any],
        body: bytes,
    ) -> Tuple[str, str, bytes]:
        if method == "OPTIONS":
            return "204 No Content", "text/plain", b""

        # --- REST API ---
        if path == "/api/health" and method == "GET":
            models_dir = self.web_dir / "models"
            model_files = list(models_dir.rglob("*.glb")) + list(models_dir.rglob("*.gltf")) if models_dir.exists() else []
            return self._json_resp(
                {
                    "ok": True,
                    "uptimeSec": round(time.time() - self.started_at, 1),
                    "neuralTtsEnabled": HAS_EDGE_TTS,
                    "worldsCount": len(self.storage.list_textbooks()),
                    "childrenCount": len(self.storage.list_children()),
                    "localModelsCount": len(model_files),
                    "activeRooms": len(self.hub.rooms),
                }
            )

        if path == "/api/info" and method == "GET":
            return self._json_resp(
                {
                    "lanIp": self.lan_ip,
                    "httpPort": self.http_port,
                    "httpsPort": self.https_port,
                    "httpUrl": f"http://localhost:{self.http_port}",
                    "httpsLanUrl": f"https://{self.lan_ip}:{self.https_port}",
                    "levels": LEVEL_PROFILES,
                    "neuralTtsEnabled": HAS_EDGE_TTS,
                }
            )

        if path == "/api/config":
            if method == "GET":
                return self._json_resp(self.storage.get_public_config())
            if method == "POST":
                data = json.loads(body.decode("utf-8") or "{}")
                return self._json_resp(self.storage.update_config(data))

        if path == "/api/test-llm" and method == "POST":
            data = json.loads(body.decode("utf-8") or "{}")
            cfg = self.storage.get_config()["llm"].copy()
            if data.get("baseUrl"):
                cfg["baseUrl"] = data["baseUrl"]
            if data.get("model"):
                cfg["model"] = data["model"]
            if data.get("apiKey"):
                cfg["apiKey"] = data["apiKey"]
            res = await test_llm_connection(cfg)
            return self._json_resp(res)

        if path == "/api/stt" and method == "POST":
            data = json.loads(body.decode("utf-8") or "{}")
            cfg = self.storage.get_config()["llm"].copy()
            b64 = str(data.get("audioBase64") or "")
            raw_audio = base64.b64decode(b64) if b64 else b""
            res = await transcribe_child_audio(
                cfg,
                raw_audio,
                filename=str(data.get("filename") or "speech.webm"),
                mime_type=str(data.get("mimeType") or "audio/webm"),
            )
            return self._json_resp(res)

        if path == "/api/debug/llm-voice-test" and method == "POST":
            data = json.loads(body.decode("utf-8") or "{}")
            cfg = self.storage.get_config()["llm"].copy()
            if data.get("baseUrl"):
                cfg["baseUrl"] = str(data["baseUrl"]).strip()
            if data.get("model"):
                cfg["model"] = str(data["model"]).strip()
            if data.get("apiKey"):
                cfg["apiKey"] = str(data["apiKey"]).strip()
            if "enabled" in data:
                cfg["enabled"] = bool(data["enabled"])
            elif cfg.get("apiKey") or any(h in str(cfg.get("baseUrl", "")) for h in ("localhost", "127.0.0.1")):
                cfg["enabled"] = True

            unit_id = str(data.get("unitId") or "unit-ort-magic-key")
            unit = self.storage.get_textbook(unit_id) or self.storage.list_textbooks()[0]
            npc = unit["npcs"][0]
            level = str(data.get("level") or unit.get("recommendedLevel") or "L1")
            test_text = str(data.get("testText") or "Look! The magic key is glowing!")

            t0 = time.perf_counter()
            chat_res = await chat_with_npc(
                unit=unit,
                npc=npc,
                level=level,
                history=[],
                child_text=test_text,
                gesture="",
                child_name="Oliver",
                llm_config=cfg,
            )
            llm_ms = round((time.perf_counter() - t0) * 1000)

            t1 = time.perf_counter()
            mp3_bytes = await synthesize_speech_mp3(
                text=chat_res.get("reply", ""),
                cache_dir=self.data_dir / "tts_cache",
                role=str(data.get("voiceRole") or npc.get("species") or "bunny"),
                rate=float(chat_res.get("ttsRate") or 0.85),
            )
            tts_ms = round((time.perf_counter() - t1) * 1000)

            return self._json_resp(
                {
                    "ok": True,
                    "unitTitle": unit.get("title"),
                    "ortStage": unit.get("ortStage"),
                    "npcName": npc.get("name"),
                    "level": level,
                    "testText": test_text,
                    "engine": chat_res.get("engine"),
                    "reply": chat_res.get("reply"),
                    "chineseHint": chat_res.get("chineseHint"),
                    "matchedWords": chat_res.get("matchedWords", []),
                    "storyProgress": chat_res.get("storyProgress", {}),
                    "audit": chat_res.get("audit", {}),
                    "note": chat_res.get("note", ""),
                    "llmLatencyMs": llm_ms,
                    "ttsLatencyMs": tts_ms,
                    "ttsEnabled": bool(mp3_bytes),
                    "audioBytes": len(mp3_bytes or b""),
                    "audioBase64": base64.b64encode(mp3_bytes).decode("ascii") if mp3_bytes else "",
                }
            )

        if path == "/api/children":
            if method == "GET":
                return self._json_resp(self.storage.list_children())
            if method == "POST":
                data = json.loads(body.decode("utf-8") or "{}")
                saved = self.storage.save_child(data)
                return self._json_resp(saved, "201 Created")

        if path == "/api/requests":
            if method == "GET":
                cid = (query.get("childId", [""])[0] or "").strip() or None
                return self._json_resp(self.storage.list_requests(cid))
            if method == "POST":
                data = json.loads(body.decode("utf-8") or "{}")
                saved = self.storage.create_request(data)
                return self._json_resp(saved, "201 Created")

        if path.startswith("/api/requests/") and path.endswith("/draft") and method == "POST":
            req_id = path[len("/api/requests/") : -len("/draft")].strip("/")
            req_obj = self.storage.get_request(req_id)
            if not req_obj:
                return self._json_resp({"error": "Request not found"}, "404 Not Found")
            child = self.storage.get_child(req_obj.get("childId", "")) or {}
            cfg = self.storage.get_config()
            draft = await generate_scene_draft_from_request(req_obj, child, cfg.get("llm", {}))
            self.storage.update_request(req_id, {"status": "drafted"})
            return self._json_resp({"request": req_obj, "draft": draft})

        if path.startswith("/api/requests/") and path.endswith("/publish") and method == "POST":
            req_id = path[len("/api/requests/") : -len("/publish")].strip("/")
            req_obj = self.storage.get_request(req_id)
            if not req_obj:
                return self._json_resp({"error": "Request not found"}, "404 Not Found")
            data = json.loads(body.decode("utf-8") or "{}")
            unit_payload = data.get("unit") or data
            unit_payload["ownerChildId"] = req_obj.get("childId", "")
            unit_payload.setdefault("month", req_obj.get("month", ""))
            saved_unit = self.storage.save_textbook(unit_payload)
            child = self.storage.assign_world_to_child(
                req_obj.get("childId", ""),
                saved_unit["id"],
                req_obj.get("month", ""),
                note=data.get("advisorNotes") or f"{req_obj.get('month', '')} 专属定制世界已推送",
            )
            updated_req = self.storage.update_request(
                req_id,
                {
                    "status": "published",
                    "publishedUnitId": saved_unit["id"],
                    "advisorNotes": data.get("advisorNotes", ""),
                },
            )
            return self._json_resp({"unit": saved_unit, "child": child, "request": updated_req}, "201 Created")

        if path == "/api/textbooks":
            if method == "GET":
                cid = (query.get("childId", [""])[0] or "").strip() or None
                return self._json_resp(self.storage.list_textbooks(cid))
            if method == "POST":
                data = json.loads(body.decode("utf-8") or "{}")
                saved = self.storage.save_textbook(data)
                return self._json_resp(saved, "201 Created")

        if path.startswith("/api/textbooks/") and method == "DELETE":
            unit_id = path.split("/api/textbooks/", 1)[1].strip("/")
            ok = self.storage.delete_textbook(unit_id)
            return self._json_resp({"ok": ok}, "200 OK" if ok else "400 Bad Request")

        if path == "/api/tts" and method == "POST":
            data = json.loads(body.decode("utf-8") or "{}")
            mp3_bytes = await synthesize_speech_mp3(
                text=str(data.get("text") or ""),
                cache_dir=self.data_dir / "tts_cache",
                role=str(data.get("role") or "default"),
                rate=float(data.get("rate") or 0.85),
            )
            if not mp3_bytes:
                return self._json_resp({"ok": False}, "200 OK")
            return "200 OK", "audio/mpeg", mp3_bytes

        if path == "/api/npc/demo" and method == "POST":
            data = json.loads(body.decode("utf-8") or "{}")
            cfg = self.storage.get_config()
            child = self.storage.get_child(data.get("childId") or cfg.get("activeChildId", "")) or {}
            unit = self.storage.get_textbook(data.get("unitId") or child.get("activeUnitId") or cfg.get("activeUnitId", ""))
            if not unit:
                return self._json_resp({"error": "No textbook unit available"}, "404 Not Found")
            level = data.get("level") or child.get("level") or cfg.get("level", "L1")
            review_words = self.storage.get_child_review_words(child.get("id", ""), unit.get("id", ""))
            res = await generate_npc_demo_dialogue(
                unit=unit,
                level=level,
                child_name=child.get("childName") or cfg.get("childName", "Friend"),
                llm_config=cfg.get("llm", {}),
                round_idx=int(data.get("roundIdx") or 0),
                review_words=review_words,
            )
            return self._json_resp(res)

        if path == "/api/npc/shadow-check" and method == "POST":
            data = json.loads(body.decode("utf-8") or "{}")
            res = evaluate_shadowing(str(data.get("spokenText") or ""), str(data.get("targetSentence") or ""))
            return self._json_resp(res)

        if path == "/api/npc/chat" and method == "POST":
            data = json.loads(body.decode("utf-8") or "{}")
            cfg = self.storage.get_config()
            child = self.storage.get_child(data.get("childId") or cfg.get("activeChildId", "")) or {}
            unit = self.storage.get_textbook(data.get("unitId") or child.get("activeUnitId") or cfg.get("activeUnitId", ""))
            if not unit:
                return self._json_resp({"error": "No textbook unit available"}, "404 Not Found")
            npc_id = data.get("npcId")
            npc = next((n for n in unit.get("npcs", []) if n.get("id") == npc_id), unit["npcs"][0])
            level = data.get("level") or child.get("level") or cfg.get("level", "L1")
            res = await chat_with_npc(
                unit=unit,
                npc=npc,
                level=level,
                history=data.get("history") or [],
                child_text=str(data.get("text") or ""),
                gesture=str(data.get("gesture") or ""),
                child_name=child.get("childName") or cfg.get("childName", "Friend"),
                llm_config=cfg.get("llm", {}),
            )
            return self._json_resp(res)

        if path == "/api/sessions" and method == "GET":
            cid = (query.get("childId", [""])[0] or "").strip() or None
            return self._json_resp(self.storage.list_sessions(cid))

        if path == "/api/sessions/finish" and method == "POST":
            data = json.loads(body.decode("utf-8") or "{}")
            cfg = self.storage.get_config()
            child = self.storage.get_child(data.get("childId") or cfg.get("activeChildId", "")) or {}
            unit = self.storage.get_textbook(data.get("unitId") or child.get("activeUnitId") or cfg.get("activeUnitId", ""))
            if not unit:
                return self._json_resp({"error": "Unit not found"}, "404 Not Found")
            level = data.get("level") or child.get("level") or cfg.get("level", "L1")
            session_obj = await generate_parent_report(
                unit=unit,
                level=level,
                child_name=child.get("childName") or cfg.get("childName", "宝贝"),
                transcript=data.get("transcript") or [],
                duration_sec=int(data.get("durationSec") or 60),
                collected_stars=int(data.get("collectedStars") or 0),
                llm_config=cfg.get("llm", {}),
            )
            session_obj["childId"] = child.get("id", "")
            saved = self.storage.add_session(session_obj)
            return self._json_resp(saved, "201 Created")

        if path.startswith("/api/sessions/") and path.endswith("/feedback") and method == "POST":
            sess_id = path[len("/api/sessions/") : -len("/feedback")].strip("/")
            data = json.loads(body.decode("utf-8") or "{}")
            updated = self.storage.update_session_feedback(sess_id, str(data.get("advisorFeedback") or ""))
            if not updated:
                return self._json_resp({"error": "Session not found"}, "404 Not Found")
            return self._json_resp(updated)

        if path.startswith("/api/sessions/") and method == "DELETE":
            sess_id = path.split("/api/sessions/", 1)[1].strip("/")
            ok = self.storage.delete_session(sess_id)
            return self._json_resp({"ok": ok})

        # --- Static pages ---
        page_map = {
            "/": "index.html",
            "/tv": "tv.html",
            "/mobile": "mobile.html",
            "/parent": "parent.html",
            "/studio": "studio.html",
        }
        rel_path = page_map.get(path, path.lstrip("/"))
        file_path = (self.web_dir / rel_path).resolve()

        if not str(file_path).startswith(str(self.web_dir.resolve())) or not file_path.is_file():
            return "404 Not Found", "text/plain; charset=utf-8", b"404 Not Found"

        if file_path.suffix.lower() == ".glb":
            ctype = "model/gltf-binary"
        elif file_path.suffix.lower() == ".gltf":
            ctype = "model/gltf+json"
        else:
            ctype, _ = mimetypes.guess_type(str(file_path))
        if not ctype:
            ctype = "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype = f"{ctype}; charset=utf-8"

        return "200 OK", ctype, file_path.read_bytes()

    async def start(self) -> None:
        cert_path, key_path = ensure_self_signed_cert(self.data_dir / "certs", self.lan_ip)

        ssl_ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ssl_ctx.load_cert_chain(certfile=str(cert_path), keyfile=str(key_path))

        http_server = await asyncio.start_server(self.handle_client, "0.0.0.0", self.http_port)
        https_server = await asyncio.start_server(self.handle_client, "0.0.0.0", self.https_port, ssl=ssl_ctx)

        print("\n" + "=" * 66)
        print("  WonderEnglish 3D — 客厅沉浸式体感 AI 英语学习世界 已启动！")
        print("=" * 66)
        print(f"  [本机快速体验 HTTP ]  http://localhost:{self.http_port}")
        print(f"  [电视大屏端   HTTP ]  http://localhost:{self.http_port}/tv")
        print(f"  [家长复盘中心 HTTP ]  http://localhost:{self.http_port}/parent")
        print(f"  [1v1顾问工作台 HTTP]  http://localhost:{self.http_port}/studio")
        print("-" * 66)
        print(f"  [局域网安全访问 HTTPS] https://{self.lan_ip}:{self.https_port}/tv")
        print(f"  [手机体感采集端 HTTPS] https://{self.lan_ip}:{self.https_port}/mobile")
        print("  提示：手机扫码首次访问局域网 HTTPS 时，点击「高级 -> 继续访问」即可开启摄像头。")
        print("=" * 66 + "\n", flush=True)

        async with http_server, https_server:
            await asyncio.gather(http_server.serve_forever(), https_server.serve_forever())
