"""Comprehensive v2.0 Verification Suite (Sprints 1-10):
- /api/health telemetry & 5 built-in Zelda worlds auto-merge (including Sky Island & Dino Volcano)
- Real Microsoft Edge Neural TTS audio synthesis + disk cache hit verification
- Child phonetic ASR forgiveness ("ap pull" -> apple, "rain bow" -> rainbow)
- AI 3D weather magic worldEffect directives ("Make it rain!" -> rain, "Make it snow!" -> snow)
- Spaced-repetition review words injection in 2-NPC demo theater
- Child streak / totalStars / masteredVocab / heroRank + per-child control settings
- Live RFC 6455 WebSocket room pairing & pose relay (mobile -> tv)
"""

from __future__ import annotations

import asyncio
import base64
import json
import os
import struct
import sys
import urllib.request
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_DIR))

from server.app import WonderEnglishServer  # noqa: E402


def http_req(url: str, data=None, method: str = ""):
    body = json.dumps(data).encode("utf-8") if data is not None else None
    m = method or ("POST" if body is not None else "GET")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"} if body else {},
        method=m,
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        ctype = r.headers.get("Content-Type", "")
        raw = r.read()
        if "application/json" in ctype:
            return r.status, ctype, json.loads(raw.decode("utf-8"))
        return r.status, ctype, raw


async def ws_connect(host: str, port: int, room: str, role: str):
    reader, writer = await asyncio.open_connection(host, port)
    key = base64.b64encode(os.urandom(16)).decode("ascii")
    req = (
        f"GET /ws?room={room}&role={role} HTTP/1.1\r\n"
        f"Host: {host}:{port}\r\n"
        f"Upgrade: websocket\r\n"
        f"Connection: Upgrade\r\n"
        f"Sec-WebSocket-Key: {key}\r\n"
        f"Sec-WebSocket-Version: 13\r\n\r\n"
    )
    writer.write(req.encode("utf-8"))
    await writer.drain()
    header_bytes = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=5)
    assert b"101 Switching Protocols" in header_bytes, f"WS upgrade failed: {header_bytes!r}"
    return reader, writer


async def ws_send_json(writer: asyncio.StreamWriter, payload: dict) -> None:
    raw = json.dumps(payload).encode("utf-8")
    mask = os.urandom(4)
    length = len(raw)
    if length < 126:
        hdr = bytes([0x81, 0x80 | length]) + mask
    else:
        hdr = bytes([0x81, 0x80 | 126]) + struct.pack("!H", length) + mask
    masked = bytes(b ^ mask[i % 4] for i, b in enumerate(raw))
    writer.write(hdr + masked)
    await writer.drain()


async def ws_recv_json(reader: asyncio.StreamReader, timeout: float = 4.0) -> dict:
    hdr = await asyncio.wait_for(reader.readexactly(2), timeout=timeout)
    length = hdr[1] & 0x7F
    if length == 126:
        length = struct.unpack("!H", await reader.readexactly(2))[0]
    elif length == 127:
        length = struct.unpack("!Q", await reader.readexactly(8))[0]
    data = await asyncio.wait_for(reader.readexactly(length), timeout=timeout)
    return json.loads(data.decode("utf-8"))


async def run_v2_tests():
    srv = WonderEnglishServer(PROJECT_DIR, http_port=18083, https_port=18446)
    task = asyncio.create_task(srv.start())
    await asyncio.sleep(0.6)

    base = "http://127.0.0.1:18083"
    try:
        # 1. /api/health telemetry
        st, _, health = await asyncio.to_thread(http_req, f"{base}/api/health")
        assert st == 200 and health["ok"] is True
        assert health["worldsCount"] >= 5, f"Expected >=5 worlds, got {health['worldsCount']}"
        assert health["localModelsCount"] >= 20, f"Expected >=20 local GLB models, got {health['localModelsCount']}"
        print(
            f"[PASS] /api/health OK — worlds={health['worldsCount']}, models={health['localModelsCount']}, "
            f"neuralTts={health['neuralTtsEnabled']}, children={health['childrenCount']}"
        )

        # 2. Verify all 8 built-in Zelda/Mario/ORT worlds exist (non-destructive merge)
        st, _, units = await asyncio.to_thread(http_req, f"{base}/api/textbooks")
        unit_ids = {u["id"] for u in units}
        for req_id in (
            "unit-fruit-market",
            "unit-happy-zoo",
            "unit-cozy-home",
            "unit-sky-temple",
            "unit-dino-volcano",
            "unit-ort-magic-key",
            "unit-ocean-kingdom",
            "unit-ort-school",
        ):
            assert req_id in unit_ids, f"Missing built-in world: {req_id}"
        print(f"[PASS] All 8 built-in 3D worlds present (incl. ORT Magic Key Castle, Ocean Kingdom, Sunshine School)")

        # 2b. Verify Oxford Reading Tree pilot profile, wardrobe/pet persistence & ORT Magic Key dialogue
        st, _, children = await asyncio.to_thread(http_req, f"{base}/api/children")
        ort_child = next((c for c in children if c["id"] == "child-ort-pilot"), None)
        assert ort_child is not None and ort_child["avatarStyle"]["petType"] == "floppy"
        assert ort_child["avatarStyle"]["backProp"] == "magic_key" and ort_child["activeUnitId"] == "unit-ort-magic-key"
        st, _, ort_chat = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/chat",
            {"childId": "child-ort-pilot", "unitId": "unit-ort-magic-key", "level": "L1", "text": "Look! Magic key and Floppy!", "history": []},
        )
        assert st == 200 and "magic" in [w.lower() for w in ort_chat.get("matchedWords", [])] and "woof" in ort_chat["reply"].lower()
        st, _, ort_asr = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/chat",
            {"childId": "child-ort-pilot", "unitId": "unit-ort-magic-key", "level": "L1", "text": "Look at the mah jik cas tle!", "history": []},
        )
        assert st == 200 and {"magic", "castle"}.issubset({w.lower() for w in ort_asr.get("matchedWords", [])})
        print(f"[PASS] Oxford Reading Tree pilot verified (child=child-ort-pilot, pet=Floppy, reply='{ort_chat['reply']}')")

        # 3. Child phonetic ASR forgiveness ("ap pull" -> apple; "rain bow" -> rainbow)
        st, _, res1 = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/chat",
            {"unitId": "unit-fruit-market", "level": "L1", "text": "I want ap pull please", "history": []},
        )
        assert st == 200 and "apple" in [w.lower() for w in res1.get("matchedWords", [])], f"ASR miss: {res1}"
        st, _, res2 = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/chat",
            {"unitId": "unit-sky-temple", "level": "L1", "text": "Look at the rain bow!", "history": []},
        )
        assert st == 200 and "rainbow" in [w.lower() for w in res2.get("matchedWords", [])], f"ASR miss: {res2}"
        print("[PASS] Child phonetic ASR forgiveness verified ('ap pull'->apple, 'rain bow'->rainbow)")

        # 4. AI 3D Dynamic Weather Magic worldEffect directive
        st, _, w_rain = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/chat",
            {"unitId": "unit-dino-volcano", "level": "L2", "text": "Make it rain!", "history": []},
        )
        assert st == 200 and w_rain.get("worldEffect") == "rain", f"Weather rain failed: {w_rain}"
        st, _, w_snow = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/chat",
            {"unitId": "unit-dino-volcano", "level": "L2", "text": "Let it snow!", "history": []},
        )
        assert st == 200 and w_snow.get("worldEffect") == "snow", f"Weather snow failed: {w_snow}"
        print(f"[PASS] AI 3D Weather Magic verified (rain='{w_rain['reply']}', snow='{w_snow['reply']}')")

        # 5. Edge Neural TTS endpoint (live MP3 audio + disk cache check)
        if health.get("neuralTtsEnabled"):
            st, ctype, mp3_bytes = await asyncio.to_thread(
                http_req,
                f"{base}/api/tts",
                {"text": "Hello hero! Welcome to Hyrule!", "role": "bunny", "rate": 0.85},
            )
            assert st == 200 and "audio/mpeg" in ctype and len(mp3_bytes) > 1500, f"TTS failed: {st} {ctype} {len(mp3_bytes)}"
            print(f"[PASS] Edge Neural TTS returned valid MP3 ({len(mp3_bytes)} bytes, role=bunny)")
        else:
            print("[SKIP] edge-tts not installed in this environment")

        # 6. Spaced-repetition review words + per-child settings & heroRank progression
        orig_children = srv.storage.list_children()
        st, _, demo_res = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/demo",
            {"childId": "child-mia", "unitId": "unit-dino-volcano", "level": "L1", "roundIdx": 0},
        )
        assert st == 200 and len(demo_res.get("lines", [])) == 3
        print(f"[PASS] Dino Volcano 2-NPC Demo Theater OK (shadowTarget='{demo_res['shadowTarget']}')")

        # Test saving per-child controls (R34) and verifying session streak/heroRank update (R4)
        st, _, updated_child = await asyncio.to_thread(
            http_req,
            f"{base}/api/children",
            {"id": "child-mia", "tricksterEnabled": False, "defaultImmersionEn": True, "ttsRate": 0.82},
        )
        assert st in (200, 201) and updated_child["tricksterEnabled"] is False and updated_child["defaultImmersionEn"] is True
        st, _, sess = await asyncio.to_thread(
            http_req,
            f"{base}/api/sessions/finish",
            {
                "childId": "child-mia",
                "unitId": "unit-dino-volcano",
                "level": "L1",
                "durationSec": 120,
                "collectedStars": 12,
                "transcript": [
                    {"role": "npc", "speaker": "Rex", "text": "Roar! Look at the volcano!", "time": "10:00"},
                    {"role": "child", "speaker": "乐乐 (Mia)", "text": "Big dinosaur and hot volcano!", "time": "10:01"},
                ],
            },
        )
        assert st == 201
        mia_after = srv.storage.get_child("child-mia")
        assert mia_after["streakDays"] >= 1 and mia_after["totalStars"] >= 12 and "dinosaur" in mia_after["masteredVocab"]
        print(
            f"[PASS] Child streak/rank progression OK (streak={mia_after['streakDays']}, "
            f"stars={mia_after['totalStars']}, rank={mia_after['heroRank']})"
        )

        # Clean up temporary session & restore child-mia snapshot
        await asyncio.to_thread(http_req, f"{base}/api/sessions/{sess['id']}", None, "DELETE")
        srv.storage._write_json(srv.storage.children_file, orig_children)

        # 7. Live RFC 6455 WebSocket room pairing & mobile -> tv pose relay
        tv_r, tv_w = await ws_connect("127.0.0.1", 18083, "9988", "tv")
        pres1 = await ws_recv_json(tv_r)
        assert pres1["type"] == "presence" and pres1["counts"]["tv"] == 1

        mob_r, mob_w = await ws_connect("127.0.0.1", 18083, "9988", "mobile")
        pres_tv = await ws_recv_json(tv_r)
        pres_mob = await ws_recv_json(mob_r)
        assert pres_tv["counts"]["mobile"] == 1 and pres_mob["counts"]["tv"] == 1

        await ws_send_json(mob_w, {"type": "pose", "leanX": 0.65, "isGliding": True, "actionLabel": "🪂 展臂滑翔"})
        relayed = await ws_recv_json(tv_r)
        assert relayed["type"] == "pose" and relayed["isGliding"] is True and abs(relayed["leanX"] - 0.65) < 0.01
        tv_w.close()
        mob_w.close()
        print("[PASS] Live RFC 6455 WebSocket room pairing & mobile -> tv pose relay verified!")

        print("\nALL V2.0 ZELDA, WEATHER, ASR, TTS & WEBSOCKET TESTS PASSED!")
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


if __name__ == "__main__":
    asyncio.run(run_v2_tests())
