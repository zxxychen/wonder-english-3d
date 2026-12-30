/**
 * Early-Childhood EFL Pedagogy Helper (Ages 3–12)
 * - Direct-Method Picture/Emoji Associations (so pre-readers grasp English without Chinese translation!)
 * - Syllable & Phonics Breakdown for slow crystal-clear repetition
 * - Total Physical Response (TPR) "Listen & Find" Audio-Visual Mini-Game generator
 */

export const WORD_CARDS = {
  // Market & Food
  apple: { icon: "🍎", syllables: "ap · ple", cn: "苹果" },
  apples: { icon: "🍎", syllables: "ap · ples", cn: "苹果" },
  banana: { icon: "🍌", syllables: "ba · na · na", cn: "香蕉" },
  bananas: { icon: "🍌", syllables: "ba · na · nas", cn: "香蕉" },
  orange: { icon: "🍊", syllables: "or · ange", cn: "橙子" },
  oranges: { icon: "🍊", syllables: "or · an · ges", cn: "橙子" },
  strawberry: { icon: "🍓", syllables: "straw · ber · ry", cn: "草莓" },
  strawberries: { icon: "🍓", syllables: "straw · ber · ries", cn: "草莓" },
  grape: { icon: "🍇", syllables: "grape", cn: "葡萄" },
  pear: { icon: "🍐", syllables: "pear", cn: "梨" },
  cake: { icon: "🎂", syllables: "cake", cn: "蛋糕" },
  bread: { icon: "🍞", syllables: "bread", cn: "面包" },
  milk: { icon: "🥛", syllables: "milk", cn: "牛奶" },
  yummy: { icon: "😋", syllables: "yum · my", cn: "美味" },

  // Animals & Zoo
  panda: { icon: "🐼", syllables: "pan · da", cn: "大熊猫" },
  elephant: { icon: "🐘", syllables: "el · e · phant", cn: "大象" },
  giraffe: { icon: "🦒", syllables: "gi · raffe", cn: "长颈鹿" },
  monkey: { icon: "🐵", syllables: "mon · key", cn: "猴子" },
  lion: { icon: "🦁", syllables: "li · on", cn: "狮子" },
  tiger: { icon: "🐯", syllables: "ti · ger", cn: "老虎" },
  hippo: { icon: "🦛", syllables: "hip · po", cn: "河马" },
  zebra: { icon: "🦓", syllables: "ze · bra", cn: "斑马" },
  rabbit: { icon: "🐰", syllables: "rab · bit", cn: "兔子" },
  bunny: { icon: "🐰", syllables: "bun · ny", cn: "小兔" },
  bear: { icon: "🐻", syllables: "bear", cn: "小熊" },
  fox: { icon: "🦊", syllables: "fox", cn: "小狐狸" },
  bird: { icon: "🦜", syllables: "bird", cn: "小鸟" },
  fish: { icon: "🐟", syllables: "fish", cn: "小鱼" },
  horse: { icon: "🐴", syllables: "horse", cn: "小马" },
  cat: { icon: "🐱", syllables: "cat", cn: "小猫" },
  dog: { icon: "🐶", syllables: "dog", cn: "小狗" },
  dinosaur: { icon: "🦕", syllables: "di · no · saur", cn: "恐龙" },
  dino: { icon: "🦖", syllables: "di · no", cn: "恐龙" },

  // Home, Nature & Space
  home: { icon: "🏡", syllables: "home", cn: "家" },
  house: { icon: "🏠", syllables: "house", cn: "房子" },
  book: { icon: "📘", syllables: "book", cn: "书本" },
  chair: { icon: "🪑", syllables: "chair", cn: "椅子" },
  table: { icon: "🪵", syllables: "ta · ble", cn: "桌子" },
  bed: { icon: "🛏️", syllables: "bed", cn: "小床" },
  flower: { icon: "🌸", syllables: "flow · er", cn: "花朵" },
  tree: { icon: "🌲", syllables: "tree", cn: "大树" },
  // Weather, Nature & Sky
  sun: { icon: "☀️", syllables: "sun", cn: "太阳" },
  sunny: { icon: "☀️", syllables: "sun · ny", cn: "晴朗的" },
  cloud: { icon: "☁️", syllables: "cloud", cn: "白云" },
  cloudy: { icon: "⛅", syllables: "cloud · y", cn: "多云的" },
  wind: { icon: "🌬️", syllables: "wind", cn: "微风" },
  windy: { icon: "🌬️", syllables: "win · dy", cn: "有风的" },
  rain: { icon: "🌧️", syllables: "rain", cn: "小雨" },
  rainy: { icon: "🌧️", syllables: "rain · y", cn: "下雨的" },
  snow: { icon: "❄️", syllables: "snow", cn: "下雪" },
  snowy: { icon: "❄️", syllables: "snow · y", cn: "下雪的" },
  sky: { icon: "🌤️", syllables: "sky", cn: "天空" },
  fly: { icon: "🪽", syllables: "fly", cn: "飞翔" },
  star: { icon: "⭐", syllables: "star", cn: "星星" },
  // Dino & Volcano
  volcano: { icon: "🌋", syllables: "vol · ca · no", cn: "火山" },
  egg: { icon: "🥚", syllables: "egg", cn: "恐龙蛋" },
  fire: { icon: "🔥", syllables: "fire", cn: "火焰" },
  fast: { icon: "⚡", syllables: "fast", cn: "很快" },
  slow: { icon: "🐢", syllables: "slow", cn: "慢慢的" },
  strong: { icon: "💪", syllables: "strong", cn: "强壮" },
  // Oxford Reading Tree (Magic Key Castle), Ocean Kingdom & Sunshine School
  key: { icon: "🗝️", syllables: "key", cn: "魔法钥匙" },
  magic: { icon: "✨", syllables: "mag · ic", cn: "魔法" },
  castle: { icon: "🏰", syllables: "cas · tle", cn: "城堡" },
  glow: { icon: "🌟", syllables: "glow", cn: "发光" },
  box: { icon: "📦", syllables: "box", cn: "魔法盒" },
  open: { icon: "🔓", syllables: "o · pen", cn: "打开" },
  adventure: { icon: "🧭", syllables: "ad · ven · ture", cn: "大冒险" },
  floppy: { icon: "🐶", syllables: "flop · py", cn: "小狗Floppy" },
  whale: { icon: "🐋", syllables: "whale", cn: "大鲸鱼" },
  crab: { icon: "🦀", syllables: "crab", cn: "小螃蟹" },
  shell: { icon: "🐚", syllables: "shell", cn: "大贝壳" },
  swim: { icon: "🏊", syllables: "swim", cn: "游泳" },
  ocean: { icon: "🌊", syllables: "o · cean", cn: "大海" },
  bubble: { icon: "🫧", syllables: "bub · ble", cn: "泡泡" },
  desk: { icon: "🪑", syllables: "desk", cn: "课桌" },
  write: { icon: "✍️", syllables: "write", cn: "写字" },
  teacher: { icon: "👩‍🏫", syllables: "teach · er", cn: "老师" },
  crown: { icon: "👑", syllables: "crown", cn: "王冠" },
  dragon: { icon: "🐉", syllables: "drag · on", cn: "小飞龙" },
  owl: { icon: "🦉", syllables: "owl", cn: "雪鸮" },
  // ORT Stage 1–6 Additional Sight & Story Words
  mum: { icon: "👩", syllables: "mum", cn: "妈妈" },
  kipper: { icon: "🧒", syllables: "kip · per", cn: "弟弟Kipper" },
  come: { icon: "🏃", syllables: "come", cn: "过来" },
  play: { icon: "⚽", syllables: "play", cn: "玩耍" },
  deep: { icon: "🌊", syllables: "deep", cn: "深深的" },
  pearl: { icon: "🫧", syllables: "pearl", cn: "珍珠" },
  treasure: { icon: "💎", syllables: "trea · sure", cn: "宝藏" },
  giant: { icon: "🦕", syllables: "gi · ant", cn: "巨大的" },
  footprints: { icon: "🐾", syllables: "foot · prints", cn: "大脚印" },
  fossil: { icon: "🦴", syllables: "fos · sil", cn: "化石" },
  hide: { icon: "🙈", syllables: "hide", cn: "躲起来" },
  rescue: { icon: "🦸", syllables: "res · cue", cn: "救援" },
  astronaut: { icon: "👩‍🚀", syllables: "as · tro · naut", cn: "宇航员" },
  launch: { icon: "🚀", syllables: "launch", cn: "发射" },
  gravity: { icon: "🪐", syllables: "grav · i · ty", cn: "重力" },
  explore: { icon: "🧭", syllables: "ex · plore", cn: "探索" },
  mission: { icon: "🎯", syllables: "mis · sion", cn: "使命任务" },
  // Home, Family, School & Body
  lamp: { icon: "💡", syllables: "lamp", cn: "台灯" },
  read: { icon: "📖", syllables: "read", cn: "阅读" },
  sleep: { icon: "😴", syllables: "sleep", cn: "睡觉" },
  family: { icon: "👨‍👩‍👧", syllables: "fam · i · ly", cn: "家庭" },
  mom: { icon: "👩", syllables: "mom", cn: "妈妈" },
  dad: { icon: "👨", syllables: "dad", cn: "爸爸" },
  friend: { icon: "🤝", syllables: "friend", cn: "朋友" },
  school: { icon: "🏫", syllables: "school", cn: "学校" },
  pencil: { icon: "✏️", syllables: "pen · cil", cn: "铅笔" },
  bag: { icon: "🎒", syllables: "bag", cn: "书包" },
  hand: { icon: "✋", syllables: "hand", cn: "小手" },
  eye: { icon: "👀", syllables: "eye", cn: "眼睛" },
  smile: { icon: "😊", syllables: "smile", cn: "微笑" },
  pink: { icon: "🩷", syllables: "pink", cn: "粉色" },
  purple: { icon: "🟣", syllables: "pur · ple", cn: "紫色" },
  white: { icon: "⚪", syllables: "white", cn: "白色" },
  six: { icon: "6️⃣", syllables: "six", cn: "六" },
  seven: { icon: "7️⃣", syllables: "sev · en", cn: "七" },
  eight: { icon: "8️⃣", syllables: "eight", cn: "八" },
  nine: { icon: "9️⃣", syllables: "nine", cn: "九" },
  ten: { icon: "🔟", syllables: "ten", cn: "十" },
  moon: { icon: "🌙", syllables: "moon", cn: "月亮" },
  rocket: { icon: "🚀", syllables: "rock · et", cn: "火箭" },
  planet: { icon: "🪐", syllables: "plan · et", cn: "星球" },
  rainbow: { icon: "🌈", syllables: "rain · bow", cn: "彩虹" },
  water: { icon: "💧", syllables: "wa · ter", cn: "水" },

  // Actions, Colors, Numbers & Manners
  hello: { icon: "👋", syllables: "hel · lo", cn: "你好" },
  hi: { icon: "👋", syllables: "hi", cn: "嗨" },
  please: { icon: "🙏", syllables: "please", cn: "请" },
  "thank you": { icon: "💛", syllables: "thank · you", cn: "谢谢" },
  thanks: { icon: "💛", syllables: "thanks", cn: "谢谢" },
  jump: { icon: "🦘", syllables: "jump", cn: "跳一跳" },
  run: { icon: "🏃", syllables: "run", cn: "跑一跑" },
  look: { icon: "👀", syllables: "look", cn: "看一看" },
  big: { icon: "🐘", syllables: "big", cn: "大大的" },
  small: { icon: "🐣", syllables: "small", cn: "小小的" },
  cute: { icon: "🥰", syllables: "cute", cn: "可爱" },
  happy: { icon: "😄", syllables: "hap · py", cn: "开心" },
  red: { icon: "🔴", syllables: "red", cn: "红色" },
  yellow: { icon: "🟡", syllables: "yel · low", cn: "黄色" },
  blue: { icon: "🔵", syllables: "blue", cn: "蓝色" },
  green: { icon: "🟢", syllables: "green", cn: "绿色" },
  one: { icon: "1️⃣", syllables: "one", cn: "一" },
  two: { icon: "2️⃣", syllables: "two", cn: "二" },
  three: { icon: "3️⃣", syllables: "three", cn: "三" },
  four: { icon: "4️⃣", syllables: "four", cn: "四" },
  five: { icon: "5️⃣", syllables: "five", cn: "五" },
};

export function lookupWordCard(rawWord) {
  const clean = String(rawWord || "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim();
  if (!clean) return { word: "", icon: "✨", syllables: "", cn: "" };
  if (WORD_CARDS[clean]) return { word: clean, ...WORD_CARDS[clean] };
  // Try singular fallback
  if (clean.endsWith("s") && WORD_CARDS[clean.slice(0, -1)]) {
    return { word: clean, ...WORD_CARDS[clean.slice(0, -1)] };
  }
  return { word: clean, icon: "🌟", syllables: clean, cn: "" };
}

/** Find the most recognizable picture icon for a short English phrase/choice button. */
export function pickPhraseIcon(phrase) {
  const low = String(phrase || "").toLowerCase();
  if (low.includes("thank you")) return "💛";
  if (low.includes("game") || low.includes("play")) return "🎮";
  const tokens = low.replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (WORD_CARDS[tok] && !["hello", "hi", "please", "look"].includes(tok)) {
      return WORD_CARDS[tok].icon;
    }
  }
  for (const tok of tokens) {
    if (WORD_CARDS[tok]) return WORD_CARDS[tok].icon;
  }
  return "💬";
}

/** Build a Listen-and-Find (TPR) visual quiz round from the current unit's target words. */
export function buildTprChallenge(unit, level = "L1", roundIdx = 0) {
  const rawWords = (unit?.targetWords || ["apple", "banana", "orange", "strawberry"]).filter(Boolean);
  const unique = [...new Set(rawWords)];
  const target = unique[roundIdx % unique.length] || "apple";
  const distractors = unique.filter((w) => w !== target);
  // Pick 2 distractors so pre-readers choose among 3 big visual picture cards
  const picks = [target, ...distractors.slice(0, 2)];
  // Deterministic shuffle based on roundIdx
  const ordered = picks.slice().sort((a, b) => ((a.charCodeAt(0) + roundIdx * 7) % 11) - ((b.charCodeAt(0) + roundIdx * 7) % 11));

  const targetCard = lookupWordCard(target);
  const prompts = {
    L1: `Listen! Where is "${target}"?`,
    L2: `Can you find the "${target}" and say it aloud?`,
    L3: `Adventure Quiz: Tap the picture for "${target}" and make a sentence!`,
  };
  return {
    target,
    targetCard,
    promptEn: prompts[level] || prompts.L1,
    options: ordered.map((w) => ({ word: w, ...lookupWordCard(w) })),
  };
}

/** Build a playful Spelling Bee / Letter-Tile mini-game round for L2/L3 (or curious L1 kids!). */
export function buildSpellingChallenge(unit, roundIdx = 0) {
  const candidates = [...new Set((unit?.targetWords || ["apple", "sun", "panda"]).filter((w) => /^[a-zA-Z]{3,8}$/.test(w.trim())))];
  const word = (candidates[roundIdx % Math.max(1, candidates.length)] || "apple").toLowerCase();
  const card = lookupWordCard(word);
  const letters = word.split("").map((ch, idx) => ({ id: `${idx}-${ch}`, ch }));
  // Deterministic non-trivial scramble
  const scrambled = letters.slice().sort((a, b) => ((a.ch.charCodeAt(0) * 7 + a.id.charCodeAt(0) * 3 + roundIdx) % 13) - ((b.ch.charCodeAt(0) * 7 + b.id.charCodeAt(0) * 3 + roundIdx) % 13));
  if (scrambled.map((x) => x.ch).join("") === word && scrambled.length > 1) {
    [scrambled[0], scrambled[scrambled.length - 1]] = [scrambled[scrambled.length - 1], scrambled[0]];
  }
  return { word, card, letters: scrambled };
}
