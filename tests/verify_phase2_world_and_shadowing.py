"""Verification Suite for Phase 2: 64m Open World Assets, 2-NPC Peer Demo Theater & Word-by-Word Shadowing Scorer."""

from __future__ import annotations

import asyncio
import json
import sys
import urllib.request
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_DIR))

from server.app import WonderEnglishServer  # noqa: E402
from server.storage import DEFAULT_TEXTBOOKS  # noqa: E402


def http_req(url: str, data=None):
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"} if body else {},
        method="POST" if body is not None else "GET",
    )
    with urllib.request.urlopen(req, timeout=8) as r:
        raw = r.read().decode("utf-8")
        return r.status, (json.loads(raw) if raw.startswith(("{", "[")) else raw)


async def run_phase2_verification():
    # Upgrade existing built-in textbook units in data/textbooks.json to the 3-NPC open-world layout
    tb_file = PROJECT_DIR / "data" / "textbooks.json"
    if tb_file.exists():
        existing = json.loads(tb_file.read_text(encoding="utf-8"))
        custom_only = [u for u in existing if u.get("id") not in {d["id"] for d in DEFAULT_TEXTBOOKS}]
        tb_file.write_text(json.dumps(custom_only + DEFAULT_TEXTBOOKS, ensure_ascii=False, indent=2), encoding="utf-8")

    srv = WonderEnglishServer(PROJECT_DIR, http_port=18083, https_port=18446)
    task = asyncio.create_task(srv.start())
    await asyncio.sleep(0.7)
    base = "http://127.0.0.1:18083"

    try:
        # 1. Verify all new modular 3D JS assets serve HTTP 200
        js_modules = [
            "/js/asset-loader.js",
            "/js/pedagogy.js",
            "/js/pose-engine.js",
            "/js/textures.js",
            "/js/sound-fx.js",
            "/js/world-terrain.js",
            "/js/world-architecture.js",
            "/js/world-characters.js",
            "/js/tv-world.js",
            "/js/tv-app.js",
            "/js/mobile-app.js",
            "/js/parent-app.js",
            "/js/studio-app.js",
            "/js/qrcode-min.js",
        ]
        for p in ["/tv"] + js_modules:
            st, body = await asyncio.to_thread(http_req, base + p)
            assert st == 200 and len(body) > 200, f"Asset check failed: {p}"

        # 1b. Static ES module named import/export integrity check across all local relative imports!
        import re
        js_dir = PROJECT_DIR / "web" / "js"
        exports_map = {}
        for f in js_dir.glob("*.js"):
            src = f.read_text(encoding="utf-8")
            exps = set(re.findall(r"export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_]+)", src))
            exports_map[f.name] = exps
        for f in js_dir.glob("*.js"):
            src = f.read_text(encoding="utf-8")
            for m in re.finditer(r"import\s*\{([^}]+)\}\s*from\s*[\"']\./([^\"']+)[\"']", src, re.S):
                names = [n.strip().split(" as ")[0].strip() for n in m.group(1).split(",") if n.strip()]
                target = m.group(2)
                assert target in exports_map, f"{f.name} imports missing local file ./{target}"
                for sym in names:
                    assert sym in exports_map[target], f"{f.name} imports missing symbol '{sym}' from ./{target}"
        print(f"[PASS] All {len(js_modules)} ES modules serve 200 and pass strict import/export cross-check")

        # 2. Verify 3 NPCs per default world
        st, units = await asyncio.to_thread(http_req, f"{base}/api/textbooks")
        for u in units:
            if u["id"].startswith("unit-"):
                assert len(u.get("npcs", [])) >= 3, f"Expected >=3 NPCs in {u['id']}"
        print("[PASS] All 3 default open worlds upgraded to 3-NPC multi-zone cast")

        # 3. Verify 2-NPC Peer Demo Theater across L1 / L2 / L3
        for lvl in ("L1", "L2", "L3"):
            st, demo = await asyncio.to_thread(
                http_req,
                f"{base}/api/npc/demo",
                {"unitId": "unit-fruit-market", "level": lvl, "roundIdx": 0},
            )
            assert st == 200 and len(demo["lines"]) >= 3 and demo["shadowTarget"]
            assert all(ln["audit"]["compliant"] for ln in demo["lines"]), f"Non-compliant demo line in {lvl}"
            print(f"[PASS] 2-NPC Demo ({lvl}) | {demo['leadName']} <-> {demo['peerName']} | Shadow Target: \"{demo['shadowTarget']}\"")
            for ln in demo["lines"]:
                print(f"       [{ln['role']}] {ln['speaker']}: {ln['text']}")

        # 4. Verify Shadowing Word-by-Word Scorer
        st, exact = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/shadow-check",
            {"spokenText": "I want two apples please", "targetSentence": "I want two apples, please!"},
        )
        assert st == 200 and exact["score"] == 100 and exact["stars"] == 3 and exact["passed"]
        print(f"[PASS] Shadowing exact match -> score={exact['score']}%, stars={exact['stars']}, praise={exact['praise']}")

        st, fuzzy = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/shadow-check",
            {"spokenText": "I want two apple please", "targetSentence": "I want two apples, please!"},
        )
        assert st == 200 and fuzzy["score"] == 100 and fuzzy["passed"]
        print(f"[PASS] Shadowing singular/plural tolerance -> score={fuzzy['score']}%, stars={fuzzy['stars']}")

        st, partial = await asyncio.to_thread(
            http_req,
            f"{base}/api/npc/shadow-check",
            {"spokenText": "two apples", "targetSentence": "I want two apples, please!"},
        )
        assert st == 200 and 30 <= partial["score"] <= 60 and len(partial["missedWords"]) >= 2
        print(f"[PASS] Shadowing partial match -> score={partial['score']}%, missed={partial['missedWords']}, tip={partial['tip']}")

        print("\nALL PHASE-2 OPEN-WORLD & LISTEN-AND-SHADOW TESTS PASSED!")
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


if __name__ == "__main__":
    asyncio.run(run_phase2_verification())
