"""Level-constrained AI NPC dialogue engine (deep multi-turn LLM + rich offline engine) and parent report generator."""

from __future__ import annotations

import asyncio
import difflib
import json
import re
import time
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional, Tuple


LEVEL_PROFILES: Dict[str, Dict[str, Any]] = {
    "L1": {
        "code": "L1",
        "label": "L1 启蒙 (3–6岁 · Pre-A1)",
        "maxSentences": 2,
        "maxWordsPerSentence": 6,
        "ttsRate": 0.76,
        "ttsPitch": 1.12,
        "rulesPrompt": (
            "STRICT LEVEL L1 (Ages 3-6, Pre-A1 Beginner): "
            "Use ONLY 1 to 2 very short sentences. Each sentence MUST have 6 words or fewer. "
            "Use only simple present tense and basic kid words plus the textbook target words. "
            "No complex clauses, no idioms, no passive voice. "
            "Keep the conversation playful and keep going for many fun turns! "
            "Always end with an easy A-or-B choice, a color/number question, or a single-word prompt."
        ),
    },
    "L2": {
        "code": "L2",
        "label": "L2 进阶 (6–9岁 · A1)",
        "maxSentences": 3,
        "maxWordsPerSentence": 10,
        "ttsRate": 0.88,
        "ttsPitch": 1.05,
        "rulesPrompt": (
            "STRICT LEVEL L2 (Ages 6-9, CEFR A1 Elementary): "
            "Use 2 to 3 friendly sentences. Each sentence MUST have 10 words or fewer. "
            "Chat freely about the storybook world, colors, numbers, favorites, feelings, and pretend-play mini-adventures "
            "while naturally weaving in the textbook target words and sentence patterns. "
            "If the child makes a small grammar mistake, gently model the right phrase in your reply (recasting) without criticizing. "
            "Always keep the story moving with an engaging question so the child wants to chat more!"
        ),
    },
    "L3": {
        "code": "L3",
        "label": "L3 流利 (9–12岁 · A2)",
        "maxSentences": 4,
        "maxWordsPerSentence": 15,
        "ttsRate": 1.0,
        "ttsPitch": 1.0,
        "rulesPrompt": (
            "STRICT LEVEL L3 (Ages 9-12, CEFR A2 Pre-Intermediate): "
            "Use 2 to 4 vivid, playful sentences. Keep each sentence 15 words or fewer. "
            "Build an imaginative multi-turn roleplay adventure (mini quests, riddles, cooking/exploring stories, sharing preferences and reasons) "
            "while organically reinforcing the textbook vocabulary. Ask open-ended 'why', 'how', or 'what happens next' questions."
        ),
    },
}


def get_level_profile(level: str) -> Dict[str, Any]:
    return LEVEL_PROFILES.get(level, LEVEL_PROFILES["L1"])


def _pluralize(word: str) -> str:
    w = word.strip()
    if not w or " " in w or w.endswith("s"):
        return w
    if w.endswith("y") and len(w) > 2 and w[-2] not in "aeiou":
        return w[:-1] + "ies"
    return w + "s"


# Common Web Speech ASR child-voice phonetic misrecognitions -> clean target word forgiveness!
CHILD_ASR_PHONETIC_MAP: Dict[str, List[str]] = {
    "apple": ["ap pull", "appo", "able", "april"],
    "banana": ["ba nana", "nana", "bananas"],
    "strawberry": ["straw berry", "star berry", "stawberry"],
    "orange": ["or ange", "oringe", "arrange"],
    "panda": ["pen da", "pander", "banda"],
    "elephant": ["el a fant", "elefant", "ele phone"],
    "giraffe": ["gi raff", "juraff", "draft"],
    "dinosaur": ["dino saw", "di no", "dinosour"],
    "volcano": ["vol cano", "ball cano"],
    "rainbow": ["rain bow", "ring bow"],
    "magic": ["mah jik", "majic", "matrick"],
    "castle": ["cas tle", "cassel", "cattle"],
    "floppy": ["flop ee", "flopy", "fluffy"],
    "adventure": ["ad ven ture", "adventurer"],
    "whale": ["well", "wail", "while"],
    "ocean": ["oh shun", "motion"],
    "bubble": ["babble", "buble"],
    "teacher": ["ticher", "teach her"],
    "pencil": ["pen sill", "pensil"],
    "footprints": ["foot print", "foot prince", "food prints"],
    "fossil": ["fo sil", "faw sil", "faucet"],
    "astronaut": ["astro not", "astro nut", "as tro naught"],
    "gravity": ["grab it", "grav ity"],
    "treasure": ["trea sure", "tray sure"],
    "rescue": ["rest you", "res queue"],
    "please": ["pleas", "police", "peas"],
    "thank you": ["tank you", "sank you", "thanks"],
}


def match_target_words(text: str, target_words: List[str]) -> List[str]:
    """Detect textbook target words spoken by the child (handles plurals & child-voice ASR forgiveness)."""
    lowered = re.sub(r"[^a-zA-Z0-9\s']", " ", (text or "").lower())
    tokens = [t for t in lowered.split() if t]
    matched: List[str] = []
    for word in target_words:
        w = word.strip().lower()
        if not w:
            continue
        if " " in w:
            aliases = [w] + CHILD_ASR_PHONETIC_MAP.get(w, [])
            if any(a in lowered for a in aliases):
                matched.append(word)
        else:
            stem = w[:-1] + "ies" if w.endswith("y") else w + "e?s"
            pattern = rf"\b(?:{re.escape(w)}|{stem})\b"
            if re.search(pattern, lowered):
                matched.append(word)
                continue
            # Check child-voice phonetic aliases or close fuzzy ratio (>= 0.8)
            aliases = CHILD_ASR_PHONETIC_MAP.get(w, [])
            if any(a in lowered for a in aliases):
                matched.append(word)
                continue
            if len(w) >= 5 and any(difflib.SequenceMatcher(None, tok, w).ratio() >= 0.8 for tok in tokens):
                matched.append(word)
    return matched


BLOCKED_CHILD_SAFETY_TERMS = (
    "kill", "murder", "blood", "gun", "weapon", "suicide", "hate you", "stupid", "idiot", "hell", "damn", "sex", "drug"
)


OFF_TOPIC_DRIFT_TERMS = (
    "as an ai",
    "language model",
    "stock market",
    "bitcoin",
    "politics",
    "programming",
    "python code",
    "javascript",
    "equation",
    "calculus",
    "university",
    "salary",
    "investment",
)


def evaluate_plot_drift(
    reply_text: str,
    unit: Dict[str, Any],
    current_beat: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Layer 3 Anti-Drift Verifier: ensures NPC stays anchored inside the ORT Stage story beat."""
    low = (reply_text or "").lower()
    if any(term in low for term in OFF_TOPIC_DRIFT_TERMS):
        return {"onTopic": False, "reason": "off_topic_jargon", "anchorHits": []}

    anchor_pool = set()
    for w in unit.get("targetWords") or []:
        anchor_pool.add(str(w).strip().lower())
    if current_beat:
        for w in current_beat.get("anchorWords") or []:
            anchor_pool.add(str(w).strip().lower())
    for n in unit.get("npcs") or []:
        for tok in str(n.get("name", "")).lower().split():
            if len(tok) >= 3:
                anchor_pool.add(tok)
    if unit.get("ortStage"):
        anchor_pool.update({"floppy", "magic", "key", "adventure", "story"})

    hits = []
    for kw in anchor_pool:
        if not kw:
            continue
        stem = kw[:-1] if kw.endswith("s") and len(kw) > 3 else kw
        if re.search(rf"\b{re.escape(stem)}[a-z]*\b", low):
            hits.append(kw)

    return {
        "onTopic": len(hits) > 0,
        "reason": "ok" if hits else "missing_story_anchor",
        "anchorHits": sorted(hits)[:6],
    }


def is_child_safe_text(text: str) -> bool:
    low = (text or "").lower()
    return not any(re.search(rf"\b{re.escape(term)}\b", low) for term in BLOCKED_CHILD_SAFETY_TERMS)


def audit_npc_reply(reply_text: str, level: str) -> Tuple[str, Dict[str, Any]]:
    """Server-side dual guardrail: child content safety + English proficiency constraints."""
    profile = get_level_profile(level)
    max_sents = profile["maxSentences"]
    max_wps = profile["maxWordsPerSentence"]

    cleaned = re.sub(r"\s+", " ", (reply_text or "").strip())
    safety_triggered = False
    if not cleaned or not is_child_safe_text(cleaned):
        cleaned = "Let's keep our adventure sunny and fun! What do you see here?"
        safety_triggered = True

    raw_sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", cleaned) if s.strip()]
    adjusted = False

    if len(raw_sentences) > max_sents:
        raw_sentences = raw_sentences[:max_sents]
        adjusted = True

    enforced_sentences: List[str] = []
    max_observed_words = 0

    for sent in raw_sentences:
        words = sent.split()
        if len(words) > max_wps + 2:
            punct = sent[-1] if sent[-1] in ".!?" else "!"
            trimmed = " ".join(words[:max_wps]).rstrip(",;:")
            sent = trimmed + punct
            words = sent.split()
            adjusted = True
        max_observed_words = max(max_observed_words, len(words))
        enforced_sentences.append(sent)

    final_text = " ".join(enforced_sentences)
    compliant = (len(enforced_sentences) <= max_sents) and (max_observed_words <= max_wps + 2)

    return final_text, {
        "level": profile["code"],
        "sentenceCount": len(enforced_sentences),
        "maxSentencesAllowed": max_sents,
        "maxWordsInSentence": max_observed_words,
        "maxWordsAllowed": max_wps,
        "adjusted": adjusted,
        "safetyPassed": not safety_triggered,
        "compliant": compliant and (not safety_triggered),
    }


def _call_openai_compat_sync(
    llm_config: Dict[str, Any],
    messages: List[Dict[str, str]],
    temperature: float = 0.75,
    max_tokens: int = 480,
    timeout: int = 25,
) -> str:
    base_url = str(llm_config.get("baseUrl", "https://api.openai.com/v1")).rstrip("/")
    api_key = str(llm_config.get("apiKey", "")).strip()
    model = str(llm_config.get("model", "gpt-4o-mini")).strip()

    # Local Ollama / LM Studio endpoints often allow a dummy key like "ollama"
    is_local = any(h in base_url for h in ("localhost", "127.0.0.1"))
    if not api_key and not is_local:
        raise ValueError("API key not configured")
    auth_key = api_key or "ollama"

    url = f"{base_url}/chat/completions"
    body = json.dumps(
        {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {auth_key}",
            "User-Agent": "WonderEnglish3D/1.0",
        },
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return data["choices"][0]["message"]["content"]


def _extract_json_block(raw: str) -> Optional[Dict[str, Any]]:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", text, re.S)
        if m:
            try:
                return json.loads(m.group(0))
            except json.JSONDecodeError:
                return None
    return None


def _pick_by_level(level: str, l1: str, l2: str, l3: str) -> str:
    return l1 if level == "L1" else (l2 if level == "L2" else l3)


def _demo_npc_reply(
    unit: Dict[str, Any],
    npc: Dict[str, Any],
    level: str,
    child_text: str,
    gesture: str,
    history: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Rich multi-turn offline roleplay engine covering 12+ conversational intents, mini-games & story progression."""
    words = unit.get("targetWords", ["apple", "banana", "please"])
    sentences = unit.get("targetSentences", ["Hello!"])
    lowered = (child_text or "").lower().strip()
    matched = match_target_words(child_text, words)
    theme = unit.get("theme", "market")
    npc_name = npc.get("name", "Buddy")

    child_turns = [h for h in history if h.get("role") == "child"]
    turn_idx = len(child_turns)

    used_before = set()
    for h in child_turns:
        used_before.update(match_target_words(h.get("text", ""), words))
    used_before.update(matched)
    remaining = [w for w in words if w not in used_before]
    next_word = remaining[0] if remaining else words[turn_idx % len(words)]
    alt_word = remaining[1] if len(remaining) > 1 else words[(turn_idx + 1) % len(words)]
    plural_next = _pluralize(next_word)

    # 1. Pure Gesture Interactions
    if gesture == "wave" and not lowered:
        greet = npc.get("greeting", {}).get(level) or f"Hi, I am {npc_name}!"
        return {
            "reply": greet,
            "chineseHint": f"{npc_name} 看到你在挥手啦！试试用英语回一句 Hello 或聊聊课本单词吧~",
            "choices": ["Hello!", f"I like {words[0]}!", "Let's play a game!"],
            "emotion": "wave",
            "praise": "挥手打招呼真棒！",
            "matchedWords": [],
        }

    if gesture == "jump" and not lowered:
        reply = _pick_by_level(
            level,
            f"Wow, nice jump! Say {next_word}!",
            f"Awesome jump! You jumped so high! Can we play with {next_word}?",
            f"What an awesome Mario jump! You look full of energy today. What adventure should we try next with {next_word}?",
        )
        return {
            "reply": reply,
            "chineseHint": f"跳得真高！试着用英语说说 {next_word}，或者邀请小伙伴一起玩游戏！",
            "choices": [f"I want {next_word}!", "Let's play a game!"],
            "emotion": "cheer",
            "praise": "活力满满的跳跃！",
            "matchedWords": [],
        }

    # 2. Child asks NPC a question! ("what is your name", "how are you", "what do you like")
    if any(p in lowered for p in ("your name", "who are you")):
        reply = _pick_by_level(
            level,
            f"I am {npc_name}! What is your name?",
            f"My name is {npc_name}! I love meeting new friends. What do you like to play?",
            f"I am {npc_name}, your friend in this storybook world! I love chatting and going on adventures with you. What is your favorite thing to do?",
        )
        return {
            "reply": reply,
            "chineseHint": f"你主动用英语提问啦！试着回答你喜欢什么或聊聊 {next_word} 吧~",
            "choices": [f"I like {next_word}!", "I am happy today!"],
            "emotion": "happy",
            "praise": "太棒了，会主动提问！",
            "matchedWords": matched,
        }

    if "how are you" in lowered:
        reply = _pick_by_level(
            level,
            "I am happy! And you?",
            "I am super happy today! Thank you for asking. How are you feeling?",
            "I am feeling wonderful because the sun is shining and you are here! How are you feeling today, and what made you smile?",
        )
        return {
            "reply": reply,
            "chineseHint": "真有礼貌！告诉小伙伴你今天开心吗（I am happy / great）！",
            "choices": ["I am happy!", "I am great, thank you!"],
            "emotion": "happy",
            "praise": "超地道日常寒暄！",
            "matchedWords": matched,
        }

    if any(p in lowered for p in ("what do you like", "your favorite")):
        fav = words[0] if words else "apple"
        reply = _pick_by_level(
            level,
            f"I like {fav}! Do you?",
            f"My favorite is {fav} because it is so fun! What about you?",
            f"Great question! I really love {fav}, and I also enjoy {alt_word} on sunny days. Which one do you like better and why?",
        )
        return {
            "reply": reply,
            "chineseHint": f"{npc_name} 告诉你它最喜欢 {fav}，快说说你喜欢什么吧~",
            "choices": [f"I like {fav} too!", f"I like {alt_word}!"],
            "emotion": "happy",
            "praise": "互动超自然！",
            "matchedWords": matched,
        }

    # 2b. Oxford Reading Tree special Magic Key & Floppy easter-egg delight!
    if any(k in lowered for k in ("magic key", "floppy")):
        reply = _pick_by_level(
            level,
            "Woof! Magic key glows! Open box!",
            "Woof woof! Floppy is wagging his tail! Look, the magic key is glowing!",
            "Woof woof! Floppy hears you calling! The golden magic key is glowing bright—where should our Oxford adventure take us next?",
        )
        return {
            "reply": reply,
            "chineseHint": "🗝️ 触发牛津树魔法钥匙彩蛋！小狗 Floppy 开心摇尾巴啦，快试试用英语打开宝箱或城堡大门~",
            "choices": ["Open the magic box!", "Come on, Floppy!", "Look at the castle!"],
            "emotion": "cheer",
            "praise": "🗝️ 牛津树魔法钥匙闪闪发光！",
            "matchedWords": matched,
        }

    # 3. Mini-Game / Play / Riddle / Weather Magic Request!
    if any(k in lowered for k in ("rain", "rainy", "snow", "snowy", "sakura", "sunny", "sunset", "night")):
        wx = (
            "rain" if "rain" in lowered
            else "snow" if "snow" in lowered
            else "sakura" if "sakura" in lowered
            else "sunset" if "sunset" in lowered
            else "night" if "night" in lowered
            else "sunny"
        )
        reply = _pick_by_level(
            level,
            f"Magic! Look, {wx} sky!",
            f"Whoa, weather magic! Look at the {wx} sky! Do you like it?",
            f"Amazing weather magic! You changed Hyrule's sky to {wx}! What should we do in this {wx} weather?",
        )
        return {
            "reply": reply,
            "chineseHint": f"✨ 英语天气魔法生效！3D 天空已切换成 {wx}，快观察周围变化吧~",
            "choices": ["It is sunny!", "Make it rain!", "Make it snow!"],
            "emotion": "cheer",
            "praise": f"天气魔法：{wx}！",
            "matchedWords": matched,
            "worldEffect": wx,
        }

    if any(k in lowered for k in ("game", "play", "riddle", "story", "fun")):
        riddles = [
            ("What fruit is yellow and monkeys love it?", "Banana!", "猜谜小游戏：什么水果黄黄的、小猴子最爱吃？"),
            ("What animal is black and white and loves bamboo?", "Panda!", "猜谜小游戏：什么动物黑白相间、最爱吃竹子？"),
            ("What appears in the sky with seven colors after rain?", "Rainbow!", "猜谜小游戏：雨后天上出现七种颜色的是什么？"),
        ]
        r_q, r_ans, r_cn = riddles[turn_idx % len(riddles)]
        reply = _pick_by_level(
            level,
            f"Yes, riddle time! Yellow fruit? {next_word.capitalize()} or banana?",
            f"Yay, riddle game! {r_q}",
            f"Ooh, I love Hyrule riddles! Here is one for you: {r_q}",
        )
        return {
            "reply": reply,
            "chineseHint": r_cn,
            "choices": [r_ans, "Red apple!", f"I see {next_word}!"],
            "emotion": "cheer",
            "praise": "开启海拉鲁猜谜！",
            "matchedWords": matched,
        }

    # 4. Colors detected!
    color_match = re.search(r"\b(red|yellow|blue|green|pink|purple|white|black|brown)\b", lowered)
    if color_match and not matched:
        col = color_match.group(1)
        reply = _pick_by_level(
            level,
            f"Nice {col}! {next_word.capitalize()} is cool!",
            f"Ooh, {col} is a pretty color! Can we find a {col} {next_word} here?",
            f"I adore the color {col}! Everything looks brighter in {col}. Imagine a giant {col} {next_word}—what would you do with it?",
        )
        return {
            "reply": reply,
            "chineseHint": f"颜色词 {col} 用得太棒了！试着把颜色和课本词 {next_word} 组合起来说吧~",
            "choices": [f"A {col} {next_word}!", f"I like {col}!"],
            "emotion": "cheer",
            "praise": f"色彩词汇 {col} 满分！",
            "matchedWords": matched,
        }

    # 5. Numbers detected!
    num_match = re.search(r"\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\b", lowered)
    if num_match and not matched:
        num = num_match.group(1)
        reply = _pick_by_level(
            level,
            f"Wow, {num}! Count with me!",
            f"Great counting! {num.capitalize()} is a big number! Do you want {num} {plural_next}?",
            f"Awesome counting skills! Having {num} {plural_next} sounds like a mini party. Who would you share them with?",
        )
        return {
            "reply": reply,
            "chineseHint": f"会用英语数数啦（{num}）！可以接着说说 {num} {plural_next} 或分享给谁~",
            "choices": [f"Yes, {num} {plural_next}!", "Share with my mom!"],
            "emotion": "cheer",
            "praise": "英语数数小能手！",
            "matchedWords": matched,
        }

    # 6. Feelings / Mood
    mood_match = re.search(r"\b(happy|great|good|excited|sad|tired|hungry|thirsty)\b", lowered)
    if mood_match and not matched:
        mood = mood_match.group(1)
        if mood in ("sad", "tired"):
            reply = _pick_by_level(
                level,
                "Big hug! Play with me?",
                f"Sending you a warm hug! Let's rest and look at {next_word} together.",
                f"Oh, sending you a giant storybook hug! Whenever I feel {mood}, talking with friends or exploring {next_word} cheers me up. Want a gentle game?",
            )
        elif mood in ("hungry", "thirsty"):
            reply = _pick_by_level(
                level,
                "Yum! Apple or banana?",
                "Me too! Let's make a yummy fruit picnic! What should we eat first?",
                "My tummy is rumbling too! Let's pretend to make the biggest fruit salad in the world. What two yummy things should we put inside?",
            )
        else:
            reply = _pick_by_level(
                level,
                f"Yay, {mood}! Say {next_word}!",
                f"I am glad you feel {mood}! Let's celebrate and explore {next_word}!",
                f"Hearing that you feel {mood} makes my whole day brighter! Shall we go on a little quest to find {next_word} and {alt_word}?",
            )
        return {
            "reply": reply,
            "chineseHint": "真实表达心情太棒了！继续和小伙伴聊下去吧~",
            "choices": ["Yes, let's go!", f"I want {next_word}!"],
            "emotion": "happy",
            "praise": "真情实感英语表达！",
            "matchedWords": matched,
        }

    # 7. Thank you / Goodbye
    if any(k in lowered for k in ("thank", "thanks")):
        reply = _pick_by_level(
            level,
            "You are welcome! High five!",
            f"You are very welcome! You are so polite. Want to play a game with {next_word}?",
            f"You are so welcome, my polite friend! It is such a joy chatting with you. Should we try a riddle about {next_word} next?",
        )
        return {
            "reply": reply,
            "chineseHint": "真有礼貌！可以继续开启新话题或小游戏哦~",
            "choices": [f"Yes, {next_word} please!", "Let's play a game!"],
            "emotion": "cheer",
            "praise": "礼貌用语满分！",
            "matchedWords": matched,
        }

    if any(k in lowered for k in ("bye", "goodbye", "see you")):
        reply = _pick_by_level(
            level,
            "Bye bye! See you soon!",
            "Goodbye my friend! You spoke great English today. Come play again soon!",
            "See you next time, brave adventurer! You did a fantastic job practicing English today, and I cannot wait for our next story!",
        )
        return {
            "reply": reply,
            "chineseHint": "可以点右上角「结束并生成报告」看看今天的学习复盘哦~",
            "choices": ["See you soon!", "Let's talk more!"],
            "emotion": "wave",
            "praise": "完美礼貌道别！",
            "matchedWords": matched,
        }

    # 8. Yes / No contextual continuation
    if re.fullmatch(r"(yes|yeah|yep|ok|okay|sure|no|nope)[.!]?", lowered):
        is_yes = not lowered.startswith("no")
        if is_yes:
            reply = _pick_by_level(
                level,
                f"Yay! Look, {next_word}! Red or yellow?",
                f"Awesome! Let's look at {next_word} together. What color do you like?",
                f"Hooray, I love your energy! Let's imagine we found a magical {next_word} right here. What color is it, and what can it do?",
            )
        else:
            reply = _pick_by_level(
                level,
                f"Okay! Try {alt_word} instead?",
                f"No problem at all! Would you like to talk about {alt_word} or play a game?",
                f"That is totally fine! You are the captain of our adventure. Would you rather explore {alt_word} or invent a silly story together?",
            )
        return {
            "reply": reply,
            "chineseHint": f"回应很及时！试着用完整小短句回答吧（如 Yellow / I like {next_word}）~",
            "choices": [f"I like {next_word}!", "Yellow!", "Let's play a game!"],
            "emotion": "happy",
            "praise": "对话接得超顺畅！",
            "matchedWords": matched,
        }

    # 9. Greeting
    if any(k in lowered for k in ("hello", "hi", "good morning", "hey")) and not matched:
        reply = _pick_by_level(
            level,
            f"Hi friend! {next_word.capitalize()} or {alt_word}?",
            f"Hello! Nice to see you! Do you like {next_word} or {alt_word}?",
            f"Hello! I am so happy to meet you here today. Which one catches your eye first: {next_word} or {alt_word}?",
        )
        return {
            "reply": reply,
            "chineseHint": f"对方在问你喜欢 {next_word} 还是 {alt_word}，选一个说出来吧！",
            "choices": [f"I want {next_word}, please!", f"I like {alt_word}!", "How are you?"],
            "emotion": "happy",
            "praise": "大方用英语打招呼啦！",
            "matchedWords": matched,
        }

    # 10. Child used a Textbook Target Word! (Varied multi-turn story follow-ups so it never feels repetitive)
    if matched:
        spoke = matched[0]
        already_polite = "please" in lowered
        variant = turn_idx % 3

        if theme == "market":
            if variant == 0:
                reply = _pick_by_level(
                    level,
                    f"Yummy {spoke}! Say thank you!" if already_polite else f"Yummy {spoke}! Say please!",
                    f"Great job! Here is a sweet {spoke}. What color is it, or do you want {next_word}?",
                    f"Wonderful choice! Our {spoke} is super fresh and sweet today. Would you like two of them, or shall we make a fruit salad with {next_word}?",
                )
            elif variant == 1:
                reply = _pick_by_level(
                    level,
                    f"Ooh, sweet {spoke}! Red or yellow?",
                    f"I love {spoke} too! How many {plural_next} should we put in your basket?",
                    f"You have great taste! Buying {spoke} is so fun. If we host a picnic for our friends, how many {_pluralize(spoke)} should we bring?",
                )
            else:
                reply = _pick_by_level(
                    level,
                    f"Super! One, two, three {spoke}!",
                    f"Awesome! You are a pro shopper! Let's also check out {next_word}. Do you like it?",
                    f"Bravo, you are a superstar market shopper! I have a secret recipe mixing {spoke} and {next_word}. Do you think it would taste yummy?",
                )
            hint = f"太棒了！你说出了课本词 {spoke}！可以聊聊它的颜色、数量，或者再点一个 {next_word}~"
        elif theme == "zoo":
            if variant == 0:
                reply = _pick_by_level(
                    level,
                    f"Yes, cute {spoke}! Big or small?",
                    f"Look! The {spoke} is waving at us! Is it big or cute?",
                    f"Awesome observation! The {spoke} is one of our star animals here. What do you think it loves to eat or do all day?",
                )
            elif variant == 1:
                reply = _pick_by_level(
                    level,
                    f"Cool {spoke}! Can it jump?",
                    f"The {spoke} loves playing! Can you jump like a {spoke}, or spot the {next_word}?",
                    f"That {spoke} looks so playful today! If you could be a {spoke} for one day, what fun trick would you try first?",
                )
            else:
                reply = _pick_by_level(
                    level,
                    f"Yay, {spoke}! Look, {next_word}!",
                    f"You know so many animals! Next on our map is the {next_word}. Ready to go?",
                    f"You are an amazing zoo explorer! Right past the {spoke} is our {next_word} zone. What do you expect to see there?",
                )
            hint = f"好棒！成功解锁 {spoke}！试着回答它的特点（big / cute / jump）或聊聊 {next_word}！"
        else:
            if variant == 0:
                reply = _pick_by_level(
                    level,
                    f"Nice {spoke}! I am happy!",
                    f"Awesome! You said {spoke}! What color is your {spoke} at home?",
                    f"That is lovely! Talking about {spoke} makes this cottage feel so warm. How do you enjoy {next_word} with your family?",
                )
            else:
                reply = _pick_by_level(
                    level,
                    f"Great {spoke}! Look at {next_word}!",
                    f"Cool! I like {spoke} too! Can we make a cozy story with {next_word}?",
                    f"I love hearing about your {spoke}! Let's invent a mini bedtime adventure featuring {spoke} and {next_word}. How should it start?",
                )
            hint = f"太棒啦！说出课本词 {spoke}！可以继续聊聊颜色、故事或者 {next_word}~"

        return {
            "reply": reply,
            "chineseHint": hint,
            "choices": [
                f"Two {plural_next}, please!" if theme == "market" else f"Look at the {next_word}!",
                "Yellow!" if variant == 1 else "Thank you!",
                "Let's play a game!",
            ],
            "emotion": "cheer",
            "praise": f"命中课本词：{', '.join(matched)}！",
            "matchedWords": matched,
        }

    # 11. General open-ended warm follow-up (keeps chatting naturally about whatever the child said!)
    sample_sent = sentences[turn_idx % len(sentences)]
    snippet = " ".join(child_text.strip().split()[:4])
    reply = _pick_by_level(
        level,
        f"Cool! Say {next_word}! {next_word.capitalize()} or {alt_word}?",
        f"Ooh, '{snippet}' sounds fun! Tell me more, or try saying: {sample_sent}",
        f"That is so interesting! I love chatting about '{snippet}' with you. How does it connect to {next_word}, or shall we play a quick guessing game?",
    )
    return {
        "reply": reply,
        "chineseHint": f"勇敢开口真棒！可以继续自由聊，也可以试着把 {next_word} 放进句子里~",
        "choices": [sample_sent, f"I like {next_word}!", "Let's play a game!"],
        "emotion": "encourage",
        "praise": "勇敢开口自由表达！",
        "matchedWords": matched,
    }


async def chat_with_npc(
    unit: Dict[str, Any],
    npc: Dict[str, Any],
    level: str,
    history: List[Dict[str, Any]],
    child_text: str,
    gesture: str,
    child_name: str,
    llm_config: Dict[str, Any],
) -> Dict[str, Any]:
    profile = get_level_profile(level)
    target_words = unit.get("targetWords", [])
    target_sentences = unit.get("targetSentences", [])
    matched = match_target_words(child_text, target_words)

    # Track words already practiced so the LLM naturally expands to new topics & remaining words
    practiced = set(matched)
    for h in history:
        if h.get("role") == "child":
            practiced.update(match_target_words(h.get("text", ""), target_words))
    remaining = [w for w in target_words if w not in practiced]
    child_turns = sum(1 for h in history if h.get("role") == "child") + (1 if child_text.strip() else 0)

    # 3-Beat Nintendo / Oxford Reading Tree Story Quest State Machine!
    beats = unit.get("storyBeats") or []
    if len(practiced) >= 2 and child_turns >= 3:
        story_beat = 3
        story_label = "🏆 剧情 3/3 · 冒险大胜利"
    elif len(practiced) >= 1 or child_turns >= 2:
        story_beat = 2
        story_label = "✨ 剧情 2/3 · 趣味探索任务"
    else:
        story_beat = 1
        story_label = "🌱 剧情 1/3 · 初遇打招呼"

    current_beat = next((b for b in beats if int(b.get("beat", 0)) == story_beat), None)
    if current_beat and current_beat.get("title"):
        story_label = current_beat["title"]

    strict_plot = bool(unit.get("strictPlotGuard") or unit.get("ortStage"))
    ort_stage = unit.get("ortStage")

    story_progress = {
        "beat": story_beat,
        "total": 3,
        "label": story_label,
        "goalCn": current_beat.get("goalCn", "") if current_beat else "",
        "modelLine": current_beat.get("modelLine", "") if current_beat else "",
        "ortStage": ort_stage,
        "phonicsFocus": unit.get("phonicsFocus", ""),
        "strictPlotGuard": strict_plot,
        "completed": story_beat == 3,
        "practicedCount": len(practiced),
        "targetCount": len(target_words),
    }

    # Gentle phonics tip if child almost pronounced a remaining target word
    pronunciation_tip = ""
    if child_text.strip() and not matched and remaining:
        spoken_tokens = [re.sub(r"[^a-z]", "", t.lower()) for t in child_text.split()]
        for rem in remaining:
            r_clean = re.sub(r"[^a-z]", "", rem.lower())
            if len(r_clean) >= 4 and any(
                tok and (tok[:3] == r_clean[:3] or difflib.SequenceMatcher(None, tok, r_clean).ratio() >= 0.72)
                for tok in spoken_tokens
            ):
                pronunciation_tip = f"发音小提示：差点就读对「{rem}」啦，可以放慢一点重读一遍哦~"
                break

    # Child safety pre-filter on user input
    if child_text and not is_child_safe_text(child_text):
        safe_reply = _pick_by_level(
            level,
            "Let's play happy games! Smile!",
            "Let's use kind words in our adventure world! Shall we explore together?",
            "In our sunny storybook kingdom we always use kind and friendly words! Let's get back to our fun English quest!",
        )
        enforced_reply, audit = audit_npc_reply(safe_reply, level)
        return {
            "reply": enforced_reply,
            "chineseHint": "在童话世界里我们要用友善礼貌的话交流哦~",
            "choices": ["Hello!", "Let's play a game!"],
            "emotion": "encourage",
            "praise": "保持友善交流！",
            "matchedWords": [],
            "audit": audit,
            "engine": "safety-guard",
            "ttsRate": profile["ttsRate"],
            "ttsPitch": profile["ttsPitch"],
        }

    is_local_llm = any(h in str(llm_config.get("baseUrl", "")) for h in ("localhost", "127.0.0.1"))
    use_llm = bool(llm_config.get("enabled") and (llm_config.get("apiKey") or is_local_llm))
    result: Optional[Dict[str, Any]] = None
    engine_used = "demo"
    error_note = ""

    if use_llm:
        allowed_chars = ", ".join(n.get("name", "") for n in (unit.get("npcs") or []) if n.get("name"))
        beat_block = ""
        if current_beat:
            beat_block = (
                f"ACTIVE STORY BEAT ({story_beat}/3): {current_beat.get('title', '')}\n"
                f"BEAT GOAL: {current_beat.get('goalEn', '')}\n"
                f"MANDATORY ANCHOR WORDS (use at least 1 in your reply!): {', '.join(current_beat.get('anchorWords') or target_words[:4])}\n"
                f"MODEL LINE FOR CHILD: {current_beat.get('modelLine', '')}\n"
            )
        anti_drift_block = (
            "ANTI-DRIFT PLOT LOCK (OXFORD READING TREE STRICT MODE):\n"
            f"- Stay 100% inside this storybook episode ({unit.get('title', '')}) and allowed characters ({allowed_chars}, Floppy).\n"
            "- NEVER drift into unrelated real-world facts, long lectures, or off-topic tangents.\n"
            "- If the child says something off-topic, give a warm 2–3 word nod and IMMEDIATELY steer back to the current Beat Goal.\n"
            "- Every reply MUST naturally include at least ONE word from Mandatory Anchor Words or Target Vocabulary.\n"
            if strict_plot
            else "CONVERSATION DEPTH: Remember what the child said earlier and keep the playful storybook adventure moving smoothly.\n"
        )

        system_prompt = (
            f"You are {npc['name']}, an expressive storybook 3D NPC talking with a child named {child_name}.\n"
            f"Persona: {npc.get('persona', '')}\n"
            f"Textbook Unit: {unit.get('title', '')} ({unit.get('subtitle', '')})\n"
            f"Phonics Focus: {unit.get('phonicsFocus', 'Clear kid-friendly pronunciation')}\n"
            f"Target Vocabulary: {', '.join(target_words)}\n"
            f"Already Spoken by Child: {', '.join(sorted(practiced)) or 'None yet'}\n"
            f"Still To Explore: {', '.join(remaining) or 'All mastered!'}\n"
            f"{beat_block}"
            f"Target Sentences: {' | '.join(target_sentences)}\n"
            f"{profile['rulesPrompt']}\n"
            f"{anti_drift_block}"
            "SAFETY: Always stay warm, child-safe, patient, and encouraging. Never scold the child.\n"
            "OUTPUT FORMAT: Return ONLY valid JSON with these keys:\n"
            '{"reply": "English reply strictly obeying the level limits and plot lock", '
            '"chineseHint": "One short warm Chinese tip for the child (<=28 Chinese chars)", '
            '"choices": ["Short English reply option 1", "Short English reply option 2", "Fun option 3"], '
            '"emotion": "happy|wave|cheer|encourage", '
            '"praise": "Short Chinese praise (<=12 chars)"}'
        )

        # Keep up to 16 turns of memory for coherent multi-turn story progression
        messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
        for turn in history[-16:]:
            role = "assistant" if turn.get("role") == "npc" else "user"
            messages.append({"role": role, "content": str(turn.get("text", ""))})

        user_msg = child_text.strip() if child_text.strip() else f"(Child performed physical gesture: {gesture})"
        if gesture and child_text.strip():
            user_msg = f"[Gesture: {gesture}] {child_text.strip()}"
        messages.append({"role": "user", "content": user_msg})

        llm_temp = 0.35 if strict_plot else 0.72
        try:
            raw = await asyncio.to_thread(_call_openai_compat_sync, llm_config, messages, llm_temp, 420, 25)
            parsed = _extract_json_block(raw)
            if parsed and parsed.get("reply"):
                result = {
                    "reply": str(parsed.get("reply", "")),
                    "chineseHint": str(parsed.get("chineseHint", "试试用英语回复小伙伴吧~")),
                    "choices": [str(c) for c in (parsed.get("choices") or [])[:3]],
                    "emotion": str(parsed.get("emotion", "happy")),
                    "praise": str(parsed.get("praise", "说得真棒！")),
                    "matchedWords": matched,
                }
                engine_used = "llm"
            else:
                result = {
                    "reply": raw.strip(),
                    "chineseHint": "听一听小伙伴说了什么，用英语回答吧~",
                    "choices": [target_words[0].capitalize(), "Thank you!"] if target_words else ["Hello!", "Yes!"],
                    "emotion": "happy",
                    "praise": "互动很棒！",
                    "matchedWords": matched,
                }
                engine_used = "llm"
        except Exception as exc:
            error_note = f"LLM 回退至内置分级引擎: {exc}"

    drift_repaired = False
    drift_info: Dict[str, Any] = {"onTopic": True, "reason": "ok", "anchorHits": []}

    # Layer 3 & 4: Post-Generation Anti-Drift Verifier + 1-Shot LLM Auto-Repair / Deterministic Plot Clamp!
    if result is not None and engine_used == "llm" and strict_plot:
        cand_enforced, cand_audit = audit_npc_reply(result["reply"], level)
        drift_info = evaluate_plot_drift(cand_enforced, unit, current_beat)
        if not drift_info["onTopic"] or cand_audit.get("adjusted") or not cand_audit.get("safetyPassed"):
            anchor_hint = ", ".join((current_beat or {}).get("anchorWords") or target_words[:4])
            repair_msgs = [
                {
                    "role": "system",
                    "content": (
                        f"Rewrite the NPC line strictly for Oxford Reading Tree ({unit.get('title')}). "
                        f"Rules: <= {profile['maxSentences']} sentences, <= {profile['maxWordsPerSentence']} words per sentence, "
                        f"MUST include at least one of [{anchor_hint}]. Return ONLY the plain English reply."
                    ),
                },
                {"role": "user", "content": f"Draft to fix: {result['reply']}"},
            ]
            repaired_ok = False
            try:
                rep_raw = await asyncio.to_thread(_call_openai_compat_sync, llm_config, repair_msgs, 0.15, 120, 12)
                rep_clean = re.sub(r'^["\'\s]+|["\'\s]+$', "", rep_raw.strip())
                rep_enforced, rep_audit = audit_npc_reply(rep_clean, level)
                rep_drift = evaluate_plot_drift(rep_enforced, unit, current_beat)
                if rep_drift["onTopic"] and rep_audit.get("safetyPassed"):
                    result["reply"] = rep_enforced
                    drift_info = rep_drift
                    drift_repaired = True
                    repaired_ok = True
            except Exception:
                repaired_ok = False

            if not repaired_ok:
                # Deterministic Plot Clamp: 0% off-topic drift guaranteed!
                fallback_line = (current_beat or {}).get("redirectReply") or f"Look! Let's talk about {target_words[0] if target_words else 'magic'}!"
                result["reply"] = fallback_line
                drift_info = evaluate_plot_drift(fallback_line, unit, current_beat)
                drift_repaired = True

    if result is None:
        result = _demo_npc_reply(unit, npc, level, child_text, gesture, history)
        engine_used = "demo"
        drift_info = evaluate_plot_drift(result["reply"], unit, current_beat)

    # Detect live 3D weather / time-of-day magic directives from child speech!
    low_child = (child_text or "").lower()
    inferred_effect = ""
    if "rain" in low_child:
        inferred_effect = "rain"
    elif "snow" in low_child:
        inferred_effect = "snow"
    elif "sakura" in low_child or "flower" in low_child:
        inferred_effect = "sakura"
    elif "sunny" in low_child or "sun" in low_child:
        inferred_effect = "sunny"
    elif "sunset" in low_child:
        inferred_effect = "sunset"
    elif "night" in low_child or "star" in low_child:
        inferred_effect = "night"

    enforced_reply, audit = audit_npc_reply(result["reply"], level)
    audit["strictPlotGuard"] = strict_plot
    audit["onTopic"] = drift_info.get("onTopic", True)
    audit["anchorHits"] = drift_info.get("anchorHits", [])
    audit["driftRepaired"] = drift_repaired
    result["reply"] = enforced_reply
    result["audit"] = audit
    result["engine"] = engine_used
    result["ttsRate"] = profile["ttsRate"]
    result["ttsPitch"] = profile["ttsPitch"]
    result["storyProgress"] = story_progress
    if result.get("worldEffect") or inferred_effect:
        result["worldEffect"] = result.get("worldEffect") or inferred_effect
    if pronunciation_tip:
        result["pronunciationTip"] = pronunciation_tip
    if error_note:
        result["note"] = error_note
    return result


async def test_llm_connection(llm_config: Dict[str, Any]) -> Dict[str, Any]:
    is_local = any(h in str(llm_config.get("baseUrl", "")) for h in ("localhost", "127.0.0.1"))
    if not llm_config.get("apiKey") and not is_local:
        return {"ok": False, "message": "未填写 API Key（若连接本机 Ollama 可直接填 http://localhost:11434/v1 并留空 Key）。"}
    try:
        t0 = time.perf_counter()
        raw = await asyncio.to_thread(
            _call_openai_compat_sync,
            llm_config,
            [{"role": "user", "content": "Reply with exactly: OK"}],
            0.0,
            20,
            15,
        )
        ms = round((time.perf_counter() - t0) * 1000)
        return {"ok": True, "latencyMs": ms, "message": f"连接成功 ({ms}ms)！模型返回: {raw.strip()[:60]}"}
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="ignore")[:180]
        return {"ok": False, "message": f"HTTP {exc.code}: {body}"}
    except Exception as exc:
        return {"ok": False, "message": f"连接失败: {exc}"}


def _transcribe_whisper_sync(
    llm_config: Dict[str, Any],
    audio_bytes: bytes,
    filename: str = "speech.webm",
    mime_type: str = "audio/webm",
    language: str = "en",
) -> str:
    """Zero-dependency OpenAI-compatible Whisper STT client (supports OpenAI / Groq / Local Whisper)."""
    base_url = (llm_config.get("baseUrl") or "https://api.openai.com/v1").rstrip("/")
    api_key = (llm_config.get("apiKey") or "").strip()
    stt_model = (llm_config.get("sttModel") or "whisper-1").strip()
    url = f"{base_url}/audio/transcriptions"

    boundary = "----WonderEnglishWhisperBoundary92b7"
    parts = [
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"model\"\r\n\r\n{stt_model}\r\n".encode("utf-8"),
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"language\"\r\n\r\n{language}\r\n".encode("utf-8"),
        (
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{filename}\"\r\n"
            f"Content-Type: {mime_type}\r\n\r\n"
        ).encode("utf-8")
        + audio_bytes
        + b"\r\n",
        f"--{boundary}--\r\n".encode("utf-8"),
    ]
    body = b"".join(parts)
    headers = {"Content-Type": f"multipart/form-data; boundary={boundary}"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"

    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        return str(data.get("text") or "").strip()


async def transcribe_child_audio(
    llm_config: Dict[str, Any],
    audio_bytes: bytes,
    filename: str = "speech.webm",
    mime_type: str = "audio/webm",
) -> Dict[str, Any]:
    is_local = any(h in str(llm_config.get("baseUrl", "")) for h in ("localhost", "127.0.0.1"))
    if not audio_bytes:
        return {"ok": False, "text": "", "error": "Empty audio payload"}
    if not llm_config.get("apiKey") and not is_local:
        return {"ok": False, "text": "", "error": "No API Key configured for Whisper STT"}
    try:
        t0 = time.perf_counter()
        text = await asyncio.to_thread(_transcribe_whisper_sync, llm_config, audio_bytes, filename, mime_type, "en")
        return {"ok": True, "text": text, "latencyMs": round((time.perf_counter() - t0) * 1000), "engine": "whisper"}
    except Exception as exc:
        return {"ok": False, "text": "", "error": str(exc)}


def _deterministic_parent_report(
    unit: Dict[str, Any],
    level: str,
    child_name: str,
    transcript: List[Dict[str, Any]],
    stats: Dict[str, Any],
) -> Dict[str, Any]:
    child_lines = [t.get("text", "").strip() for t in transcript if t.get("role") == "child" and t.get("text", "").strip()]
    used = stats["targetWordsUsed"]
    missed = stats["targetWordsMissed"]

    highlights: List[str] = []
    if used:
        highlights.append(f"在真实场景中自然说出了 {len(used)} 个课本核心词：{', '.join(used)}。")
    longest = max(child_lines, key=lambda s: len(s.split()), default="")
    if longest:
        highlights.append(f"本场最佳表达：“{longest}”，开口非常自信！")
    if len(child_lines) >= 3:
        highlights.append(f"共完成 {len(child_lines)} 轮英语互动，专注度和交流意愿都很高。")
    if not highlights:
        highlights.append("积极参与了 3D 场景体感探索，迈出了开口说英语的好一步！")

    gentle_tips: List[Dict[str, str]] = []
    for line in child_lines:
        low = line.lower()
        m_num = re.search(r"\b(two|three|four|five)\s+(apple|banana|orange|panda|monkey|book|chair)\b", low)
        if m_num:
            num, noun = m_num.group(1), m_num.group(2)
            improved = re.sub(
                rf"\b{num}\s+{noun}\b",
                f"{num.capitalize() if line[:len(num)].istitle() else num} {noun}s",
                line,
                flags=re.I,
            )
            gentle_tips.append(
                {
                    "original": line,
                    "improved": improved,
                    "reason": f"表示 2 个及以上物品时，名词 {noun} 后加 -s 变为复数 {noun}s。",
                }
            )
            break

    if not gentle_tips and child_lines and all(len(s.split()) <= 2 for s in child_lines):
        sample_sent = (unit.get("targetSentences") or ["I like apples."])[0]
        gentle_tips.append(
            {
                "original": child_lines[0],
                "improved": sample_sent,
                "reason": "孩子已经能准确蹦单词，下一次可以鼓励把单词放进短句里说出来。",
            }
        )

    if not gentle_tips:
        gentle_tips.append(
            {
                "original": longest or "Hello!",
                "improved": (unit.get("targetSentences") or ["Hello! Nice to meet you!"])[0],
                "reason": "整体表达流畅自然，可继续巩固课本重点句型的语调和连读。",
            }
        )

    home_activities = []
    if missed:
        home_activities.append(f"睡前或吃饭时用图片/实物复习本次尚未开口的课本词：{', '.join(missed[:4])}。")
    for s in (unit.get("targetSentences") or [])[:2]:
        home_activities.append(f"家长和孩子角色扮演，轮流练习这句课本核心句：“{s}”。")
    if len(home_activities) < 3:
        home_activities.append("下次游玩可尝试提高一档 NPC 互动挑战，鼓励孩子多说一句原因或礼貌用语。")

    summary = (
        f"{child_name} 本次在「{unit.get('title', '英语世界')}」（{get_level_profile(level)['label']}）完成了 "
        f"{stats['turns']} 轮英语开口互动，覆盖课本目标词 {len(used)}/{stats['targetWordsTotal']} 个（{stats['coveragePct']}%）。"
    )

    practice_word = missed[0] if missed else (used[0] if used else "apple")
    bedtime_script = [
        {"role": "家长", "en": f"Hello {child_name}! Did you see {practice_word} today?", "cn": f"用温和语速问问宝贝今天有没有遇到 {practice_word}"},
        {"role": "孩子示范", "en": f"Yes! I like {practice_word}!" if level != "L1" else f"Yes! {practice_word.capitalize()}!", "cn": "鼓励孩子边做动作边大声说出来"},
        {"role": "家长", "en": "Awesome! High five! Good night!", "cn": "击掌夸奖，零压力结束 2 分钟睡前复习"},
    ]

    return {
        "summary": summary,
        "highlights": highlights,
        "gentleTips": gentle_tips,
        "homeActivities": home_activities,
        "bedtimeScript": bedtime_script,
        "wordMastery": {
            "mastered": used,
            "toExplore": missed,
        },
        "encouragement": f"{child_name} 表现超级棒！沉浸式多开口就是最好的语感积累，继续加油！",
    }


async def generate_parent_report(
    unit: Dict[str, Any],
    level: str,
    child_name: str,
    transcript: List[Dict[str, Any]],
    duration_sec: int,
    collected_stars: int,
    llm_config: Dict[str, Any],
) -> Dict[str, Any]:
    target_words = unit.get("targetWords", [])
    child_lines = [t.get("text", "") for t in transcript if t.get("role") == "child" and t.get("text", "").strip()]
    joined_child = " ".join(child_lines)
    used_words = match_target_words(joined_child, target_words)
    missed_words = [w for w in target_words if w not in used_words]
    total_tw = max(len(target_words), 1)
    coverage_pct = round(len(used_words) * 100 / total_tw)

    stats = {
        "turns": len(child_lines),
        "childWordCount": len(joined_child.split()) if joined_child.strip() else 0,
        "targetWordsTotal": len(target_words),
        "targetWordsUsed": used_words,
        "targetWordsMissed": missed_words,
        "coveragePct": coverage_pct,
    }

    report: Optional[Dict[str, Any]] = None
    is_local = any(h in str(llm_config.get("baseUrl", "")) for h in ("localhost", "127.0.0.1"))
    if llm_config.get("enabled") and (llm_config.get("apiKey") or is_local) and transcript:
        conv_text = "\n".join(
            f"{t.get('speaker', t.get('role'))}: {t.get('text', '')}" for t in transcript[-30:]
        )
        prompt = (
            f"You are an encouraging children's English learning coach writing a Chinese parent feedback report.\n"
            f"Child: {child_name}, Level: {get_level_profile(level)['label']}\n"
            f"Unit: {unit.get('title')} | Target Words: {', '.join(target_words)}\n"
            f"Words Used: {', '.join(used_words) or 'None'} | Missed: {', '.join(missed_words) or 'None'}\n"
            f"Transcript:\n{conv_text}\n\n"
            "Return ONLY valid JSON in Chinese with keys:\n"
            '{"summary": "2-sentence overview", "highlights": ["point 1", "point 2"], '
            '"gentleTips": [{"original": "...", "improved": "...", "reason": "..."}], '
            '"homeActivities": ["tip 1", "tip 2", "tip 3"], "encouragement": "warm closing"}'
        )
        try:
            raw = await asyncio.to_thread(
                _call_openai_compat_sync,
                llm_config,
                [{"role": "user", "content": prompt}],
                0.5,
                650,
                25,
            )
            parsed = _extract_json_block(raw)
            if parsed and parsed.get("summary"):
                report = {
                    "summary": str(parsed.get("summary", "")),
                    "highlights": list(parsed.get("highlights") or []),
                    "gentleTips": list(parsed.get("gentleTips") or []),
                    "homeActivities": list(parsed.get("homeActivities") or []),
                    "encouragement": str(parsed.get("encouragement", "继续加油！")),
                }
        except Exception:
            report = None

    if report is None:
        report = _deterministic_parent_report(unit, level, child_name, transcript, stats)

    return {
        "createdAt": time.strftime("%Y-%m-%d %H:%M"),
        "childName": child_name,
        "unitId": unit.get("id", ""),
        "unitTitle": unit.get("title", ""),
        "level": level,
        "durationSec": max(int(duration_sec or 0), 1),
        "collectedStars": int(collected_stars or 0),
        "stats": stats,
        "report": report,
        "transcript": transcript,
    }


async def generate_scene_draft_from_request(
    req_data: Dict[str, Any],
    child: Dict[str, Any],
    llm_config: Dict[str, Any],
) -> Dict[str, Any]:
    """AI-assisted 15-minute monthly 3D scene package generator for 1v1 advisors."""
    theme = req_data.get("favoriteTheme") or "dino"
    words = req_data.get("targetWords") or ["hello", "happy", "friend"]
    sents = req_data.get("targetSentences") or ["Hello! Nice to meet you!"]
    child_name = child.get("childName") or req_data.get("childName") or "宝贝"
    level = child.get("level") or "L1"
    month = req_data.get("month") or time.strftime("%Y-%m")
    interests = req_data.get("childInterests") or ""
    weak_points = req_data.get("weakPoints") or ""

    theme_defaults = {
        "dino": ("Dino Explorer Rex", "恐龙谷小向导", "fox", "#F97316", "#38BDF8", "#65A30D"),
        "space": ("Captain Nova", "银河星际小队长", "robot", "#38BDF8", "#1E1B4B", "#4338CA"),
        "sky": ("Captain Lark", "天空岛滑翔队长", "fox", "#F59E0B", "#38BDF8", "#F6D365"),
        "castle": ("Biff", "牛津树魔法城堡向导", "fox", "#EC4899", "#7C3AED", "#3BA35C"),
        "ocean": ("Captain Coral", "海底珊瑚探险船长", "bear", "#0EA5E9", "#0284C7", "#2DD4BF"),
        "school": ("Mrs. May", "牛津树阳光班主任", "cat", "#2563EB", "#38BDF8", "#4ADE80"),
        "market": ("Chef Coco", "阳光集市店长", "bear", "#FF6B6B", "#64C8FF", "#5FD36B"),
        "zoo": ("Ranger Leo", "动物园探险向导", "fox", "#2EC4B6", "#7DD3FC", "#63D471"),
        "home": ("Robo Pip", "温馨居家小管家", "robot", "#6C63FF", "#FDBA74", "#86EFAC"),
        "park": ("Momo Bunny", "阳光公园小伙伴", "bunny", "#FF9F1C", "#7DD3FC", "#4ADE80"),
    }
    def_npc, def_role, def_species, def_shirt, sky, ground = theme_defaults.get(theme, theme_defaults["park"])
    w0 = words[0] if words else "hello"
    w1 = words[1] if len(words) > 1 else "fun"

    draft = {
        "title": f"{month} 专属: {req_data.get('textbookName', 'Custom World')}",
        "subtitle": f"为 {child_name} 定制 · {interests[:24] or '月度教材3D冒险'}",
        "grade": f"{child.get('textbookSeries', '1v1定制')} ({level})",
        "month": month,
        "ownerChildId": child.get("id", ""),
        "theme": theme,
        "skyColor": sky,
        "groundColor": ground,
        "targetWords": words,
        "targetSentences": sents,
        "missions": [
            f"挥手向专属向导 {def_npc} 打招呼，开启 {month} 月探险",
            f"在对话中自然说出课本核心词：{' / '.join(words[:4])}",
            f"攻克本月重点：{weak_points[:32] or '尝试说出 1 句完整英文短句'}",
        ],
        "npcName": def_npc,
        "npcRole": def_role,
        "npcSpecies": def_species,
        "npcs": [
            {
                "id": f"npc-custom-1",
                "name": def_npc,
                "cnRole": def_role,
                "species": def_species,
                "glbUrl": "",
                "shirtColor": def_shirt,
                "accentColor": "#FDE047",
                "position": [-4.2, 0, -4.5],
                "greeting": {
                    "L1": f"Hi {child_name.split(' ')[0]}! {w0.capitalize()} or {w1}?",
                    "L2": f"Hello {child_name.split(' ')[0]}! Welcome to our {month} world! Look at the {w0}!",
                    "L3": f"Welcome back, {child_name.split(' ')[0]}! I built this special adventure just for you. Ready to explore {w0} and {w1}?",
                },
                "persona": (
                    f"You are {def_npc} ({def_role}), created specially for {child_name} (Level {level}). "
                    f"Child interests: {interests}. Coaching focus: {weak_points}. "
                    f"Weave textbook words ({', '.join(words)}) naturally into fun multi-turn roleplay."
                ),
            },
            {
                "id": "npc-custom-2",
                "name": "Poko Buddy",
                "cnRole": "爱玩英语猜谜的小伙伴",
                "species": "panda" if theme in ("dino", "zoo") else "bunny",
                "glbUrl": "",
                "shirtColor": "#3A86FF",
                "accentColor": "#FFFFFF",
                "position": [4.5, 0, -3.5],
                "greeting": {
                    "L1": f"Hi friend! Say {w0}!",
                    "L2": f"Hello! Want to play a guessing game about {w0}?",
                    "L3": f"Hey adventurer! Let's play a riddle game using {w0} and {w1}. Are you ready?",
                },
                "persona": f"You are Poko Buddy, a playful companion who loves mini-games and practicing {', '.join(words)} with {child_name}.",
            },
        ],
    }

    # Optionally enrich greetings & persona with LLM if configured
    is_local = any(h in str(llm_config.get("baseUrl", "")) for h in ("localhost", "127.0.0.1"))
    if llm_config.get("enabled") and (llm_config.get("apiKey") or is_local):
        prompt = (
            f"Design a custom 3D children's English learning scene package for {child_name} (Age {child.get('age', 6)}, Level {level}).\n"
            f"Textbook: {req_data.get('textbookName')}\nWords: {', '.join(words)}\nSentences: {' | '.join(sents)}\n"
            f"Interests: {interests}\nWeak points: {weak_points}\n"
            'Return ONLY valid JSON: {"npcName": "English Name", "npcRole": "Chinese role", '
            '"greetingL1": "<=2 short sentences", "greetingL2": "<=3 friendly sentences", '
            '"greetingL3": "<=3 vivid sentences", "missions": ["Chinese mission 1", "Chinese mission 2", "Chinese mission 3"]}'
        )
        try:
            raw = await asyncio.to_thread(_call_openai_compat_sync, llm_config, [{"role": "user", "content": prompt}], 0.7, 380, 20)
            parsed = _extract_json_block(raw)
            if parsed and parsed.get("npcName"):
                draft["npcName"] = str(parsed["npcName"])
                draft["npcRole"] = str(parsed.get("npcRole", def_role))
                draft["npcs"][0]["name"] = draft["npcName"]
                draft["npcs"][0]["cnRole"] = draft["npcRole"]
                if parsed.get("greetingL1"):
                    draft["npcs"][0]["greeting"]["L1"] = str(parsed["greetingL1"])
                if parsed.get("greetingL2"):
                    draft["npcs"][0]["greeting"]["L2"] = str(parsed["greetingL2"])
                if parsed.get("greetingL3"):
                    draft["npcs"][0]["greeting"]["L3"] = str(parsed["greetingL3"])
                if isinstance(parsed.get("missions"), list) and parsed["missions"]:
                    draft["missions"] = [str(m) for m in parsed["missions"][:3]]
        except Exception:
            pass

    return draft


async def generate_npc_demo_dialogue(
    unit: Dict[str, Any],
    level: str,
    child_name: str,
    llm_config: Dict[str, Any],
    round_idx: int = 0,
    review_words: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Generate a level-matched 2-NPC model dialogue (with Spaced-Repetition review word prioritization!)."""
    profile = get_level_profile(level)
    npcs = unit.get("npcs") or []
    lead = npcs[0] if len(npcs) >= 1 else {"id": "npc-1", "name": "Chef Coco", "cnRole": "主 NPC"}
    peer = npcs[1] if len(npcs) >= 2 else {"id": "npc-2", "name": "Momo Bunny", "cnRole": "示范小伙伴"}

    base_words = unit.get("targetWords") or ["apple", "banana", "please", "thank you"]
    # Prioritize yesterday's missed review words first for gentle spaced repetition!
    prioritized = [w for w in (review_words or []) if w in base_words]
    words = prioritized + [w for w in base_words if w not in prioritized]
    sents = unit.get("targetSentences") or ["Hello! I like apples."]
    theme = unit.get("theme", "market")
    w0 = words[round_idx % len(words)]
    w1 = words[(round_idx + 1) % len(words)]
    w0_pl = _pluralize(w0)
    sent_pick = sents[round_idx % len(sents)]

    # Build deterministic level-matched 2-NPC theater script first
    if theme == "market":
        if level == "L1":
            lines = [
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Hi! {w0.capitalize()} or {w1}?", "cn": f"嗨！要 {w0} 还是 {w1}？", "pitch": 0.96, "rate": 0.74, "emotion": "wave"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": f"{w0.capitalize()}, please!", "cn": f"请给我 {w0}！", "pitch": 1.24, "rate": 0.74, "emotion": "happy", "isModelLine": True},
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Here you are! Yummy {w0}!", "cn": f"给你！好吃的 {w0}！", "pitch": 0.96, "rate": 0.74, "emotion": "cheer"},
            ]
            shadow_target = f"{w0.capitalize()}, please!"
            shadow_cn = f"学着 {peer['name']} 说：“请给我 {w0}！”"
        elif level == "L2":
            lines = [
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Hello {peer['name']}! What fruit do you want?", "cn": f"你好 {peer['name']}！你想要什么水果？", "pitch": 0.96, "rate": 0.85, "emotion": "wave"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": f"I want two {w0_pl}, please!", "cn": f"我想要两个 {w0}，谢谢！", "pitch": 1.24, "rate": 0.85, "emotion": "happy", "isModelLine": True},
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Here are two sweet {w0_pl}! You are so polite!", "cn": f"给你两个甜甜的 {w0}！你真有礼貌！", "pitch": 0.96, "rate": 0.85, "emotion": "cheer"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": "Thank you! They look yummy!", "cn": "谢谢你！看起来真好吃！", "pitch": 1.24, "rate": 0.85, "emotion": "cheer"},
            ]
            shadow_target = f"I want two {w0_pl}, please!"
            shadow_cn = f"学着 {peer['name']} 礼貌点单：“我想要两个 {w0}，请给我！”"
        else:
            lines = [
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Welcome to our market, {peer['name']}! Which fruit looks freshest today?", "cn": f"欢迎来到集市，{peer['name']}！今天哪种水果看起来最新鲜？", "pitch": 0.96, "rate": 0.95, "emotion": "wave"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": f"I would like two {w0_pl}, please, because they are sweet!", "cn": f"我想要两个 {w0}，因为它们很甜！", "pitch": 1.22, "rate": 0.95, "emotion": "happy", "isModelLine": True},
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Great choice! Here are two fresh {w0_pl} for your picnic.", "cn": f"好眼光！给你两个新鲜的 {w0} 带去野餐。", "pitch": 0.96, "rate": 0.95, "emotion": "cheer"},
            ]
            shadow_target = f"I would like two {w0_pl}, please, because they are sweet!"
            shadow_cn = f"学着 {peer['name']} 说出原因：“我想要两个 {w0}，因为它们很甜！”"
    elif theme in ("zoo", "dino"):
        if level == "L1":
            lines = [
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Look! What do you see?", "cn": "看！你看到了什么？", "pitch": 0.96, "rate": 0.74, "emotion": "wave"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": f"Look, a big {w0}!", "cn": f"看，一只大 {w0}！", "pitch": 1.24, "rate": 0.74, "emotion": "cheer", "isModelLine": True},
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Yes! Cute {w0}!", "cn": f"对呀！可爱的 {w0}！", "pitch": 0.96, "rate": 0.74, "emotion": "happy"},
            ]
            shadow_target = f"Look, a big {w0}!"
            shadow_cn = f"学着 {peer['name']} 指着说：“看，一只大 {w0}！”"
        elif level == "L2":
            lines = [
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Hey {peer['name']}! Which friend do you see over there?", "cn": f"嘿 {peer['name']}！你在那边看到了哪位朋友？", "pitch": 0.96, "rate": 0.85, "emotion": "wave"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": f"Look at the {w0}! It is so {w1}!", "cn": f"快看那个 {w0}！它好 {w1} 呀！", "pitch": 1.24, "rate": 0.85, "emotion": "cheer", "isModelLine": True},
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Wow, you spotted the {w0}! Let's wave hello!", "cn": f"哇，你发现 {w0} 啦！一起挥手打招呼吧！", "pitch": 0.96, "rate": 0.85, "emotion": "happy"},
            ]
            shadow_target = f"Look at the {w0}! It is so {w1}!"
            shadow_cn = f"学着 {peer['name']} 夸夸它：“快看 {w0}！它好 {w1}！”"
        else:
            lines = [
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Welcome explorer {peer['name']}! What amazed you most in the valley?", "cn": f"欢迎探险家 {peer['name']}！山谷里什么最让你惊奇？", "pitch": 0.96, "rate": 0.95, "emotion": "wave"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": f"Look at the {w0}! It is {w1} and it can jump so high!", "cn": f"快看那只 {w0}！它很 {w1}，还能跳得超高！", "pitch": 1.22, "rate": 0.95, "emotion": "cheer", "isModelLine": True},
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": "What a brilliant observation! Ready to meet it up close?", "cn": "观察得太棒了！准备好近距离认识它了吗？", "pitch": 0.96, "rate": 0.95, "emotion": "cheer"},
            ]
            shadow_target = f"Look at the {w0}! It is {w1} and it can jump so high!"
            shadow_cn = f"学着 {peer['name']} 用完整句描述你的发现！"
    else:
        if level == "L1":
            lines = [
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Hi {peer['name']}! Look, a {w0}!", "cn": f"嗨 {peer['name']}！看，一个 {w0}！", "pitch": 0.96, "rate": 0.74, "emotion": "wave"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": f"I like the {w0}!", "cn": f"我喜欢这个 {w0}！", "pitch": 1.24, "rate": 0.74, "emotion": "happy", "isModelLine": True},
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": "Me too! So happy!", "cn": "我也是！好开心！", "pitch": 0.96, "rate": 0.74, "emotion": "cheer"},
            ]
            shadow_target = f"I like the {w0}!"
            shadow_cn = f"学着 {peer['name']} 说：“我喜欢这个 {w0}！”"
        else:
            lines = [
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": f"Hello {peer['name']}! What do you like to do here?", "cn": f"你好 {peer['name']}！你喜欢在这里做什么？", "pitch": 0.96, "rate": profile["ttsRate"], "emotion": "wave"},
                {"npcId": peer["id"], "speaker": peer["name"], "role": "peer", "text": sent_pick, "cn": f"（课本核心示范句：{sent_pick}）", "pitch": 1.22, "rate": profile["ttsRate"], "emotion": "happy", "isModelLine": True},
                {"npcId": lead["id"], "speaker": lead["name"], "role": "host", "text": "That sounds wonderful! Let's invite our new friend too!", "cn": "听起来太棒了！我们也邀请新朋友一起说吧！", "pitch": 0.96, "rate": profile["ttsRate"], "emotion": "cheer"},
            ]
            shadow_target = sent_pick
            shadow_cn = f"学着 {peer['name']} 完整说出这句课本示范句！"

    # Optionally generate fresh LLM demo script when connected to an LLM API
    is_local = any(h in str(llm_config.get("baseUrl", "")) for h in ("localhost", "127.0.0.1"))
    if llm_config.get("enabled") and (llm_config.get("apiKey") or is_local):
        prompt = (
            f"Write a short, adorable 3-line demonstration English dialogue between two 3D NPCs so a child ({child_name}, level {level}) "
            f"can listen first and then imitate the peer NPC's model line.\n"
            f"Host NPC: {lead['name']} | Peer Learner NPC: {peer['name']}\n"
            f"Unit: {unit.get('title')} | Target Words: {', '.join(words)} | Target Sentences: {' | '.join(sents)}\n"
            f"{profile['rulesPrompt']}\n"
            'Return ONLY valid JSON: {"lines": ['
            '{"role": "host", "text": "...", "cn": "Chinese translation"}, '
            '{"role": "peer", "text": "THE MODEL LINE FOR CHILD TO IMITATE", "cn": "Chinese translation", "isModelLine": true}, '
            '{"role": "host", "text": "...", "cn": "Chinese translation"}], '
            '"shadowTarget": "exact peer model line", "shadowCn": "Chinese encouragement tip"}'
        )
        try:
            raw = await asyncio.to_thread(_call_openai_compat_sync, llm_config, [{"role": "user", "content": prompt}], 0.75, 420, 20)
            parsed = _extract_json_block(raw)
            if parsed and isinstance(parsed.get("lines"), list) and len(parsed["lines"]) >= 2:
                llm_lines = []
                for ln in parsed["lines"][:4]:
                    is_peer = ln.get("role") == "peer"
                    sp = peer if is_peer else lead
                    enforced, _ = audit_npc_reply(str(ln.get("text", "")), level)
                    llm_lines.append(
                        {
                            "npcId": sp["id"],
                            "speaker": sp["name"],
                            "role": "peer" if is_peer else "host",
                            "text": enforced,
                            "cn": str(ln.get("cn", "")),
                            "pitch": 1.24 if is_peer else 0.96,
                            "rate": profile["ttsRate"],
                            "emotion": "happy" if is_peer else "wave",
                            "isModelLine": bool(ln.get("isModelLine") or is_peer),
                        }
                    )
                st_raw = str(parsed.get("shadowTarget") or next((l["text"] for l in llm_lines if l["isModelLine"]), llm_lines[1]["text"]))
                shadow_target, _ = audit_npc_reply(st_raw, level)
                shadow_cn = str(parsed.get("shadowCn") or f"学着 {peer['name']} 试着说一遍吧！")
                lines = llm_lines
        except Exception:
            pass

    # Strictly audit every line against the child's level!
    audited_lines = []
    for ln in lines:
        enforced, audit = audit_npc_reply(ln["text"], level)
        ln_copy = dict(ln)
        ln_copy["text"] = enforced
        ln_copy["audit"] = audit
        audited_lines.append(ln_copy)

    shadow_target, _ = audit_npc_reply(shadow_target, level)
    shadow_words = [w for w in re.findall(r"[A-Za-z']+|[0-9]+", shadow_target)]

    return {
        "leadNpcId": lead["id"],
        "peerNpcId": peer["id"],
        "leadName": lead["name"],
        "peerName": peer["name"],
        "level": level,
        "lines": audited_lines,
        "shadowTarget": shadow_target,
        "shadowWords": shadow_words,
        "shadowCn": shadow_cn,
        "slowRate": max(0.62, round(profile["ttsRate"] - 0.12, 2)),
        "normalRate": profile["ttsRate"],
    }


def evaluate_shadowing(spoken_text: str, target_sentence: str) -> Dict[str, Any]:
    """Word-by-word encouraging shadowing evaluation for kids imitating an NPC model line."""
    target_tokens = re.findall(r"[A-Za-z0-9']+", target_sentence or "")
    spoken_tokens = [t.lower() for t in re.findall(r"[A-Za-z0-9']+", spoken_text or "")]
    spoken_set = set(spoken_tokens)

    word_results = []
    hit_count = 0
    for tok in target_tokens:
        low = tok.lower()
        # Accept exact match, singular/plural stem match, or minor ASR homophone prefix
        stem = low[:-1] if low.endswith("s") and len(low) > 3 else low
        matched = (
            low in spoken_set
            or (low + "s") in spoken_set
            or stem in spoken_set
            or any(s.startswith(stem) or stem.startswith(s) for s in spoken_set if len(s) >= 3 and len(stem) >= 3)
        )
        if matched:
            hit_count += 1
        word_results.append({"word": tok, "matched": matched})

    total = max(len(target_tokens), 1)
    score = round(hit_count * 100 / total)
    stars = 3 if score >= 80 else (2 if score >= 50 else 1)

    missed = [w["word"] for w in word_results if not w["matched"]]
    if score >= 85:
        praise = "🌟 太棒啦！跟小伙伴说得一模一样！"
        tip = "发音和句型都很完整，继续和 NPC 自由聊天吧！"
    elif score >= 50:
        praise = "👏 说得很棒！已经掌握大半啦！"
        tip = f"如果再试一次，可以留意轻轻读出：{' / '.join(missed[:3])}"
    else:
        praise = "💛 勇敢开口就是最棒的开始！"
        tip = f"可以点「慢速听一遍」，跟着把关键词读出来：{' / '.join(missed[:3])}"

    return {
        "score": score,
        "stars": stars,
        "wordResults": word_results,
        "missedWords": missed,
        "praise": praise,
        "tip": tip,
        "passed": score >= 50,
    }
