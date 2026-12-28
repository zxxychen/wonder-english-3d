"""100% Offline Multi-Turn Dialogue & Parent Report Simulation (L1 / L2 / L3)."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT_DIR))

from server.llm_engine import LEVEL_PROFILES, chat_with_npc, generate_parent_report  # noqa: E402
from server.storage import Storage  # noqa: E402


SIMULATED_CHILD_TURNS = [
    {"gesture": "wave", "text": ""},
    {"gesture": "", "text": "Hello! How are you?"},
    {"gesture": "", "text": "I am happy! What do you like?"},
    {"gesture": "", "text": "Two apple please!"},
    {"gesture": "", "text": "Let's play a game!"},
    {"gesture": "", "text": "Yellow!"},
    {"gesture": "", "text": "I like banana and strawberry!"},
    {"gesture": "", "text": "Three!"},
    {"gesture": "", "text": "Thank you!"},
]


async def simulate_level(storage: Storage, unit_id: str, level: str) -> None:
    unit = storage.get_textbook(unit_id)
    assert unit is not None
    npc = unit["npcs"][0]
    profile = LEVEL_PROFILES[level]

    print("\n" + "=" * 72)
    print(f"场景：{unit['title']} | NPC：{npc['name']} | 难度：{profile['label']}")
    print(f"规则限制：最多 {profile['maxSentences']} 句 / 单句 ≤ {profile['maxWordsPerSentence']} 词 / TTS 语速 {profile['ttsRate']}x")
    print("=" * 72)

    history = []
    for idx, turn in enumerate(SIMULATED_CHILD_TURNS, start=1):
        label = f"[动作:{turn['gesture']}] {turn['text']}".strip() if turn["gesture"] else turn["text"]
        print(f"\n第 {idx} 轮 · 孩子：{label}")
        if turn["text"]:
            history.append({"role": "child", "speaker": "乐乐 (Mia)", "text": turn["text"], "time": f"10:0{idx}"})

        res = await chat_with_npc(
            unit=unit,
            npc=npc,
            level=level,
            history=history[:-1],
            child_text=turn["text"],
            gesture=turn["gesture"],
            child_name="乐乐 (Mia)",
            llm_config={"enabled": False, "apiKey": ""},
        )
        history.append({"role": "npc", "speaker": npc["name"], "text": res["reply"], "time": f"10:0{idx}"})

        audit = res["audit"]
        print(f"  🤖 {npc['name']}：{res['reply']}")
        print(f"  💡 中文提示：{res['chineseHint']}")
        print(f"  🎯 推荐选项：{res['choices']} | 命中课本词：{res['matchedWords']}")
        print(f"  🛡️ 难度审计：{audit['sentenceCount']}句 / 最长{audit['maxWordsInSentence']}词 / 合规={audit['compliant']}")

    report_bundle = await generate_parent_report(
        unit=unit,
        level=level,
        child_name="乐乐 (Mia)",
        transcript=history,
        duration_sec=165,
        collected_stars=4,
        llm_config={"enabled": False, "apiKey": ""},
    )
    st = report_bundle["stats"]
    rep = report_bundle["report"]

    print("\n--- 📊 自动生成的家长复盘报告 ---")
    print(f"综合评价：{rep['summary']}")
    print(f"已掌握课本词 ({len(st['targetWordsUsed'])}/{st['targetWordsTotal']}): {', '.join(st['targetWordsUsed'])}")
    print(f"待复习课本词: {', '.join(st['targetWordsMissed'])}")
    print("表达亮点：")
    for h in rep["highlights"]:
        print(f"  - {h}")
    print("温和纠偏建议：")
    for tip in rep["gentleTips"]:
        print(f"  - 原句「{tip['original']}」 -> 建议「{tip['improved']}」（{tip['reason']}）")
    print("家庭延伸建议：")
    for act in rep["homeActivities"]:
        print(f"  - {act}")


async def main() -> None:
    storage = Storage(ROOT_DIR / "data")
    for lvl in ("L1", "L2", "L3"):
        await simulate_level(storage, "unit-fruit-market", lvl)


if __name__ == "__main__":
    asyncio.run(main())
