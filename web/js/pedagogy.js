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
  sun: { icon: "☀️", syllables: "sun", cn: "太阳" },
  sunny: { icon: "☀️", syllables: "sun · ny", cn: "晴朗的" },
  cloud: { icon: "☁️", syllables: "cloud", cn: "白云" },
  wind: { icon: "🌬️", syllables: "wind", cn: "微风" },
  windy: { icon: "🌬️", syllables: "win · dy", cn: "有风的" },
  rain: { icon: "🌧️", syllables: "rain", cn: "小雨" },
  sky: { icon: "🌤️", syllables: "sky", cn: "天空" },
  fly: { icon: "🪽", syllables: "fly", cn: "飞翔" },
  star: { icon: "⭐", syllables: "star", cn: "星星" },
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
