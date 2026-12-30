"""End-to-End Verification for:
1. All 6 Oxford Reading Tree Stages (Stage 1 -> Stage 6) worlds & 3-Beat Story State Machine
2. Real OpenAI-Compatible LLM + 4-Layer Anti-Drift Guardrail (proving rogue/drifting LLM output is auto-repaired/clamped back onto ORT plot!)
3. Full LLM + Anti-Drift + Microsoft Edge Neural TTS Diagnostic Pipeline (/api/debug/llm-voice-test)
4. Whisper STT Multipart Proxy (/api/stt) against a local OpenAI-compatible mock server
"""

from __future__ import annotations

import asyncio
import base64
import json
import sys
import urllib.request
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_DIR))

from server.app import WonderEnglishServer  # noqa: E402


def http_json(url: str, data=None):
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"} if body else {},
        method="POST" if body is not None else "GET",
    )
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.status, json.loads(r.read().decode("utf-8"))


class MockOpenAICompatServer:
    """Simulates a real OpenAI-compatible LLM & Whisper endpoint in-process to test both normal & drifting LLM replies."""

    def __init__(self, port: int = 18190):
        self.port = port
        self.mode = "good"  # "good" | "drift_then_repair" | "always_drift"
        self.chat_calls = 0
        self.stt_calls = 0
        self.server = None

    async def handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
        try:
            line = await reader.readline()
            if not line:
                return
            parts = line.decode("utf-8", "replace").strip().split(" ")
            path = parts[1] if len(parts) > 1 else "/"
            headers = {}
            while True:
                h = await reader.readline()
                if not h or h in (b"\r\n", b"\n"):
                    break
                if b":" in h:
                    k, v = h.decode("utf-8", "replace").split(":", 1)
                    headers[k.strip().lower()] = v.strip()
            clen = int(headers.get("content-length", "0") or "0")
            body = await reader.readexactly(clen) if clen > 0 else b""

            if path.endswith("/audio/transcriptions"):
                self.stt_calls += 1
                resp_obj = {"text": "Look! The magic key is glowing!"}
            else:
                self.chat_calls += 1
                req_json = json.loads(body.decode("utf-8") or "{}")
                sys_msg = (req_json.get("messages") or [{}])[0].get("content", "")
                if "Rewrite the NPC line strictly" in sys_msg:
                    # 1-shot repair call
                    if self.mode == "drift_then_repair":
                        content = "Look! The magic key glows! Open the box!"
                    else:
                        content = "As an AI language model, let us analyze stock market calculus today."
                elif self.mode == "good":
                    content = json.dumps(
                        {
                            "reply": "Look, the magic key glows! Come, Floppy!",
                            "chineseHint": "魔法钥匙发亮啦！快喊 Floppy 一起探险~",
                            "choices": ["Open the box!", "Come on, Floppy!"],
                            "emotion": "cheer",
                            "praise": "魔法钥匙亮啦！",
                        }
                    )
                else:
                    # Simulate a completely rogue, off-topic, overly long drifting LLM reply!
                    content = json.dumps(
                        {
                            "reply": (
                                "As an AI language model, let me explain the global stock market and university calculus equations! "
                                "First, you must understand compound interest in finance. Second, let us write Python code together. "
                                "Third, politics and economics are very complicated topics for young students."
                            ),
                            "chineseHint": "跑题测试",
                            "choices": ["Hi!"],
                            "emotion": "happy",
                            "praise": "ok",
                        }
                    )
                resp_obj = {"choices": [{"message": {"content": content}}]}

            payload = json.dumps(resp_obj).encode("utf-8")
            hdr = (
                "HTTP/1.1 200 OK\r\n"
                "Content-Type: application/json\r\n"
                f"Content-Length: {len(payload)}\r\n"
                "Connection: close\r\n\r\n"
            ).encode("utf-8")
            writer.write(hdr + payload)
            await writer.drain()
        finally:
            writer.close()

    async def start(self):
        self.server = await asyncio.start_server(self.handle, "127.0.0.1", self.port)

    async def stop(self):
        if self.server:
            self.server.close()
            await self.server.wait_closed()


async def run_tests():
    mock_llm = MockOpenAICompatServer(port=18190)
    await mock_llm.start()
    srv = WonderEnglishServer(PROJECT_DIR, http_port=18086, https_port=18446)
    task = asyncio.create_task(srv.start())
    await asyncio.sleep(0.6)

    base = "http://127.0.0.1:18086"
    mock_url = "http://127.0.0.1:18190/v1"

    try:
        # 1. Verify all 6 Oxford Reading Tree Stages (Stage 1 -> Stage 6) + 3-Beat Story State Machine
        st, units = await asyncio.to_thread(http_json, f"{base}/api/textbooks")
        assert st == 200
        ort_by_stage = {u.get("ortStage"): u for u in units if u.get("ortStage")}
        for stage in range(1, 7):
            assert stage in ort_by_stage, f"Missing ORT Stage {stage}"
            u = ort_by_stage[stage]
            assert u.get("strictPlotGuard") is True
            assert len(u.get("storyBeats") or []) == 3, f"ORT Stage {stage} must have 3 storyBeats"
            assert len(u.get("targetWords") or []) >= 8
        print(f"[PASS] Complete ORT Stage 1–6 curriculum loaded ({len(units)} total worlds, all 6 stages have 3-beat state machines)")

        # 2. Verify Story Beat progression (Beat 1 -> Beat 2 -> Beat 3) on Stage 6
        st, b1 = await asyncio.to_thread(
            http_json,
            f"{base}/api/npc/chat",
            {"unitId": "unit-ort-s6-space", "level": "L3", "text": "Hello Gran!", "history": []},
        )
        assert st == 200 and b1["storyProgress"]["beat"] == 1 and b1["storyProgress"]["ortStage"] == 6
        st, b3 = await asyncio.to_thread(
            http_json,
            f"{base}/api/npc/chat",
            {
                "unitId": "unit-ort-s6-space",
                "level": "L3",
                "text": "Our mission to explore the planet is complete!",
                "history": [
                    {"role": "child", "text": "Launch the rocket!"},
                    {"role": "child", "text": "Low gravity is fun!"},
                ],
            },
        )
        assert st == 200 and b3["storyProgress"]["beat"] == 3 and b3["storyProgress"]["completed"] is True
        print("[PASS] ORT Stage 6 3-Beat Story State Machine progressed cleanly (Beat 1 -> Beat 3 completed)")

        # 3. Real OpenAI-compatible LLM + Anti-Drift + Edge Neural TTS Full-Chain Diagnostic (GOOD mode)
        mock_llm.mode = "good"
        st, diag_good = await asyncio.to_thread(
            http_json,
            f"{base}/api/debug/llm-voice-test",
            {
                "baseUrl": mock_url,
                "model": "qwen2.5:7b",
                "apiKey": "test-key",
                "enabled": True,
                "unitId": "unit-ort-magic-key",
                "level": "L1",
                "testText": "Look! The magic key is glowing!",
            },
        )
        assert st == 200 and diag_good["engine"] == "llm"
        assert diag_good["audit"]["onTopic"] is True and diag_good["audit"]["driftRepaired"] is False
        assert diag_good["audioBytes"] > 1500 and len(diag_good["audioBase64"]) > 1000
        print(
            f"[PASS] Full LLM + Anti-Drift + Neural Voice E2E (good LLM): "
            f"llm={diag_good['llmLatencyMs']}ms, tts={diag_good['ttsLatencyMs']}ms ({diag_good['audioBytes']}B MP3)"
        )

        # 4. Rogue/Drifting LLM Test A: Layer 3 catches stock-market/calculus tangent -> Layer 4 1-shot LLM auto-repair brings it back!
        mock_llm.mode = "drift_then_repair"
        st, diag_rep = await asyncio.to_thread(
            http_json,
            f"{base}/api/debug/llm-voice-test",
            {
                "baseUrl": mock_url,
                "model": "rogue-test",
                "apiKey": "test-key",
                "enabled": True,
                "unitId": "unit-ort-magic-key",
                "level": "L1",
                "testText": "Tell me about stock market calculus!",
            },
        )
        assert st == 200 and diag_rep["engine"] == "llm"
        assert diag_rep["audit"]["driftRepaired"] is True and diag_rep["audit"]["onTopic"] is True
        assert "stock" not in diag_rep["reply"].lower() and "magic" in diag_rep["reply"].lower()
        print(f"[PASS] Anti-Drift Layer 4 (1-Shot Auto-Repair) caught rogue LLM & repaired to: '{diag_rep['reply']}'")

        # 5. Rogue/Drifting LLM Test B: Even if repair ALSO drifts, Deterministic Plot Clamp guarantees 0% drift!
        mock_llm.mode = "always_drift"
        st, diag_clamp = await asyncio.to_thread(
            http_json,
            f"{base}/api/debug/llm-voice-test",
            {
                "baseUrl": mock_url,
                "model": "stubborn-rogue",
                "apiKey": "test-key",
                "enabled": True,
                "unitId": "unit-ort-s1-floppy",
                "level": "L1",
                "testText": "Write python code please!",
            },
        )
        assert st == 200 and diag_clamp["audit"]["driftRepaired"] is True and diag_clamp["audit"]["onTopic"] is True
        assert "python" not in diag_clamp["reply"].lower() and "floppy" in diag_clamp["reply"].lower()
        print(f"[PASS] Anti-Drift Layer 4 (Deterministic Plot Clamp) enforced Stage 1 plot: '{diag_clamp['reply']}'")

        # 6. Whisper STT Multipart Proxy (/api/stt) verification
        orig_cfg = srv.storage.get_config()
        srv.storage.update_config({"llm": {"baseUrl": mock_url, "apiKey": "test-key"}})
        fake_webm = base64.b64encode(b"RIFF....WEBMFAKEAUDIO").decode("ascii")
        st, stt_res = await asyncio.to_thread(
            http_json,
            f"{base}/api/stt",
            {"audioBase64": fake_webm, "filename": "kid.webm", "mimeType": "audio/webm"},
        )
        assert st == 200 and stt_res["ok"] is True and "magic key" in stt_res["text"].lower()
        assert mock_llm.stt_calls == 1
        srv.storage._write_json(srv.storage.config_file, orig_cfg)
        print(f"[PASS] Whisper STT Proxy (/api/stt) verified -> '{stt_res['text']}' ({stt_res['latencyMs']}ms)")

        print("\nALL ORT STAGE 1–6, ANTI-DRIFT LLM & VOICE E2E TESTS PASSED!")
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass
        await mock_llm.stop()


if __name__ == "__main__":
    asyncio.run(run_tests())
