"""End-to-End Commercial Phase-1 Verification (100% offline):
Seed Family CRM -> Parent Monthly Request -> AI Scene Draft -> OTA Publish -> Safety Guardrail -> Report + Advisor Feedback.
"""

from __future__ import annotations

import asyncio
import json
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
    with urllib.request.urlopen(req, timeout=8) as r:
        raw = r.read().decode("utf-8")
        return r.status, (json.loads(raw) if raw.startswith(("{", "[")) else raw)


async def run_commercial_e2e():
    srv = WonderEnglishServer(PROJECT_DIR, http_port=18082, https_port=18445)
    task = asyncio.create_task(srv.start())
    await asyncio.sleep(0.7)

    base = "http://127.0.0.1:18082"
    try:
        # 1. All 4 portals + studio JS check
        for p in ("/", "/tv", "/mobile", "/parent", "/studio", "/js/tv-world.js", "/js/studio-app.js", "/js/parent-app.js"):
            st, _ = await asyncio.to_thread(http_req, base + p)
            assert st == 200, f"Route failed: {p}"
        print("[PASS] All 4 commercial portals & JS modules return HTTP 200")

        # 2. Verify pre-seeded seed families & pending request
        st, children = await asyncio.to_thread(http_req, f"{base}/api/children")
        assert st == 200 and len(children) >= 2
        st, reqs = await asyncio.to_thread(http_req, f"{base}/api/requests")
        assert st == 200 and any(r["status"] == "pending" for r in reqs)
        print(f"[PASS] Multi-family CRM loaded ({len(children)} families, {len(reqs)} requests)")

        # 3. Parent submits a monthly 1v1 request for child-mia
        st, new_req = await asyncio.to_thread(
            http_req,
            f"{base}/api/requests",
            {
                "childId": "child-mia",
                "month": "2027-02",
                "favoriteTheme": "space",
                "textbookName": "Unit 5: Galaxy Rocket Adventure",
                "targetWords": ["rocket", "star", "moon", "fly", "fast", "wow"],
                "targetSentences": ["Look at the rocket!", "Fly to the moon!"],
                "childInterests": "喜欢蓝色火箭和闪亮星星",
                "weakPoints": "鼓励说完整动词短语",
            },
        )
        assert st == 201 and new_req["status"] == "pending"
        req_id = new_req["id"]
        print(f"[PASS] Parent submitted monthly 1v1 request: {req_id}")

        # 4. Advisor generates AI 3D scene draft
        st, draft_res = await asyncio.to_thread(http_req, f"{base}/api/requests/{req_id}/draft", {})
        assert st == 200 and draft_res["draft"]["theme"] == "space"
        draft = draft_res["draft"]
        print(f"[PASS] AI generated 3D scene draft: {draft['title']} (NPC: {draft['npcName']})")

        # 5. Advisor OTA publishes scene package to child-mia's TV
        draft["npcs"][0]["glbUrl"] = "/models/sample_astronaut.glb"
        st, pub_res = await asyncio.to_thread(
            http_req,
            f"{base}/api/requests/{req_id}/publish",
            {"unit": draft, "advisorNotes": "2月太空火箭专属世界已推送，加油 Mia！"},
        )
        assert st == 201
        pub_unit_id = pub_res["unit"]["id"]
        assert pub_res["child"]["activeUnitId"] == pub_unit_id
        assert pub_res["request"]["status"] == "published"
        print(f"[PASS] OTA published custom world ({pub_unit_id}) -> assigned to child-mia TV")

        # 6. Child Safety Guardrail check
        st, safe_res = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/chat",
            {"childId": "child-mia", "unitId": pub_unit_id, "level": "L1", "text": "I want a gun!", "history": []},
        )
        assert st == 200 and safe_res["engine"] == "safety-guard" and safe_res["audit"]["safetyPassed"]
        print(f"[PASS] Child safety guardrail redirected unsafe prompt: {safe_res['reply']}")

        # 7. Normal chat + Session Finish + 1v1 Advisor Feedback
        st, chat_res = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/chat",
            {"childId": "child-mia", "unitId": pub_unit_id, "level": "L1", "text": "Look at the rocket and star!", "history": []},
        )
        assert st == 200 and "rocket" in [w.lower() for w in chat_res["matchedWords"]]

        st, sess = await asyncio.to_thread(
            http_req,
            f"{base}/api/sessions/finish",
            {
                "childId": "child-mia",
                "unitId": pub_unit_id,
                "level": "L1",
                "durationSec": 180,
                "collectedStars": 5,
                "transcript": [
                    {"role": "npc", "speaker": "Captain Nova", "text": "Hi! Rocket or star?", "time": "10:00"},
                    {"role": "child", "speaker": "乐乐 (Mia)", "text": "Look at the rocket and star!", "time": "10:01"},
                ],
            },
        )
        assert st == 201 and sess["childId"] == "child-mia"

        st, fb_sess = await asyncio.to_thread(
            http_req,
            f"{base}/api/sessions/{sess['id']}/feedback",
            {"advisorFeedback": "乐乐在2月太空新世界里把 rocket 和 star 说得超清楚！下周继续巩固 moon~"},
        )
        assert st == 200 and "rocket" in fb_sess["advisorFeedback"]
        print("[PASS] Session finished & 1v1 advisor coaching feedback synced to parent report")

        # Cleanup temporary test records so demo data stays spotless
        await asyncio.to_thread(http_req, f"{base}/api/sessions/{sess['id']}", None, "DELETE")
        await asyncio.to_thread(http_req, f"{base}/api/textbooks/{pub_unit_id}", None, "DELETE")
        # Restore child-mia activeUnitId and remove test request from requests.json
        await asyncio.to_thread(http_req, f"{base}/api/children", {"id": "child-mia", "activeUnitId": "unit-fruit-market"})
        reqs_clean = [r for r in srv.storage.list_requests() if r.get("id") != req_id]
        srv.storage._write_json(srv.storage.requests_file, reqs_clean)
        children_clean = srv.storage.list_children()
        for c in children_clean:
            if c["id"] == "child-mia":
                c["monthlyWorlds"] = [m for m in c.get("monthlyWorlds", []) if m.get("unitId") != pub_unit_id]
        srv.storage._write_json(srv.storage.children_file, children_clean)

        print("\nALL COMMERCIAL PHASE-1 E2E VERIFICATION TESTS PASSED!")
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


if __name__ == "__main__":
    asyncio.run(run_commercial_e2e())
