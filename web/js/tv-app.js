/**
 * TV Big-Screen Main Controller
 * - Open-world 64m 3D Nintendo Adventure + Zelda Mini-Map Radar + Procedural Sound FX
 * - "Listen First & Shadow" 2-NPC Peer Demonstration Theater before the child speaks!
 * - Multi-family child profile loader, eye-care timer, phone WebSocket pose/voice pairing
 */

import { WonderWorld3D } from "./tv-world.js";
import { renderQrSvg } from "./qrcode-min.js";
import { sfx } from "./sound-fx.js";
import { buildSpellingChallenge, buildTprChallenge, lookupWordCard, pickPhraseIcon } from "./pedagogy.js";
import { createPoseEngine } from "./pose-engine.js";

const state = {
  info: null,
  config: null,
  children: [],
  currentChild: null,
  units: [],
  currentUnit: null,
  currentNpc: null,
  level: "L1",
  roomCode: String(Math.floor(1000 + Math.random() * 9000)),
  ws: null,
  mobileConnected: false,
  transcript: [],
  masteredWords: new Set(),
  collectedStars: 0,
  zeldaHearts: 3,
  koroksFound: 0,
  chestsOpened: 0,
  shrineUnlocked: false,
  cookPot: { active: false, ingredients: [] },
  shrineTrial: { active: false, stage: 0, queue: [], currentWord: "" },
  missionsDone: [false, false, false],
  sessionStartMs: Date.now(),
  eyeCareRemainSec: 900,
  eyeCareInterval: null,
  busy: false,
  localCamActive: false,
  localStream: null,
  recognition: null,
  listening: false,
  handsFreeVoice: false,
  // Peer Demo & Shadowing state
  demoPlaying: false,
  demoRoundIdx: 0,
  demoRunToken: 0,
  shadowMode: false,
  shadowData: null,
  // Child Pedagogy & Immersion state
  immersionOnlyEn: false,
  ttsSpeedScale: 1.0,
  tprRoundIdx: 0,
  tprActive: false,
  spelling: { active: false, roundIdx: 0, word: "", typed: "", card: null },
  // North Clearing KayKit Trickster Encounter (Story Climax + Free Exploration + Zero-Violence Befriending!)
  tricksterEnabled: true,
  tricksterQuestUnlocked: false,
  tricksterEncounter: {
    active: false,
    mood: 0,
    maxMood: 3,
    queue: [],
    currentWord: "",
    superCharged: false,
    befriended: false,
  },
};

const els = {
  canvasWrap: document.getElementById("tv-canvas-wrap"),
  childSelect: document.getElementById("child-select"),
  hudChildBadge: document.getElementById("hud-child-badge"),
  openDrawerBtn: document.getElementById("open-drawer-btn"),
  closeDrawerBtn: document.getElementById("close-drawer-btn"),
  drawerBackdrop: document.getElementById("menu-drawer-backdrop"),
  toggleTypeBtn: document.getElementById("toggle-type-btn"),
  typeInputWrap: document.getElementById("type-input-wrap"),
  unitSelect: document.getElementById("unit-select"),
  levelBtns: document.querySelectorAll(".level-tab"),
  starCount: document.getElementById("star-count"),
  zeldaHearts: document.getElementById("zelda-hearts"),
  korokCount: document.getElementById("korok-count"),
  chestCount: document.getElementById("chest-count"),
  shrineCount: document.getElementById("shrine-count"),
  staminaWrap: document.getElementById("zelda-stamina-wrap"),
  staminaArc: document.getElementById("zelda-stamina-arc"),
  staminaLabel: document.getElementById("zelda-stamina-label"),
  cookBanner: document.getElementById("cook-banner"),
  cookPotSlots: document.getElementById("cook-pot-slots"),
  cookNowBtn: document.getElementById("cook-now-btn"),
  cookCloseBtn: document.getElementById("cook-close-btn"),
  cookPrompt: document.getElementById("cook-prompt"),
  cookIngredientsRow: document.getElementById("cook-ingredients-row"),
  shrineBanner: document.getElementById("shrine-banner"),
  shrineStagePill: document.getElementById("shrine-stage-pill"),
  shrineHearBtn: document.getElementById("shrine-hear-btn"),
  shrineCloseBtn: document.getElementById("shrine-close-btn"),
  shrinePrompt: document.getElementById("shrine-prompt"),
  shrineOptionsRow: document.getElementById("shrine-options-row"),
  spellingBanner: document.getElementById("spelling-banner"),
  spellingTitle: document.getElementById("spelling-title"),
  spellingProgress: document.getElementById("spelling-progress"),
  spellingTilesRow: document.getElementById("spelling-tiles-row"),
  spellingHearBtn: document.getElementById("spelling-hear-btn"),
  spellingCloseBtn: document.getElementById("spelling-close-btn"),
  weatherCycleBtn: document.getElementById("weather-cycle-btn"),
  spellingBtn: document.getElementById("spelling-btn"),
  fairyHintBtn: document.getElementById("fairy-hint-btn"),
  ttsSpeedBtn: document.getElementById("tts-speed-btn"),
  stickerBar: document.getElementById("sticker-bar"),
  eyeCareTimer: document.getElementById("eyecare-timer"),
  eyeCareModal: document.getElementById("eyecare-modal"),
  eyeCareFinishBtn: document.getElementById("eyecare-finish-btn"),
  eyeCareExtendBtn: document.getElementById("eyecare-extend-btn"),
  demoPlayBtn: document.getElementById("demo-play-btn"),
  wardrobeBtn: document.getElementById("wardrobe-btn"),
  wardrobeModal: document.getElementById("wardrobe-modal"),
  closeWardrobeBtn: document.getElementById("close-wardrobe-btn"),
  wdHeroClass: document.getElementById("wd-hero-class"),
  wdHat: document.getElementById("wd-hat"),
  wdBackProp: document.getElementById("wd-back-prop"),
  wdPetType: document.getElementById("wd-pet-type"),
  wdPetName: document.getElementById("wd-pet-name"),
  wdSaveBtn: document.getElementById("wd-save-btn"),
  compendiumBtn: document.getElementById("compendium-btn"),
  compendiumModal: document.getElementById("compendium-modal"),
  closeCompendiumBtn: document.getElementById("close-compendium-btn"),
  compendiumGrid: document.getElementById("compendium-grid"),
  compendiumSub: document.getElementById("compendium-sub"),
  horseMountBtn: document.getElementById("horse-mount-btn"),
  motionActionPill: document.getElementById("motion-action-pill"),
  webcamOverlay: document.getElementById("webcam-overlay"),
  webcamCalibBtn: document.getElementById("webcam-calib-btn"),
  tprQuizBtn: document.getElementById("tpr-quiz-btn"),
  immersionToggleBtn: document.getElementById("immersion-toggle-btn"),
  timeCycleBtn: document.getElementById("time-cycle-btn"),
  wordFlashcard: document.getElementById("word-flashcard"),
  fcIcon: document.getElementById("fc-icon"),
  fcWord: document.getElementById("fc-word"),
  fcSyllables: document.getElementById("fc-syllables"),
  fcCn: document.getElementById("fc-cn"),
  fcSpeakBtn: document.getElementById("fc-speak-btn"),
  tprQuizRow: document.getElementById("tpr-quiz-row"),
  slowSpeakBtn: document.getElementById("slow-speak-btn"),
  camZoomBtn: document.getElementById("cam-zoom-btn"),
  sfxToggleBtn: document.getElementById("sfx-toggle-btn"),
  zoneBanner: document.getElementById("zone-banner"),
  questAlertPill: document.getElementById("quest-alert-pill"),
  tricksterBanner: document.getElementById("trickster-banner"),
  tricksterTitle: document.getElementById("trickster-title"),
  tricksterMood: document.getElementById("trickster-mood"),
  tricksterPrompt: document.getElementById("trickster-prompt"),
  tricksterCardRow: document.getElementById("trickster-card-row"),
  tricksterHintBtn: document.getElementById("trickster-hint-btn"),
  tricksterLeaveBtn: document.getElementById("trickster-leave-btn"),
  toggleTricksterBtn: document.getElementById("toggle-trickster-btn"),
  minimapCanvas: document.getElementById("minimap-canvas"),
  shadowBanner: document.getElementById("shadow-banner"),
  shadowTitle: document.getElementById("shadow-title"),
  shadowWordsRow: document.getElementById("shadow-words-row"),
  shadowFeedback: document.getElementById("shadow-feedback"),
  shadowSlowBtn: document.getElementById("shadow-slow-btn"),
  shadowReplayBtn: document.getElementById("shadow-replay-btn"),
  shadowSkipBtn: document.getElementById("shadow-skip-btn"),
  phoneDot: document.getElementById("phone-dot"),
  phoneStatusText: document.getElementById("phone-status-text"),
  wordChips: document.getElementById("word-chips"),
  missionList: document.getElementById("mission-list"),
  npcName: document.getElementById("npc-name"),
  npcRole: document.getElementById("npc-role"),
  npcAvatar: document.getElementById("npc-avatar"),
  storyBadge: document.getElementById("story-badge"),
  auditBadge: document.getElementById("audit-badge"),
  npcReplyEn: document.getElementById("npc-reply-en"),
  npcHintCn: document.getElementById("npc-hint-cn"),
  choiceRow: document.getElementById("choice-row"),
  chatInput: document.getElementById("chat-input"),
  sendBtn: document.getElementById("send-btn"),
  micBtn: document.getElementById("mic-btn"),
  handsFreeVoiceBtn: document.getElementById("handsfree-voice-btn"),
  speakAgainBtn: document.getElementById("speak-again-btn"),
  praiseToast: document.getElementById("praise-toast"),
  qrModal: document.getElementById("qr-modal"),
  qrContainer: document.getElementById("qr-container"),
  roomCodeDisplay: document.getElementById("room-code-display"),
  mobileLanLink: document.getElementById("mobile-lan-link"),
  mobileLocalLink: document.getElementById("mobile-local-link"),
  openQrBtn: document.getElementById("open-qr-btn"),
  closeQrBtn: document.getElementById("close-qr-btn"),
  localCamBtn: document.getElementById("local-cam-btn"),
  webcamPip: document.getElementById("webcam-pip"),
  webcamVideo: document.getElementById("webcam-video"),
  webcamStatus: document.getElementById("webcam-status"),
  finishBtn: document.getElementById("finish-btn"),
  reportModal: document.getElementById("report-modal"),
  reportBody: document.getElementById("report-body"),
  closeReportBtn: document.getElementById("close-report-btn"),
};

let world = null;
let lastSpokenText = "";
let lastTtsRate = 0.8;

function showPraise(text) {
  els.praiseToast.textContent = "✨ " + text;
  els.praiseToast.classList.add("show");
  clearTimeout(showPraise._t);
  showPraise._t = setTimeout(() => els.praiseToast.classList.remove("show"), 2800);
}

function showMotionActionBadge(label) {
  if (!label || !els.motionActionPill) return;
  els.motionActionPill.textContent = `🎥 识别到真人动作：${label}`;
  els.motionActionPill.classList.add("show");
  clearTimeout(showMotionActionBadge._t);
  showMotionActionBadge._t = setTimeout(() => els.motionActionPill.classList.remove("show"), 1900);
}

function openHyruleCompendium() {
  if (!els.compendiumModal || !els.compendiumGrid || !state.currentUnit) return;
  const words = [...new Set((state.currentUnit.targetWords || []).filter(Boolean))];
  const unlockedCount = words.filter((w) => state.masteredWords.has(w.toLowerCase())).length;
  if (els.compendiumSub) {
    els.compendiumSub.textContent = `当前世界「${state.currentUnit.title}」已点亮 ${unlockedCount}/${words.length} 张金色词卡 · 点击任意词卡可听慢速拼读！`;
  }
  els.compendiumGrid.innerHTML = "";
  for (const w of words) {
    const card = lookupWordCard(w);
    const unlocked = state.masteredWords.has(w.toLowerCase());
    const btn = document.createElement("button");
    btn.className = "compendium-card" + (unlocked ? " unlocked" : "");
    btn.innerHTML = `
      <span class="compendium-icon">${card.icon}</span>
      <span class="compendium-word">${w}</span>
      <span class="compendium-meta">${card.syllables}${card.cn ? " · " + card.cn : ""}</span>
      <span class="compendium-meta" style="color:${unlocked ? "#d97706" : "#94a3b8"};">${unlocked ? "⭐ 已点亮" : "🔒 点击学读"}</span>
    `;
    btn.onclick = () => showWordFlashcard(w, true);
    els.compendiumGrid.appendChild(btn);
  }
  els.compendiumModal.classList.add("open");
}

/** Pop a big picture-word flashcard (Direct Method for pre-readers ages 3–12) and speak it slowly! */
function showWordFlashcard(rawWord, autoSpeak = true) {
  const card = lookupWordCard(rawWord);
  if (!card.word || !els.wordFlashcard) return;
  els.fcIcon.textContent = card.icon;
  els.fcWord.textContent = card.word;
  els.fcSyllables.textContent = card.syllables;
  els.fcCn.textContent = state.immersionOnlyEn ? "" : card.cn;
  els.fcCn.style.display = state.immersionOnlyEn || !card.cn ? "none" : "block";
  els.fcSpeakBtn.onclick = () => speakEnglish(card.word, 0.64, 1.12);
  els.wordFlashcard.classList.add("show");
  clearTimeout(showWordFlashcard._t);
  showWordFlashcard._t = setTimeout(() => els.wordFlashcard.classList.remove("show"), 3600);
  if (autoSpeak) speakEnglish(card.word, 0.68, 1.14);
}

/** Render NPC English line with tap-to-hear individual words & picture flashcards! */
function setNpcEnglishLine(text) {
  if (!els.npcReplyEn) return;
  els.npcReplyEn.innerHTML = "";
  const tokens = String(text || "").split(/(\s+)/);
  for (const tok of tokens) {
    if (!tok.trim()) {
      els.npcReplyEn.appendChild(document.createTextNode(tok));
      continue;
    }
    const clean = tok.replace(/[^a-zA-Z]/g, "");
    if (clean.length >= 2) {
      const span = document.createElement("span");
      span.className = "tap-word";
      span.textContent = tok;
      span.title = "点击听慢速拼读";
      span.onclick = (e) => {
        e.stopPropagation();
        showWordFlashcard(clean, true);
      };
      els.npcReplyEn.appendChild(span);
    } else {
      els.npcReplyEn.appendChild(document.createTextNode(tok));
    }
  }
}

function setChineseHint(text) {
  if (!els.npcHintCn) return;
  els.npcHintCn.textContent = text || "";
  els.npcHintCn.style.display = state.immersionOnlyEn ? "none" : "block";
}

function startTprListenFindQuiz() {
  if (!state.currentUnit || !els.tprQuizRow) return;
  exitShadowMode();
  state.tprActive = true;
  const quiz = buildTprChallenge(state.currentUnit, state.level, state.tprRoundIdx++);
  setNpcEnglishLine(quiz.promptEn);
  setChineseHint(`🎯 听英语声音，点出对应的图卡并跟着大声读一遍！`);
  speakEnglish(quiz.promptEn, state.level === "L1" ? 0.72 : 0.84, 1.12);

  els.tprQuizRow.innerHTML = "";
  els.tprQuizRow.style.display = "grid";
  for (const opt of quiz.options) {
    const btn = document.createElement("button");
    btn.className = "tpr-card-btn";
    btn.innerHTML = `<span class="tpr-card-icon">${opt.icon}</span><span class="tpr-card-word">${opt.word}</span>`;
    btn.onclick = () => {
      if (opt.word.toLowerCase() === quiz.target.toLowerCase()) {
        btn.classList.add("correct");
        state.collectedStars += 2;
        state.masteredWords.add(opt.word.toLowerCase());
        sfx.playStarFanfare();
        world?.triggerCelebrate();
        showWordFlashcard(opt.word, false);
        showPraise(`答对啦！${opt.icon} ${opt.word} +2⭐`);
        speakEnglish(`Yes! ${opt.word}! Great job!`, 0.78, 1.15);
        renderHud();
        setTimeout(() => {
          if (state.tprActive) {
            state.tprActive = false;
            els.tprQuizRow.style.display = "none";
          }
        }, 1600);
      } else {
        sfx.playDemoChime();
        speakEnglish(`That is ${opt.word}! Let's find ${quiz.target}!`, 0.74, 1.1);
        setChineseHint(`那是 ${opt.icon} ${opt.word}，再听听我们要找的是哪个词哦~`);
      }
    };
    els.tprQuizRow.appendChild(btn);
  }
}

/* ==================== NORTH CLEARING KAYKIT TRICKSTER ENCOUNTER ==================== */
function getThemeTricksterProfile() {
  const th = state.currentUnit?.theme || "market";
  if (th === "zoo") {
    return {
      name: "调皮动物园小精灵",
      enName: "Zoo Trickster",
      intro: "Hehe! I am the Zoo Trickster! Catch the bubble and say the animal word to play with me!",
      l2Tpl: (w) => `Look at the ${w}!`,
      l3Tpl: (w) => `Look at the cute ${w}, let's be friends!`,
      questAlert: "✨ 剧情解锁：北崖瀑布的调皮精灵拿走了动物徽章！点击前往用英语和它交朋友 →",
    };
  }
  if (th === "space") {
    return {
      name: "星际调皮小法师",
      enName: "Star Mage",
      intro: "Beep boop! I am the Star Mage! Say the magic space word to bounce my star bubble!",
      l2Tpl: (w) => `Magic ${w}, shine!`,
      l3Tpl: (w) => `Please share the bright ${w} with our team!`,
      questAlert: "✨ 剧情解锁：北侧陨石坑的星际小法师藏起了能量星！点击前往用英语解锁 →",
    };
  }
  if (th === "sky") {
    return {
      name: "云端调皮小风灵",
      enName: "Cloud Trickster",
      intro: "Woosh! I am Cloud Trickster! Say the sky word to bounce the wind bubble!",
      l2Tpl: (w) => `Look at the ${w} in the sky!`,
      l3Tpl: (w) => `I love gliding near the bright ${w} today!`,
      questAlert: "✨ 剧情解锁：北崖云端的调皮风灵借走了彩虹星！点击前往用英语感化它 →",
    };
  }
  if (th === "castle") {
    return {
      name: "城堡调皮小魔法师",
      enName: "Castle Trickster",
      intro: "Hehe! I borrowed the magic box! Say the magic word to share it with Floppy!",
      l2Tpl: (w) => `Look at the magic ${w}!`,
      l3Tpl: (w) => `Open the magic box and share the ${w} with Floppy!`,
      questAlert: "✨ 牛津树剧情：北崖城堡的小魔法师藏起了魔法盒！点击前往用英语感化它 →",
    };
  }
  if (th === "ocean") {
    return {
      name: "珊瑚礁调皮泡泡怪",
      enName: "Coral Trickster",
      intro: "Blub blub! Catch my shiny sea bubble and say the ocean word!",
      l2Tpl: (w) => `Look at the ${w} in the ocean!`,
      l3Tpl: (w) => `Swim with the friendly ${w} in the blue ocean!`,
      questAlert: "✨ 海底剧情：北侧珊瑚洞的泡泡精灵藏起了大珍珠！点击前往用英语感化它 →",
    };
  }
  if (th === "school") {
    return {
      name: "校园调皮粉笔精灵",
      enName: "Chalk Trickster",
      intro: "Hehe! Say the school word to bounce the golden eraser bubble!",
      l2Tpl: (w) => `I have a ${w} at school!`,
      l3Tpl: (w) => `Let's read and share the ${w} at school together!`,
      questAlert: "✨ 校园剧情：操场北侧的调皮小精灵藏起了故事书！点击前往用英语感化它 →",
    };
  }
  return {
    name: "贪吃小骷髅·水果大盗",
    enName: "Cheeky Skelly",
    intro: "Hehe! I am hungry Skelly! Say the yummy English word to share with me!",
    l2Tpl: (w) => `Here is an ${w}!`,
    l3Tpl: (w) => `Here is a sweet ${w}, please be our friend!`,
    questAlert: "✨ 剧情解锁：北崖瀑布的贪吃小骷髅抱走了水果篮！点击前往用英语感化它 →",
  };
}

function checkUnlockStoryTricksterQuest() {
  if (!state.tricksterEnabled || state.tricksterQuestUnlocked || state.tricksterEncounter.befriended) return;
  if (state.masteredWords.size >= 2 || state.transcript.filter((t) => t.role === "child").length >= 2) {
    state.tricksterQuestUnlocked = true;
    const prof = getThemeTricksterProfile();
    if (els.questAlertPill) {
      els.questAlertPill.textContent = prof.questAlert;
      els.questAlertPill.style.display = "block";
    }
    sfx.playTricksterAlert();
    showPraise("🧭 新剧情解锁：北崖瀑布发现调皮小精灵的踪迹！");
  }
}

function exitTricksterEncounter(returnToVillage = false) {
  state.tricksterEncounter.active = false;
  state.tricksterEncounter.superCharged = false;
  els.tricksterBanner?.classList.remove("active");
  world?.clearTricksterBubble();
  world?.endTricksterFocus();
  if (returnToVillage) {
    world?.teleportToZone("village");
    setChineseHint("回到阳光村落啦！可以继续和小伙伴聊天，或随时再去北崖找新朋友玩~");
  }
}

function renderTricksterBubbleRound() {
  const enc = state.tricksterEncounter;
  if (!enc.active) return;
  const prof = getThemeTricksterProfile();
  const word = enc.queue[enc.mood] || enc.queue[0] || "apple";
  enc.currentWord = word;
  const card = lookupWordCard(word);

  if (els.tricksterMood) {
    els.tricksterMood.textContent = `😊 好感度 ${enc.mood}/${enc.maxMood}`;
  }
  const targetLine =
    state.level === "L1"
      ? `${word}!`
      : state.level === "L2"
        ? prof.l2Tpl(word)
        : prof.l3Tpl(word);

  if (els.tricksterPrompt) {
    els.tricksterPrompt.textContent = `🫧 接住单词泡泡并念出来感化它：${card.icon} "${targetLine}"${enc.superCharged ? " ⚡体感跳跃双倍星光!" : ""}`;
  }
  setNpcEnglishLine(`Hehe! Catch the bubble and say "${word}"!`);
  setChineseHint("🎤 点击麦克风大声说出英语，或点击下方图卡反弹单词泡泡！（跳起可触发体感蓄力⚡）");

  world?.updateTricksterStatus(enc.mood, enc.maxMood, word, card.icon, false);
  world?.tossTricksterBubble(word, card.icon);
  sfx.playBubbleToss();

  const pool = [...new Set((state.currentUnit?.targetWords || ["apple", "banana", "orange"]).filter(Boolean))];
  const distractors = pool.filter((w) => w.toLowerCase() !== word.toLowerCase()).slice(0, 2);
  const cards = [word, ...distractors].sort((a, b) => ((a.charCodeAt(0) + enc.mood * 7) % 11) - ((b.charCodeAt(0) + enc.mood * 7) % 11));

  if (els.tricksterCardRow) {
    els.tricksterCardRow.innerHTML = "";
    for (const w of cards) {
      const c = lookupWordCard(w);
      const btn = document.createElement("button");
      btn.className = "tpr-card-btn";
      btn.innerHTML = `<span class="tpr-card-icon">${c.icon}</span><span class="tpr-card-word">🫧 ${w}</span>`;
      btn.onclick = () => respondToTricksterBubble(w);
      els.tricksterCardRow.appendChild(btn);
    }
  }
  renderChoices([targetLine, `${word}, please!`]);
}

function enterTricksterEncounter() {
  if (!state.tricksterEnabled || !state.currentUnit) return;
  if (state.tricksterEncounter.active) return;

  exitShadowMode();
  closeZeldaPanels();
  if (els.tprQuizRow) els.tprQuizRow.style.display = "none";
  if (els.questAlertPill) els.questAlertPill.style.display = "none";
  state.tprActive = false;

  const prof = getThemeTricksterProfile();
  const words = [...new Set((state.currentUnit.targetWords || ["apple", "banana", "orange"]).filter(Boolean))];
  const queue = words.slice(0, 3);
  while (queue.length < 3) queue.push(words[queue.length % words.length] || "apple");

  state.tricksterEncounter = {
    active: true,
    mood: 0,
    maxMood: 3,
    queue,
    currentWord: queue[0],
    superCharged: false,
    befriended: false,
  };

  els.tricksterBanner?.classList.add("active");
  if (els.tricksterTitle) els.tricksterTitle.textContent = `🎭 ${prof.name} · 北崖营地`;
  world?.startTricksterFocus();
  sfx.playTricksterAlert();
  renderTricksterBubbleRound();
  showPraise(`🎭 遇见了${prof.name}！用英语接住泡泡感化它吧~`);
  speakEnglish(prof.intro, state.level === "L1" ? 0.78 : 0.88, 1.02);
}

function respondToTricksterBubble(spokenText) {
  const enc = state.tricksterEncounter;
  if (!enc.active || !enc.currentWord) return false;

  const low = String(spokenText || "").toLowerCase().trim();
  const target = enc.currentWord.toLowerCase();
  const targetRoot = target.replace(/s$/, "");
  const matched =
    low.includes(target) ||
    low.includes(targetRoot) ||
    low.split(/\s+/).some((tok) => tok.replace(/[^a-z]/g, "").startsWith(targetRoot.slice(0, 4)));

  if (!matched) {
    sfx.playDemoChime();
    showPraise(`差一点点！再听听泡泡上的魔法词「${enc.currentWord}」~`);
    showWordFlashcard(enc.currentWord, true);
    return true;
  }

  state.transcript.push({
    role: "child",
    speaker: state.currentChild?.childName || state.config?.childName || "孩子",
    text: `[北崖泡泡互动] ${spokenText}`,
    time: nowHHMM(),
  });
  state.masteredWords.add(target);
  const bonus = enc.superCharged ? 3 : 2;
  state.collectedStars += bonus;
  enc.superCharged = false;
  enc.mood += 1;
  const isFinal = enc.mood >= enc.maxMood;

  sfx.playBubbleBounce();
  showWordFlashcard(enc.currentWord, false);
  renderHud();

  world?.bounceBubbleToTrickster(isFinal, () => {
    if (isFinal) {
      enc.befriended = true;
      sfx.playFriendVictory();
      state.collectedStars += 5;
      state.missionsDone[1] = true;
      state.missionsDone[2] = true;
      renderHud();
      world?.updateTricksterStatus(enc.maxMood, enc.maxMood, target, "🥰", true);
      if (els.tricksterMood) els.tricksterMood.textContent = "🥰 成为好朋友啦！";
      if (els.tricksterPrompt) els.tricksterPrompt.textContent = "🏆 调皮怪吃饱开心啦！归还了金色宝藏并奖励你 +5⭐！";
      if (els.tricksterCardRow) els.tricksterCardRow.innerHTML = "";
      setNpcEnglishLine("Yay! Thank you, friend! Here is your golden treasure back!");
      setChineseHint("🎉 太棒啦！你用礼貌英语感化了调皮怪，获得 +5 颗友谊星星！");
      showPraise("🥰 成功感化调皮怪成为好朋友 +5⭐！");
      speakEnglish("Yay! Thank you, friend! Here is your golden treasure back!", 0.84, 1.14);
      setTimeout(() => {
        if (state.tricksterEncounter.befriended) {
          exitTricksterEncounter(false);
        }
      }, 3600);
    } else {
      showPraise(`💖 泡泡反弹成功！调皮怪好感度 ${enc.mood}/${enc.maxMood} (+${bonus}⭐)`);
      const nextW = enc.queue[enc.mood] || target;
      speakEnglish(`Yummy ${target}! Haha! Now catch ${nextW}!`, 0.82, 1.08);
      renderTricksterBubbleRound();
    }
  });
  return true;
}

/* ==================== ZELDA HYRULE COOKING POT & ANCIENT SHEIKAH SHRINE ==================== */
function closeZeldaPanels() {
  state.cookPot.active = false;
  state.shrineTrial.active = false;
  state.spelling.active = false;
  els.cookBanner?.classList.remove("active");
  els.shrineBanner?.classList.remove("active");
  els.spellingBanner?.classList.remove("active");
}

function startSpellingMiniGame() {
  if (!state.currentUnit || !els.spellingBanner) return;
  exitShadowMode();
  if (state.tricksterEncounter.active) exitTricksterEncounter(false);
  closeZeldaPanels();
  const ch = buildSpellingChallenge(state.currentUnit, state.spelling.roundIdx++);
  state.spelling = { active: true, roundIdx: state.spelling.roundIdx, word: ch.word, typed: "", card: ch.card };
  els.spellingBanner.classList.add("active");
  if (els.spellingTitle) els.spellingTitle.textContent = `🔤 字母拼词挑战 · ${ch.card.icon} ${ch.card.cn || ""}`;
  renderSpellingTiles(ch.letters);
  speakEnglish(ch.word, 0.72 * state.ttsSpeedScale, 1.12, null, "peer");
}

function renderSpellingTiles(letters) {
  const sp = state.spelling;
  if (els.spellingProgress) {
    const slots = sp.word.split("").map((c, idx) => (idx < sp.typed.length ? sp.typed[idx].toUpperCase() : "_"));
    els.spellingProgress.textContent = slots.join(" ");
  }
  if (!els.spellingTilesRow) return;
  els.spellingTilesRow.innerHTML = "";
  for (const tile of letters) {
    const b = document.createElement("button");
    b.className = "choice-btn";
    b.style.fontSize = "17px";
    b.style.padding = "7px 14px";
    b.textContent = tile.ch.toUpperCase();
    b.onclick = () => {
      const expected = sp.word[sp.typed.length];
      if (tile.ch === expected) {
        sp.typed += tile.ch;
        b.disabled = true;
        b.style.opacity = "0.35";
        sfx.playCoin();
        const slots = sp.word.split("").map((c, idx) => (idx < sp.typed.length ? sp.typed[idx].toUpperCase() : "_"));
        if (els.spellingProgress) els.spellingProgress.textContent = slots.join(" ");
        if (sp.typed === sp.word) {
          state.collectedStars += 4;
          state.masteredWords.add(sp.word);
          sfx.playStarFanfare();
          world?.triggerCelebrate();
          showWordFlashcard(sp.word, true);
          showPraise(`🔤 拼词通关！${sp.card.icon} ${sp.word.toUpperCase()} +4💎`);
          renderHud();
          setTimeout(() => {
            if (state.spelling.active) closeZeldaPanels();
          }, 1800);
        }
      } else {
        sfx.playDemoChime();
        showPraise(`再想想下一个字母是什么哦~`);
      }
    };
    els.spellingTilesRow.appendChild(b);
  }
}

function applyWorldEffect(effect) {
  if (!effect || !world) return;
  if (["rain", "snow", "sakura", "sunny"].includes(effect)) {
    world.setWeather(effect);
    updateWeatherBtnLabel(effect);
  } else if (["day", "sunset", "night"].includes(effect)) {
    world.setTimeOfDay(effect);
  }
}

function updateWeatherBtnLabel(mode) {
  const map = { sunny: "☀️ 天气: 晴朗", rain: "🌧️ 天气: 小雨", sakura: "🌸 天气: 樱花雨", snow: "❄️ 天气: 下雪" };
  if (els.weatherCycleBtn) els.weatherCycleBtn.textContent = map[mode] || "☀️ 天气: 晴朗";
}

function openCookingPotPanel() {
  if (!state.currentUnit) return;
  exitShadowMode();
  if (state.tricksterEncounter.active) exitTricksterEncounter(false);
  closeZeldaPanels();
  state.cookPot = { active: true, ingredients: [] };
  els.cookBanner?.classList.add("active");
  renderCookingPotPanel();
  setNpcEnglishLine("Let's cook! Pick two English words for the pot!");
  setChineseHint("🍲 点击或用麦克风说出 2 个英语食材放进海拉鲁烹饪锅，做出魔法料理加红心 ❤️！");
  speakEnglish("Let's cook! Put two yummy words in the pot!", 0.82, 1.12);
}

function renderCookingPotPanel() {
  const picks = state.cookPot.ingredients;
  const icons = picks.map((w) => `${lookupWordCard(w).icon} ${w}`).join(" + ");
  if (els.cookPotSlots) els.cookPotSlots.textContent = picks.length ? `锅里：${icons} (${picks.length}/2)` : "已放食材：0/2";
  if (els.cookNowBtn) els.cookNowBtn.disabled = picks.length < 2;

  const pool = [...new Set((state.currentUnit?.targetWords || ["apple", "banana", "orange", "strawberry"]).filter(Boolean))].slice(0, 4);
  if (els.cookIngredientsRow) {
    els.cookIngredientsRow.innerHTML = "";
    for (const w of pool) {
      const c = lookupWordCard(w);
      const btn = document.createElement("button");
      btn.className = "tpr-card-btn" + (picks.includes(w) ? " correct" : "");
      btn.innerHTML = `<span class="tpr-card-icon">${c.icon}</span><span class="tpr-card-word">${w}</span>`;
      btn.onclick = () => addCookingIngredient(w);
      els.cookIngredientsRow.appendChild(btn);
    }
  }
  if (picks.length === 2) {
    const phrase =
      state.level === "L1"
        ? `${picks[0]} and ${picks[1]}!`
        : state.level === "L2"
          ? `Put ${picks[0]} and ${picks[1]} in the pot!`
          : `Let's cook sweet ${picks[0]} and ${picks[1]} together!`;
    if (els.cookPrompt) els.cookPrompt.textContent = `🔥 念出料理咒语并点「开始烹饪」：“${phrase}”`;
    renderChoices([phrase, "Yummy!"]);
  }
}

function addCookingIngredient(word) {
  if (!state.cookPot.active) return;
  if (state.cookPot.ingredients.length >= 2) state.cookPot.ingredients.shift();
  state.cookPot.ingredients.push(word);
  sfx.playCoin();
  showWordFlashcard(word, true);
  renderCookingPotPanel();
}

function executeZeldaCook() {
  const picks = state.cookPot.ingredients;
  if (picks.length < 2) return;
  const [w1, w2] = picks;
  const spokenLine = `Put ${w1} and ${w2} in the pot!`;
  state.transcript.push({
    role: "child",
    speaker: state.currentChild?.childName || state.config?.childName || "孩子",
    text: `[海拉鲁烹饪] ${spokenLine}`,
    time: nowHHMM(),
  });
  state.masteredWords.add(w1.toLowerCase());
  state.masteredWords.add(w2.toLowerCase());
  state.collectedStars += 4;
  state.zeldaHearts = Math.min(5, state.zeldaHearts + 1);
  sfx.playZeldaCookingJingle();
  world?.playCookingPotBounce();
  renderHud();
  checkUnlockStoryTricksterQuest();

  const dishName = `Sweet ${w1}-${w2} Pie`;
  setNpcEnglishLine(`Ta-da! You cooked "${dishName}"! Yummy!`);
  setChineseHint(`🥧 料理大成功！「${dishName}」让你增加了一颗红心 ❤️ 并获得 +4 💎！`);
  showPraise(`🍲 料理大成功：${dishName} (+1❤️ +4💎)`);
  speakEnglish(`Ta-da! You cooked ${dishName}! Yummy!`, 0.84, 1.15);
  state.cookPot.ingredients = [];
  renderCookingPotPanel();
}

function openSheikahShrineTrial() {
  if (!state.currentUnit) return;
  exitShadowMode();
  if (state.tricksterEncounter.active) exitTricksterEncounter(false);
  closeZeldaPanels();

  if (state.shrineUnlocked) {
    setNpcEnglishLine("The Golden Shrine is already glowing! You are a Hero of English!");
    setChineseHint("🔮 黄金神庙已为你点亮！快去探索其他宝箱、呀哈哈或北崖瀑布吧~");
    return;
  }

  const pool = [...new Set((state.currentUnit.targetWords || ["apple", "banana", "orange"]).filter(Boolean))];
  const queue = pool.slice(0, 3);
  while (queue.length < 3) queue.push(pool[queue.length % pool.length] || "apple");
  state.shrineTrial = { active: true, stage: 0, queue, currentWord: queue[0] };
  els.shrineBanner?.classList.add("active");
  sfx.playShrineActivate();
  renderShrineStage();
}

function renderShrineStage() {
  const tr = state.shrineTrial;
  if (!tr.active) return;
  const word = tr.queue[tr.stage] || "apple";
  tr.currentWord = word;
  const card = lookupWordCard(word);
  if (els.shrineStagePill) els.shrineStagePill.textContent = `试炼 ${tr.stage + 1}/3`;
  const trialSentence =
    state.level === "L1"
      ? `${word}!`
      : state.level === "L2"
        ? `I see ${word}!`
        : `Unlock the ancient shrine with ${word}, please!`;

  if (els.shrinePrompt) {
    els.shrinePrompt.textContent = `🔮 第 ${tr.stage + 1} 关符文：大声读出或点选「${card.icon} ${word}」点亮神庙！`;
  }
  setNpcEnglishLine(`Shrine Trial ${tr.stage + 1}: Say "${trialSentence}"!`);
  setChineseHint("🎤 点击麦克风大声读出神庙试炼词，或点击下方对应符文卡！");
  speakEnglish(`Shrine trial ${tr.stage + 1}. Say ${word}!`, state.level === "L1" ? 0.74 : 0.86, 1.05);

  const pool = [...new Set((state.currentUnit?.targetWords || ["apple", "banana", "orange"]).filter(Boolean))];
  const dist = pool.filter((w) => w.toLowerCase() !== word.toLowerCase()).slice(0, 2);
  const opts = [word, ...dist].sort((a, b) => ((a.charCodeAt(0) + tr.stage * 5) % 9) - ((b.charCodeAt(0) + tr.stage * 5) % 9));
  if (els.shrineOptionsRow) {
    els.shrineOptionsRow.innerHTML = "";
    for (const w of opts) {
      const c = lookupWordCard(w);
      const btn = document.createElement("button");
      btn.className = "tpr-card-btn";
      btn.innerHTML = `<span class="tpr-card-icon">${c.icon}</span><span class="tpr-card-word">${w}</span>`;
      btn.onclick = () => answerShrineTrial(w);
      els.shrineOptionsRow.appendChild(btn);
    }
  }
  renderChoices([trialSentence, word]);
}

function answerShrineTrial(spoken) {
  const tr = state.shrineTrial;
  if (!tr.active || !tr.currentWord) return false;
  const low = String(spoken || "").toLowerCase();
  const target = tr.currentWord.toLowerCase();
  const root = target.replace(/s$/, "");
  if (!low.includes(target) && !low.includes(root)) {
    sfx.playDemoChime();
    showWordFlashcard(tr.currentWord, true);
    showPraise(`再听一遍神庙符文「${tr.currentWord}」哦~`);
    return true;
  }

  state.transcript.push({
    role: "child",
    speaker: state.currentChild?.childName || state.config?.childName || "孩子",
    text: `[古代神庙试炼] ${spoken}`,
    time: nowHHMM(),
  });
  state.masteredWords.add(target);
  state.collectedStars += 3;
  tr.stage += 1;

  if (tr.stage >= 3) {
    state.shrineUnlocked = true;
    state.shrineTrial.active = false;
    state.collectedStars += 10;
    state.zeldaHearts = Math.min(5, state.zeldaHearts + 1);
    state.missionsDone = [true, true, true];
    sfx.playShrineActivate();
    sfx.playFriendVictory();
    world?.unlockShrine();
    renderHud();
    if (els.shrineStagePill) els.shrineStagePill.textContent = "🏆 黄金神庙已点亮！";
    if (els.shrinePrompt) els.shrinePrompt.textContent = "✨ 你获得了古代英语试炼珠 🔮 (+10💎 +1❤️)！";
    if (els.shrineOptionsRow) els.shrineOptionsRow.innerHTML = "";
    setNpcEnglishLine("Magnificent! The Ancient Shrine glows gold for you!");
    setChineseHint("🏆 恭喜通关古代神庙试炼！光柱已化为黄金，获得试炼珠 🔮 + 10卢比！");
    showPraise("🔮 黄金神庙已点亮！获得试炼珠 +10💎！");
    speakEnglish("Magnificent! The Ancient Shrine glows gold for you!", 0.84, 1.12);
    setTimeout(() => {
      els.shrineBanner?.classList.remove("active");
      world?.endDemoFocus();
    }, 3600);
  } else {
    sfx.playStarFanfare();
    showWordFlashcard(target, false);
    renderHud();
    showPraise(`✨ 符文点亮 (${tr.stage}/3)！+3💎`);
    renderShrineStage();
  }
  return true;
}

let currentAudioEl = null;
const ttsBlobUrlCache = new Map();
let karaokeTimers = [];

function stopKaraokeHighlight() {
  for (const t of karaokeTimers) clearTimeout(t);
  karaokeTimers = [];
  if (!els.npcReplyEn) return;
  els.npcReplyEn.querySelectorAll(".tap-word.speaking").forEach((el) => el.classList.remove("speaking"));
}

function startKaraokeHighlight(text, rate = 0.82) {
  stopKaraokeHighlight();
  if (!els.npcReplyEn) return;
  const spans = [...els.npcReplyEn.querySelectorAll(".tap-word")];
  if (!spans.length) return;
  const msPerWord = Math.max(190, Math.round(330 / Math.max(0.55, rate)));
  spans.forEach((sp, idx) => {
    const t = setTimeout(() => {
      spans.forEach((s) => s.classList.remove("speaking"));
      sp.classList.add("speaking");
    }, idx * msPerWord);
    karaokeTimers.push(t);
  });
}

function resolveNpcVoiceRole(speakingNpcId, explicitRole = "") {
  if (explicitRole) return explicitRole;
  if (speakingNpcId && state.currentUnit?.npcs) {
    const npc = state.currentUnit.npcs.find((n) => n.id === speakingNpcId);
    if (npc?.species) return npc.species;
  }
  if (state.currentNpc?.species) return state.currentNpc.species;
  return "default";
}

function speakBrowserFallback(text, rate, pitch, stopLipSync, resolve) {
  if (!text || !("speechSynthesis" in window)) {
    setTimeout(() => { stopLipSync(); resolve(); }, 1300);
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-US";
  utter.rate = rate;
  utter.pitch = pitch;
  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => /en-US/i.test(v.lang) && /Samantha|Aria|Jenny|Google US English/i.test(v.name)) ||
    voices.find((v) => /en/i.test(v.lang));
  if (preferred) utter.voice = preferred;
  let settled = false;
  const done = () => {
    if (!settled) {
      settled = true;
      stopLipSync();
      resolve();
    }
  };
  utter.onend = () => setTimeout(done, 380);
  utter.onerror = done;
  setTimeout(done, Math.max(2200, text.length * 115));
  window.speechSynthesis.speak(utter);
}

function speakEnglishAsync(text, rate = 0.82, pitch = 1.08, speakingNpcId = null, voiceRole = "") {
  return new Promise(async (resolve) => {
    const effectiveRate = Math.max(0.55, Math.min(1.25, (rate || 0.82) * (state.ttsSpeedScale || 1.0)));
    if (speakingNpcId && world) world.setNpcTalking(speakingNpcId, true);
    const stopLipSync = () => {
      stopKaraokeHighlight();
      if (speakingNpcId && world) world.setNpcTalking(speakingNpcId, false);
    };
    const clean = (text || "").trim();
    if (!clean) {
      stopLipSync();
      resolve();
      return;
    }
    lastSpokenText = clean;
    lastTtsRate = effectiveRate;
    startKaraokeHighlight(clean, effectiveRate);

    if (currentAudioEl) {
      try { currentAudioEl.pause(); } catch {}
      currentAudioEl = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();

    // Primary: Microsoft Edge Neural Studio Cartoon Voice via /api/tts (with local MP3 cache!)
    if (state.info?.neuralTtsEnabled) {
      const role = resolveNpcVoiceRole(speakingNpcId, voiceRole);
      const cacheKey = `${role}|${effectiveRate.toFixed(2)}|${clean}`;
      try {
        let blobUrl = ttsBlobUrlCache.get(cacheKey);
        if (!blobUrl) {
          const resp = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: clean, role, rate: effectiveRate }),
          });
          const ctype = resp.headers.get("content-type") || "";
          if (resp.ok && ctype.includes("audio/")) {
            const blob = await resp.blob();
            blobUrl = URL.createObjectURL(blob);
            ttsBlobUrlCache.set(cacheKey, blobUrl);
          }
        }
        if (blobUrl) {
          const audio = new Audio(blobUrl);
          currentAudioEl = audio;
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              stopLipSync();
              resolve();
            }
          };
          audio.onended = () => setTimeout(finish, 320);
          audio.onerror = () => {
            if (!settled) {
              settled = true;
              speakBrowserFallback(clean, effectiveRate, pitch, stopLipSync, resolve);
            }
          };
          const playPromise = audio.play();
          if (playPromise) {
            playPromise.catch(() => {
              if (!settled) {
                settled = true;
                speakBrowserFallback(clean, effectiveRate, pitch, stopLipSync, resolve);
              }
            });
          }
          setTimeout(finish, Math.max(3000, clean.length * 130));
          return;
        }
      } catch {}
    }

    speakBrowserFallback(clean, effectiveRate, pitch, stopLipSync, resolve);
  });
}

function speakEnglish(text, rate = 0.82, pitch = 1.08, speakingNpcId = null, voiceRole = "") {
  speakEnglishAsync(text, rate, pitch, speakingNpcId, voiceRole);
}

function nowHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function renderHud() {
  const unit = state.currentUnit;
  if (!unit) return;
  els.starCount.textContent = `💎 ${state.collectedStars}`;
  if (els.zeldaHearts) els.zeldaHearts.textContent = "❤️".repeat(Math.min(5, Math.max(1, state.zeldaHearts)));
  if (els.korokCount) els.korokCount.textContent = `🌰 ${state.koroksFound}/3`;
  if (els.chestCount) els.chestCount.textContent = `🎁 ${state.chestsOpened}/3`;
  if (els.shrineCount) els.shrineCount.textContent = `🔮 ${state.shrineUnlocked ? 1 : 0}/1`;
  if (els.stickerBar) {
    const filled = Math.min(3, Math.floor((state.collectedStars + state.masteredWords.size) / 2));
    const badges = ["🏅", "🌟", "👑"];
    els.stickerBar.textContent = [0, 1, 2].map((i) => (i < filled ? badges[i] : "☆")).join("");
  }

  els.wordChips.innerHTML = "";
  for (const w of unit.targetWords || []) {
    const card = lookupWordCard(w);
    const btn = document.createElement("button");
    btn.className = "word-chip" + (state.masteredWords.has(w.toLowerCase()) ? " mastered" : "");
    btn.textContent = `${state.masteredWords.has(w.toLowerCase()) ? "⭐ " : ""}${card.icon} ${w}`;
    btn.title = "点击弹出图卡并慢速朗读";
    btn.onclick = () => showWordFlashcard(w, true);
    els.wordChips.appendChild(btn);
  }

  els.missionList.innerHTML = "";
  (unit.missions || []).forEach((m, i) => {
    const li = document.createElement("li");
    if (state.missionsDone[i]) li.classList.add("done");
    li.innerHTML = `<span>${state.missionsDone[i] ? "✅" : "⭕"}</span><span>${m}</span>`;
    els.missionList.appendChild(li);
  });
}

/* ==================== PEER 2-NPC DEMONSTRATION & SHADOWING THEATER ==================== */
function exitShadowMode() {
  state.demoRunToken += 1;
  state.demoPlaying = false;
  state.shadowMode = false;
  state.shadowData = null;
  els.shadowBanner.classList.remove("active", "demo-playing");
  world?.endDemoFocus();
  syncStateToMobile(els.npcReplyEn.textContent);
}

function renderShadowWordChips(words, results = null) {
  els.shadowWordsRow.innerHTML = "";
  const list = results || words.map((w) => ({ word: w, matched: null }));
  for (const item of list) {
    const card = lookupWordCard(item.word);
    const span = document.createElement("button");
    span.className = "shadow-word" + (item.matched === true ? " hit" : item.matched === false ? " miss" : "");
    const prefix = item.matched === true ? "✓ " : item.matched === false ? "🔊 " : card.icon !== "🌟" ? `${card.icon} ` : "";
    span.textContent = prefix + item.word;
    span.title = "点击单独听这个词的慢速拼读";
    span.onclick = () => showWordFlashcard(item.word, true);
    els.shadowWordsRow.appendChild(span);
  }
}

async function startPeerDemoTheater(advanceRound = false) {
  if (!state.currentUnit) return;
  if (advanceRound) state.demoRoundIdx += 1;
  const myToken = ++state.demoRunToken;
  state.demoPlaying = true;
  state.shadowMode = false;

  sfx.playDemoChime();
  els.shadowBanner.classList.add("active", "demo-playing");
  els.shadowTitle.textContent = "🎬 示范剧场加载中 · 先看两个小伙伴怎么用英语对话...";
  els.shadowWordsRow.innerHTML = "";
  els.shadowFeedback.textContent = "请仔细听两个 NPC 角色的发音与句型，听完后轮到宝贝学着说！";

  try {
    const demo = await fetch("/api/npc/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        childId: state.currentChild?.id || "",
        unitId: state.currentUnit.id,
        level: state.level,
        roundIdx: state.demoRoundIdx,
      }),
    }).then((r) => r.json());

    if (myToken !== state.demoRunToken) return;
    state.shadowData = demo;
    world.startDemoFocus(demo.leadNpcId, demo.peerNpcId);

    const lines = demo.lines || [];
    for (let i = 0; i < lines.length; i++) {
      if (myToken !== state.demoRunToken) return;
      const ln = lines[i];
      const isPeer = ln.role === "peer";
      els.shadowTitle.textContent = `🎬 先听小伙伴怎么说 (${i + 1}/${lines.length}) · ${ln.speaker}${isPeer ? "（模仿示范）" : ""}`;
      setNpcEnglishLine(`${ln.speaker}: "${ln.text}"`);
      setChineseHint(ln.cn || "");

      world.showNpcSpeechBubble(ln.npcId, ln.speaker, ln.text, isPeer);
      world.setNpcEmotion(ln.npcId, ln.emotion || "happy");
      if (isPeer) {
        renderShadowWordChips(demo.shadowWords || []);
      }

      syncStateToMobile(`🎬 ${ln.speaker}: ${ln.text}`, [], demo.shadowTarget);
      if (state.config?.voice?.autoSpeak !== false) {
        await speakEnglishAsync(ln.text, ln.rate || demo.normalRate || 0.82, ln.pitch || 1.05, ln.npcId);
      } else {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }

    if (myToken !== state.demoRunToken) return;

    // Transition smoothly into "Now Your Turn! 轮到你学着说啦！"
    state.demoPlaying = false;
    state.shadowMode = true;
    world.endDemoFocus();
    sfx.playStarFanfare();

    els.shadowBanner.classList.remove("demo-playing");
    els.shadowTitle.textContent = `🎤 轮到你学着 ${demo.peerName} 说啦！（点击麦克风跟读）`;
    renderShadowWordChips(demo.shadowWords || []);
    els.shadowFeedback.textContent = `💡 ${demo.shadowCn}`;
    setNpcEnglishLine(`Try saying: "${demo.shadowTarget}"`);
    setChineseHint("🎤 点击红色麦克风跟着说，或直接点击下方图卡短句！");
    renderChoices([demo.shadowTarget, "Hello!"]);
    syncStateToMobile(`🎤 轮到宝贝学着说：${demo.shadowTarget}`, [demo.shadowTarget], demo.shadowTarget);

    if (state.config?.voice?.autoSpeak !== false) {
      speakEnglish(`Now you try! ${demo.shadowTarget}`, demo.slowRate || 0.72, 1.12);
    }
  } catch (err) {
    exitShadowMode();
  }
}

/* ==================== LIVE ZELDA MINI-MAP RADAR ==================== */
function renderMiniMapLoop() {
  requestAnimationFrame(renderMiniMapLoop);
  if (!world || !els.minimapCanvas) return;
  const ctx = els.minimapCanvas.getContext("2d");
  const w = els.minimapCanvas.width;
  const h = els.minimapCanvas.height;
  const radar = world.getRadarState();
  const toMap = (val) => ((val + radar.bounds) / (radar.bounds * 2)) * (w - 16) + 8;

  ctx.clearRect(0, 0, w, h);
  // Island grass circle
  const isSpace = state.currentUnit?.theme === "space";
  ctx.fillStyle = isSpace ? "#1e1b4b" : "#34d399";
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isSpace ? "#818cf8" : "#059669";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Curved S-River & Bridges on Mini-Map
  if (!isSpace && radar.riverPts?.length) {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    radar.riverPts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(toMap(pt.x), toMap(pt.z));
      else ctx.lineTo(toMap(pt.x), toMap(pt.z));
    });
    ctx.stroke();
    ctx.fillStyle = "#d97706";
    for (const br of radar.bridges || []) {
      ctx.fillRect(toMap(br.x) - 7, toMap(br.z) - 4, 14, 8);
    }
  }

  // Uncollected ? blocks & stars
  ctx.fillStyle = "#facc15";
  for (const b of [...radar.blocks, ...radar.stars]) {
    ctx.beginPath();
    ctx.arc(toMap(b.x), toMap(b.z), 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // NPCs
  for (const n of radar.npcs) {
    ctx.fillStyle = n.active ? "#fde047" : "#3b82f6";
    ctx.beginPath();
    ctx.arc(toMap(n.x), toMap(n.z), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // North Clearing Trickster Beacon on Zelda Mini-Map!
  if (radar.trickster) {
    const tx = toMap(radar.trickster.x);
    const tz = toMap(radar.trickster.z);
    ctx.fillStyle = radar.trickster.befriended ? "#4ade80" : "#c084fc";
    ctx.beginPath();
    ctx.arc(tx, tz, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Ancient Sheikah Shrine Diamond on Zelda Mini-Map!
  if (radar.shrine) {
    const sx = toMap(radar.shrine.x);
    const sz = toMap(radar.shrine.z);
    ctx.fillStyle = radar.shrine.unlocked ? "#facc15" : "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(sx, sz - 6);
    ctx.lineTo(sx + 6, sz);
    ctx.lineTo(sx, sz + 6);
    ctx.lineTo(sx - 6, sz);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Cooking Pot Flame Dot + Unopened Chests + Hidden Korok Leaves
  if (radar.cookingPot) {
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.arc(toMap(radar.cookingPot.x), toMap(radar.cookingPot.z), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fbbf24";
  for (const c of radar.chests || []) {
    ctx.fillRect(toMap(c.x) - 3, toMap(c.z) - 3, 6, 6);
  }
  ctx.fillStyle = "#86efac";
  for (const k of radar.koroks || []) {
    ctx.beginPath();
    ctx.arc(toMap(k.x), toMap(k.z), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player FOV cone & directional arrow + North compass indicator ("N")
  const px = toMap(radar.player.x);
  const pz = toMap(radar.player.z);
  ctx.save();
  ctx.translate(px, pz);
  ctx.rotate(-radar.player.facing + Math.PI);
  // Subtle Zelda Sheikah FOV cone
  ctx.fillStyle = "rgba(254, 240, 138, 0.25)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 22, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#16a34a";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 3);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // North ("N") Compass label
  ctx.fillStyle = "#fde047";
  ctx.font = "900 10px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", w / 2, 13);
}

function selectNpc(npc, autoGreet = false) {
  if (!npc) return;
  const changed = !state.currentNpc || state.currentNpc.id !== npc.id;
  state.currentNpc = npc;
  els.npcName.textContent = npc.name;
  els.npcRole.textContent = npc.cnRole || "英语小伙伴";
  els.npcAvatar.style.background = npc.shirtColor || "#4f6ef7";
  const emojiMap = { bear: "🐻", bunny: "🐰", fox: "🦊", panda: "🐼", robot: "🤖", cat: "🐱" };
  els.npcAvatar.textContent = emojiMap[npc.species] || "🌟";

  if (autoGreet && changed && !state.demoPlaying && !state.shadowMode) {
    const greet = (npc.greeting && npc.greeting[state.level]) || `Hi! I am ${npc.name}!`;
    els.npcReplyEn.textContent = greet;
    els.npcHintCn.textContent = `靠近 ${npc.name} 了！可点「🎬 听小伙伴示范」先学着说，或直接用英语回答~`;
    const words = state.currentUnit?.targetWords || ["hello"];
    renderChoices(["Hello!", `I like ${words[0]}!`, "Let's play a game!"]);
    if (state.config?.voice?.autoSpeak !== false) {
      const rates = { L1: 0.76, L2: 0.88, L3: 1.0 };
      speakEnglish(greet, rates[state.level] || 0.82);
    }
    syncStateToMobile(greet);
  }
}

function renderChoices(choices = []) {
  els.choiceRow.innerHTML = "";
  for (const c of choices) {
    const icon = pickPhraseIcon(c);
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.textContent = `${icon} ${c}`;
    btn.onclick = () => sendChildTurn(c, "");
    els.choiceRow.appendChild(btn);
  }
}

async function sendChildTurn(text = "", gesture = "") {
  if (state.busy || !state.currentUnit || !state.currentNpc) return;
  const cleanText = (text || "").trim();
  if (!cleanText && !gesture) return;

  // Route spoken English directly into active Zelda encounter (Shrine Trial / Cooking Pot / Trickster Bubble)!
  if (state.shrineTrial.active && cleanText) {
    answerShrineTrial(cleanText);
    return;
  }
  if (state.cookPot.active && cleanText) {
    const pool = state.currentUnit.targetWords || [];
    const hit = pool.find((w) => cleanText.toLowerCase().includes(w.toLowerCase().replace(/s$/, "")));
    if (hit) {
      addCookingIngredient(hit);
      if (state.cookPot.ingredients.length >= 2) executeZeldaCook();
      return;
    }
  }
  if (state.tricksterEncounter.active && cleanText) {
    respondToTricksterBubble(cleanText);
    return;
  }

  // If child is currently in "Shadowing / Imitation" phase, grade their imitation word-by-word first!
  if (state.shadowMode && state.shadowData && cleanText) {
    try {
      const ev = await fetch("/api/npc/shadow-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spokenText: cleanText,
          targetSentence: state.shadowData.shadowTarget,
        }),
      }).then((r) => r.json());

      renderShadowWordChips([], ev.wordResults || []);
      els.shadowFeedback.textContent = `${"⭐".repeat(ev.stars || 1)} 模仿得分 ${ev.score}% · ${ev.praise} ${ev.tip}`;
      sfx.playShadowSuccess(ev.stars || 2);
      showPraise(`${ev.praise} (${ev.score}%)`);
      if (ev.passed) {
        state.collectedStars += ev.stars || 1;
        state.missionsDone[0] = true;
        world.triggerCelebrate();
        // Smoothly close shadow banner after showing word-by-word green praise for 3.5s
        setTimeout(() => {
          if (state.shadowMode) {
            state.shadowMode = false;
            els.shadowBanner.classList.remove("active");
          }
        }, 3600);
      }
    } catch {}
  }

  state.busy = true;
  els.sendBtn.disabled = true;

  if (cleanText) {
    state.transcript.push({
      role: "child",
      speaker: state.currentChild?.childName || state.config?.childName || "孩子",
      text: cleanText,
      time: nowHHMM(),
    });
    if (/hello|hi|morning|hey/i.test(cleanText)) state.missionsDone[0] = true;
    if (/please|thank/i.test(cleanText)) state.missionsDone[2] = true;
  }
  if (gesture === "wave") state.missionsDone[0] = true;

  els.npcHintCn.textContent = `${state.currentNpc.name} 正在思考回复...`;

  try {
    const res = await fetch("/api/npc/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        childId: state.currentChild?.id || "",
        unitId: state.currentUnit.id,
        npcId: state.currentNpc.id,
        level: state.level,
        text: cleanText,
        gesture,
        history: state.transcript.slice(-20),
      }),
    });
    const data = await res.json();

    setNpcEnglishLine(data.reply || "Hello!");
    setChineseHint(
      data.pronunciationTip
        ? `${data.pronunciationTip} · ${data.chineseHint || ""}`
        : data.chineseHint || ""
    );
    renderChoices(data.choices || []);
    if (els.tprQuizRow) els.tprQuizRow.style.display = "none";
    state.tprActive = false;
    world.showNpcSpeechBubble(state.currentNpc.id, state.currentNpc.name, data.reply, false);

    if (data.storyProgress && els.storyBadge) {
      const stagePrefix = data.storyProgress.ortStage ? `ORT S${data.storyProgress.ortStage} · ` : "";
      els.storyBadge.textContent = data.storyProgress.completed
        ? `🏆 ${stagePrefix}剧情 3/3`
        : data.storyProgress.beat === 2
          ? `✨ ${stagePrefix}剧情 2/3`
          : `🌱 ${stagePrefix}剧情 1/3`;
      els.storyBadge.title = data.storyProgress.label || "";
      if (data.storyProgress.completed) {
        world.triggerCelebrate();
        sfx.playStarFanfare();
      }
    }

    const audit = data.audit || {};
    const guardTag = audit.strictPlotGuard ? (audit.driftRepaired ? "🔒防发散已纠偏·" : "🔒防发散·") : "";
    const engShort = data.engine === "llm" ? "LLM" : data.engine === "safety-guard" ? "安全" : "内置";
    els.auditBadge.textContent = `${guardTag}${state.level}·${audit.sentenceCount || 1}句/≤${audit.maxWordsAllowed || 6}词·${engShort}`;

    state.transcript.push({
      role: "npc",
      speaker: state.currentNpc.name,
      text: data.reply,
      time: nowHHMM(),
    });

    if (Array.isArray(data.matchedWords) && data.matchedWords.length > 0) {
      for (const w of data.matchedWords) {
        if (!state.masteredWords.has(w.toLowerCase())) {
          state.masteredWords.add(w.toLowerCase());
          state.collectedStars += 1;
        }
      }
      state.missionsDone[1] = true;
      if (state.masteredWords.size >= 2) state.missionsDone[2] = true;
      sfx.playStarFanfare();
      world.triggerCelebrate();
    }

    if (data.praise) showPraise(data.praise);
    if (data.worldEffect) applyWorldEffect(data.worldEffect);
    world.setNpcEmotion(state.currentNpc.id, data.emotion || "happy");
    renderHud();
    // R25: Save live progress snapshot to sessionStorage so accidental refresh never loses stars/words!
    try {
      sessionStorage.setItem(
        `we3d_draft_${state.currentUnit?.id}`,
        JSON.stringify({ stars: state.collectedStars, words: [...state.masteredWords] })
      );
    } catch {}
    checkUnlockStoryTricksterQuest();

    if (state.config?.voice?.autoSpeak !== false) {
      await speakEnglishAsync(data.reply, data.ttsRate || 0.82, data.ttsPitch || 1.08, state.currentNpc.id);
    }
    syncStateToMobile(data.reply, data.choices);
    // Hands-free living-room continuous English voice mode: auto-open mic right after NPC finishes speaking!
    if (state.handsFreeVoice && !state.listening && !state.demoPlaying) {
      setTimeout(() => {
        if (state.handsFreeVoice && !state.listening && !state.busy) toggleTvMic();
      }, 320);
    }
  } catch (err) {
    els.npcHintCn.textContent = "网络开小差了，再试一次吧~";
  } finally {
    state.busy = false;
    els.sendBtn.disabled = false;
  }
}

function syncStateToMobile(npcLine = "", choices = [], shadowTarget = "") {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(
      JSON.stringify({
        type: "tv_state",
        unitTitle: state.currentUnit?.title || "",
        npcName: state.currentNpc?.name || "",
        level: state.level,
        npcLine,
        choices,
        shadowTarget: shadowTarget || (state.shadowMode ? state.shadowData?.shadowTarget || "" : ""),
      })
    );
  }
}

function loadUnit(unitId) {
  const unit = state.units.find((u) => u.id === unitId) || state.units[0];
  if (!unit) return;
  exitShadowMode();
  exitTricksterEncounter(false);
  closeZeldaPanels();
  state.tricksterQuestUnlocked = false;
  state.tricksterEncounter.befriended = false;
  state.zeldaHearts = 3;
  state.koroksFound = 0;
  state.chestsOpened = 0;
  state.shrineUnlocked = false;
  if (els.questAlertPill) els.questAlertPill.style.display = "none";
  state.currentUnit = unit;
  state.masteredWords.clear();
  state.collectedStars = 0;
  try {
    const saved = JSON.parse(sessionStorage.getItem(`we3d_draft_${unit.id}`) || "null");
    if (saved) {
      state.collectedStars = Number(saved.stars) || 0;
      for (const w of saved.words || []) state.masteredWords.add(w);
    }
  } catch {}
  state.missionsDone = [false, false, false];
  state.transcript = [];
  state.demoRoundIdx = 0;
  state.sessionStartMs = Date.now();
  if (els.storyBadge) els.storyBadge.textContent = "🌱 剧情 1/3";

  world.loadUnitWorld(unit);
  selectNpc(unit.npcs?.[0], false);
  renderHud();
  // Automatically start the "Listen First & Shadow" 2-NPC Demo Theater 0.9s after entering a world!
  setTimeout(() => {
    if (state.currentUnit?.id === unit.id && !state.demoPlaying) {
      startPeerDemoTheater(false);
    }
  }, 900);
}

function connectWebSocket() {
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  const url = `${proto}//${location.host}/ws?room=${encodeURIComponent(state.roomCode)}&role=tv`;
  const ws = new WebSocket(url);
  state.ws = ws;

  ws.onmessage = (evt) => {
    let msg;
    try { msg = JSON.parse(evt.data); } catch { return; }
    if (msg.type === "presence") {
      const connected = (msg.counts?.mobile || 0) > 0;
      state.mobileConnected = connected;
      els.phoneDot.classList.toggle("connected", connected);
      els.phoneStatusText.textContent = connected
        ? `手机体感已连 (${state.roomCode})`
        : `扫码连手机 (${state.roomCode})`;
      if (connected) {
        els.qrModal.classList.remove("open");
        showPraise("手机体感摄像头已连接！");
        syncStateToMobile(els.npcReplyEn.textContent);
      }
    } else if (msg.type === "pose") {
      world.applyMotionPose(msg);
    } else if (msg.type === "gesture") {
      if (msg.gesture === "wave" || msg.gesture === "squat") {
        world.triggerWave();
        showMotionActionBadge(msg.gesture === "squat" ? "🎁 下蹲开箱/互动!" : "👋 挥手互动!");
      }
      if (msg.gesture === "jump") {
        world.triggerJump();
        showMotionActionBadge("🦘 跳跃!");
      }
      if (msg.gesture === "glide") {
        world.applyMotionPose({ gesture: "glide", actionLabel: "🪂 展开滑翔伞!" });
      }
      if (msg.gesture === "horse") {
        world.toggleHorseMount();
      }
      if (msg.gesture === "celebrate") {
        world.triggerCelebrate();
        showMotionActionBadge("🙌 双手欢呼!");
      }
      if (msg.gesture === "demo") startPeerDemoTheater(true);
    } else if (msg.type === "speech" && msg.text) {
      els.chatInput.value = msg.text;
      sendChildTurn(msg.text, "");
    }
  };

  ws.onclose = () => setTimeout(connectWebSocket, 2000);
}

function setupQrModal() {
  const lanBase = state.info?.httpsLanUrl || `${location.protocol}//${location.host}`;
  const mobileLanUrl = `${lanBase}/mobile?room=${state.roomCode}`;
  const mobileLocalUrl = `${location.origin}/mobile?room=${state.roomCode}`;

  els.roomCodeDisplay.textContent = state.roomCode;
  els.mobileLanLink.textContent = mobileLanUrl;
  els.mobileLanLink.href = mobileLanUrl;
  els.mobileLocalLink.href = mobileLocalUrl;
  els.qrContainer.innerHTML = renderQrSvg(mobileLanUrl, 210);
}

/* ==================== LOCAL WEBCAM 33-KEYPOINT MEDIAPIPE MOTION CAPTURE ==================== */
let localPoseEngine = null;

async function toggleLocalWebcam() {
  if (state.localCamActive) {
    state.localCamActive = false;
    localPoseEngine?.stop();
    state.localStream?.getTracks().forEach((t) => t.stop());
    els.webcamPip.style.display = "none";
    els.localCamBtn.textContent = "📷 本机体感";
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 }, audio: false });
    state.localStream = stream;
    state.localCamActive = true;
    els.webcamVideo.srcObject = stream;
    await els.webcamVideo.play();
    els.webcamPip.style.display = "block";
    els.localCamBtn.textContent = "⏹ 关闭体感";
    if (!localPoseEngine) {
      localPoseEngine = createPoseEngine({
        videoEl: els.webcamVideo,
        canvasEl: els.webcamOverlay,
        onStatus: (txt) => {
          if (els.webcamStatus) els.webcamStatus.textContent = txt.slice(0, 20);
        },
        onPose: (pose) => {
          world?.applyMotionPose(pose);
          if (pose.actionLabel && els.webcamStatus) els.webcamStatus.textContent = pose.actionLabel;
        },
      });
    }
    localPoseEngine.start();
    showPraise("🦴 本机 33点骨骼体感已开启！试着张臂滑翔或原地跑步吧~");
  } catch (err) {
    alert("无法开启本机摄像头（请确认浏览器权限，或改用手机扫码连接）：" + err.message);
  }
}

/* ==================== VOICE INPUT ON TV/PC ==================== */
function toggleTvMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    alert("当前浏览器不支持 Web Speech 语音识别，建议使用 Chrome/Edge，或直接输入/点击下方短句按钮体验！");
    return;
  }
  if (state.listening && state.recognition) {
    state.recognition.stop();
    return;
  }
  const rec = new SR();
  rec.lang = "en-US";
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  state.recognition = rec;
  state.listening = true;
  els.micBtn.textContent = "🎙️ 正在听英语...";
  els.micBtn.classList.add("btn-success");

  rec.onresult = (e) => {
    let interim = "";
    let finalText = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
      else interim += e.results[i][0].transcript;
    }
    if (interim) {
      els.npcHintCn.textContent = `🎙️ 正在识别英语：“${interim}...”`;
    }
    if (finalText.trim()) {
      els.chatInput.value = finalText.trim();
      sendChildTurn(finalText.trim(), "");
    }
  };
  rec.onerror = () => {
    els.npcHintCn.textContent = "没听清刚才的声音，请再大声说一遍哦~";
  };
  rec.onend = () => {
    state.listening = false;
    els.micBtn.textContent = "🎤 开口说英语";
    els.micBtn.classList.remove("btn-success");
  };
  rec.start();
}

/* ==================== FINISH SESSION & PARENT REPORT ==================== */
async function finishSession() {
  els.finishBtn.disabled = true;
  els.finishBtn.textContent = "正在生成报告...";
  try {
    const durationSec = Math.max(10, Math.round((Date.now() - state.sessionStartMs) / 1000));
    const res = await fetch("/api/sessions/finish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        childId: state.currentChild?.id || "",
        unitId: state.currentUnit.id,
        level: state.level,
        transcript: state.transcript,
        durationSec,
        collectedStars: state.collectedStars,
      }),
    });
    const saved = await res.json();
    const r = saved.report || {};
    const st = saved.stats || {};
    els.reportBody.innerHTML = `
      <div class="stat-row">
        <div class="stat-box"><div class="num">${st.turns || 0}</div><div class="lbl">开口轮次</div></div>
        <div class="stat-box"><div class="num">${st.coveragePct || 0}%</div><div class="lbl">课本词掌握率</div></div>
        <div class="stat-box"><div class="num">⭐ ${saved.collectedStars || 0}</div><div class="lbl">收集星星</div></div>
      </div>
      <p style="margin-bottom:12px;line-height:1.6;"><strong>综合总结：</strong>${r.summary || ""}</p>
      <p style="margin-bottom:8px;"><strong>✅ 已开口课本词：</strong>${(st.targetWordsUsed || []).join(", ") || "暂无（鼓励下次多开口哦）"}</p>
      <p style="margin-bottom:14px;"><strong>🌟 亲子延伸建议：</strong></p>
      <ul style="padding-left:18px;line-height:1.7;margin-bottom:16px;">
        ${(r.homeActivities || []).map((a) => `<li>${a}</li>`).join("")}
      </ul>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <a href="/parent?child=${encodeURIComponent(state.currentChild?.id || "")}" class="btn btn-primary">前往家长中心查看完整报告</a>
        <button class="btn btn-ghost" onclick="document.getElementById('report-modal').classList.remove('open')">继续游玩</button>
      </div>
    `;
    els.reportModal.classList.add("open");
  } catch (err) {
    alert("生成报告失败：" + err.message);
  } finally {
    els.finishBtn.disabled = false;
    els.finishBtn.textContent = "📊 结束报告";
  }
}

function startEyeCareTimer(minutes = 15) {
  clearInterval(state.eyeCareInterval);
  state.eyeCareRemainSec = Math.max(1, Number(minutes) || 15) * 60;
  const renderClock = () => {
    const m = Math.floor(state.eyeCareRemainSec / 60);
    const s = state.eyeCareRemainSec % 60;
    if (els.eyeCareTimer) els.eyeCareTimer.textContent = `👀 ${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };
  renderClock();
  state.eyeCareInterval = setInterval(() => {
    state.eyeCareRemainSec -= 1;
    if (state.eyeCareRemainSec <= 0) {
      clearInterval(state.eyeCareInterval);
      state.eyeCareRemainSec = 0;
      renderClock();
      speakEnglish("Time to rest our eyes! You did a great job today! See you tomorrow!", 0.82);
      els.eyeCareModal?.classList.add("open");
    } else {
      renderClock();
    }
  }, 1000);
}

async function applyChildProfile(childId) {
  const child = state.children.find((c) => c.id === childId) || state.children[0];
  if (!child) return;
  state.currentChild = child;
  state.level = child.level || "L1";
  // Hydrate per-child parent control preferences (R34)
  state.tricksterEnabled = child.tricksterEnabled !== false;
  state.immersionOnlyEn = Boolean(child.defaultImmersionEn);
  state.ttsSpeedScale = Number(child.ttsRate) || 1.0;
  if (els.toggleTricksterBtn) {
    els.toggleTricksterBtn.textContent = state.tricksterEnabled ? "🎭 调皮怪: 开" : "🎭 调皮怪: 关";
  }
  if (els.immersionToggleBtn) {
    els.immersionToggleBtn.textContent = state.immersionOnlyEn ? "🇬🇧 纯英文" : "🌐 双语";
  }
  if (els.ttsSpeedBtn) {
    els.ttsSpeedBtn.textContent =
      state.ttsSpeedScale <= 0.88 ? "🗣️ 语速: 慢速" : state.ttsSpeedScale >= 1.1 ? "🗣️ 语速: 流利" : "🗣️ 语速: 标准";
  }
  if (els.hudChildBadge) {
    const rankTag = child.heroRank ? ` · ${child.heroRank.split(" ")[0]}` : "";
    els.hudChildBadge.textContent = `${child.childName.split(" ")[0]} · ${state.level}${rankTag}`;
  }
  els.levelBtns.forEach((b) => b.classList.toggle("active", b.dataset.level === state.level));

  state.units = await fetch(`/api/textbooks?childId=${encodeURIComponent(child.id)}`).then((r) => r.json());
  els.unitSelect.innerHTML = "";
  for (const u of state.units) {
    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = `${u.ownerChildId === child.id ? "★专属 " : ""}${u.title}`;
    if (u.id === child.activeUnitId) opt.selected = true;
    els.unitSelect.appendChild(opt);
  }
  if (world) {
    world.applyAvatarStyle(child.avatarStyle || {});
    world.setTricksterEnabled(state.tricksterEnabled);
  }
  loadUnit(child.activeUnitId || state.units[0]?.id);
  startEyeCareTimer(child.eyeCareMinutes || 15);
  showPraise(`欢迎 ${child.childName} 进入开放世界！先听小伙伴示范哦~`);
}

/* ==================== BOOTSTRAP ==================== */
const TIME_MODES = [
  { key: "day", label: "☀️ 白天" },
  { key: "sunset", label: "🌇 黄昏" },
  { key: "night", label: "🌙 星空" },
];
let currentTimeIdx = 0;

function cycleTimeMode() {
  currentTimeIdx = (currentTimeIdx + 1) % TIME_MODES.length;
  const m = TIME_MODES[currentTimeIdx];
  if (els.timeCycleBtn) els.timeCycleBtn.textContent = m.label;
  if (world) world.setTimeOfDay(m.key);
  showPraise(`已切换至 ${m.label} 氛围！`);
}

if (els.timeCycleBtn) {
  els.timeCycleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    cycleTimeMode();
  });
}

async function init() {
  const [info, config, children] = await Promise.all([
    fetch("/api/info").then((r) => r.json()),
    fetch("/api/config").then((r) => r.json()),
    fetch("/api/children").then((r) => r.json()),
  ]);

  state.info = info;
  state.config = config;
  state.children = children;

  const urlChild = new URLSearchParams(location.search).get("child");
  const initialChildId = urlChild || config.activeChildId || children[0]?.id;

  els.childSelect.innerHTML = "";
  for (const c of children) {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = `${c.childName} (${c.level})`;
    if (c.id === initialChildId) opt.selected = true;
    els.childSelect.appendChild(opt);
  }

  els.levelBtns.forEach((btn) => {
    btn.onclick = async () => {
      state.level = btn.dataset.level;
      if (els.hudChildBadge && state.currentChild) {
        els.hudChildBadge.textContent = `${state.currentChild.childName.split(" ")[0]} · ${state.level}`;
      }
      els.levelBtns.forEach((b) => b.classList.toggle("active", b.dataset.level === state.level));
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level: state.level }),
      });
      showPraise(`已切换至 ${state.level} 英语难度！`);
      startPeerDemoTheater(false);
    };
  });

  world = new WonderWorld3D(els.canvasWrap, {
    onNearNpcChange: (npc) => {
      if (npc) selectNpc(npc, true);
    },
    onClickNpc: (npc) => {
      if (!npc) return;
      exitShadowMode();
      selectNpc(npc, true);
      showPraise(`已选择 ${npc.name}！快来打招呼吧~`);
    },
    onClickPet: (pet) => {
      sfx.playStarFanfare();
      const pName = pet?.petName || "Floppy";
      const line =
        pet?.petType === "floppy"
          ? `Woof woof! Hi! I am ${pName}! Let's go on a magic adventure!`
          : pet?.petType === "cat"
            ? `Meow! I am ${pName}! Let's speak English together!`
            : `Yay! I am ${pName}! You are an awesome English hero!`;
      showPraise(`🐾 ${pName} 开心地转圈欢呼！`);
      speakEnglish(line, 0.88, 1.18, null, "bunny");
    },
    onCycleTimeKey: () => cycleTimeMode(),
    onZoneChange: (zoneLabel) => {
      if (!els.zoneBanner) return;
      els.zoneBanner.textContent = zoneLabel;
      els.zoneBanner.style.opacity = "1";
      clearTimeout(els.zoneBanner._t);
      els.zoneBanner._t = setTimeout(() => { els.zoneBanner.style.opacity = "0"; }, 2600);
    },
    onJump: () => {
      sfx.playJump();
      if (state.tricksterEncounter.active && !state.tricksterEncounter.superCharged) {
        state.tricksterEncounter.superCharged = true;
        showPraise("⚡ 体感飞跃蓄力！说出泡泡单词反弹双倍星光！");
        renderTricksterBubbleRound();
      }
    },
    onApproachTrickster: () => {
      if (state.tricksterEnabled && !state.tricksterEncounter.active && !state.tricksterEncounter.befriended) {
        enterTricksterEncounter();
      }
    },
    onClickTrickster: () => {
      if (state.tricksterEnabled && !state.tricksterEncounter.befriended) {
        if (!state.tricksterEncounter.active) enterTricksterEncounter();
        else if (state.tricksterEncounter.currentWord) showWordFlashcard(state.tricksterEncounter.currentWord, true);
      }
    },
    onParagliderOpen: () => {
      sfx.playParagliderOpen();
      showPraise("🪂 展开海拉鲁滑翔伞！滑翔探索村落吧~");
    },
    onUpdraftBoost: () => {
      sfx.playParagliderOpen();
      showPraise("🌬️ 乘着海拉鲁上升气流飞起来啦！去穿越空中单词环吧~");
    },
    onPassSkyRing: (word) => {
      state.collectedStars += 3;
      state.masteredWords.add(word.toLowerCase());
      sfx.playStarFanfare();
      showWordFlashcard(word, true);
      showPraise(`🪽 滑翔穿过天空单词环：${word} (+3💎)`);
      renderHud();
    },
    onStaminaChange: (stamina, mode) => {
      if (!els.staminaWrap || !els.staminaArc) return;
      const show = stamina < 0.99 || !!mode;
      els.staminaWrap.style.display = show ? "flex" : "none";
      const dash = 138.2;
      els.staminaArc.setAttribute("stroke-dashoffset", String((dash * (1 - stamina)).toFixed(1)));
      els.staminaArc.setAttribute("stroke", stamina < 0.28 ? "#f97316" : "#4ade80");
      if (els.staminaLabel) els.staminaLabel.textContent = mode === "glide" ? "🪂 滑翔伞" : "⚡ 冲刺";
    },
    onOpenChest: (chest) => {
      state.chestsOpened += 1;
      state.collectedStars += 5;
      state.masteredWords.add(chest.word.toLowerCase());
      sfx.playZeldaChestFanfare();
      showWordFlashcard(chest.word, true);
      setNpcEnglishLine(`Treasure Chest! You found "${chest.word}"! (+5 Gems)`);
      setChineseHint(`🎁 哇！打开海拉鲁宝箱获得课本宝物「${chest.word}」并奖励 +5 💎！`);
      showPraise(`🎁 发现宝箱宝物：${chest.word} (+5💎)`);
      renderHud();
      checkUnlockStoryTricksterQuest();
    },
    onFindKorok: (kr) => {
      state.koroksFound += 1;
      state.collectedStars += 3;
      state.masteredWords.add(kr.word.toLowerCase());
      sfx.playKorokJingle();
      showWordFlashcard(kr.word, false);
      setNpcEnglishLine(`Ya-ha-ha! You found me! Say "${kr.word}"!`);
      setChineseHint(`🌰 呀哈哈！在${kr.hint}找到隐藏单词精灵，获得种子 🌰 (${state.koroksFound}/3)！`);
      showPraise(`🌰 呀哈哈！找到隐藏单词精灵：${kr.word} (+3💎)`);
      speakEnglish(`Ya ha ha! You found me! ${kr.word}!`, 0.84, 1.22);
      renderHud();
      checkUnlockStoryTricksterQuest();
    },
    onInteractCookingPot: () => openCookingPotPanel(),
    onApproachShrine: () => openSheikahShrineTrial(),
    onMotionAction: (label) => showMotionActionBadge(label),
    onWeatherChange: (mode) => {
      updateWeatherBtnLabel(mode);
      showPraise(`🌦️ 3D 天气切换：${mode}`);
    },
    onFairyHint: (hint) => {
      sfx.playDemoChime();
      setNpcEnglishLine(hint.en);
      setChineseHint(`🧚 小妖精指路：${hint.label}`);
      showPraise(`🧚 ${hint.label}`);
      speakEnglish(hint.en, 0.84 * state.ttsSpeedScale, 1.2, null, "korok");
    },
    onHorseMountChange: (mounted) => {
      sfx.playHorseMount();
      if (els.horseMountBtn) els.horseMountBtn.textContent = mounted ? "🐴下马" : "🐴骑马";
      showPraise(mounted ? "🐴 骑上海拉鲁小马伊波娜！驰骋草原吧~" : "已下马继续徒步探索~");
      if (mounted) speakEnglish("Giddy up! Let's ride our horse!", 0.86, 1.12);
    },
    onStep: () => (world?.ridingHorse ? sfx.playHorseGallop() : sfx.playStep()),
    onCollectCoin: (val = 1) => {
      state.collectedStars += val;
      sfx.playCoin();
      if (val >= 5) showPraise(`💎 捡到稀有卢比 +${val}！`);
      renderHud();
    },
    onCollectBlock: (word) => {
      state.collectedStars += 1;
      state.masteredWords.add(word.toLowerCase());
      sfx.playBlockBump();
      showPraise(`顶出问号砖块课本词：${word}！`);
      showWordFlashcard(word, true);
      renderHud();
    },
    onCollectWordStar: (word) => {
      state.collectedStars += 1;
      state.masteredWords.add(word.toLowerCase());
      sfx.playStarFanfare();
      showPraise(`收集到力量星星：${word}！`);
      showWordFlashcard(word, true);
      renderHud();
    },
    onWave: (nearNpcId) => {
      if (nearNpcId) {
        const npc = state.currentUnit?.npcs?.find((n) => n.id === nearNpcId);
        if (npc) selectNpc(npc, false);
      }
      sendChildTurn("", "wave");
    },
  });

  await applyChildProfile(initialChildId);
  setupQrModal();
  connectWebSocket();
  renderMiniMapLoop();

  els.childSelect.onchange = async () => {
    await applyChildProfile(els.childSelect.value);
    await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeChildId: els.childSelect.value }),
    });
  };
  els.unitSelect.onchange = async () => {
    loadUnit(els.unitSelect.value);
    await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeUnitId: els.unitSelect.value }),
    });
  };
  els.openDrawerBtn.onclick = () => els.drawerBackdrop.classList.add("open");
  els.closeDrawerBtn.onclick = () => els.drawerBackdrop.classList.remove("open");
  els.drawerBackdrop.onclick = (e) => {
    if (e.target === els.drawerBackdrop) els.drawerBackdrop.classList.remove("open");
  };
  els.toggleTypeBtn.onclick = () => {
    const showing = els.typeInputWrap.style.display !== "none";
    els.typeInputWrap.style.display = showing ? "none" : "flex";
    if (!showing) els.chatInput.focus();
  };

  els.demoPlayBtn.onclick = () => startPeerDemoTheater(true);
  if (els.wardrobeBtn && els.wardrobeModal) {
    let draftStyle = { heroClass: "ranger", tunicColor: "#10b981", hat: "none", backProp: "none", petType: "floppy", petName: "Floppy" };
    const syncSwatches = () => {
      document.querySelectorAll(".wd-swatch").forEach((sw) => {
        const active = (sw.dataset.color || "").toLowerCase() === (draftStyle.tunicColor || "").toLowerCase();
        sw.style.boxShadow = active ? "0 0 0 3px #1d4ed8" : "0 0 0 2px #cbd5e1";
        sw.style.transform = active ? "scale(1.16)" : "scale(1)";
      });
    };
    const previewWardrobe = () => {
      draftStyle = {
        ...draftStyle,
        heroClass: els.wdHeroClass?.value || "ranger",
        hat: els.wdHat?.value || "none",
        backProp: els.wdBackProp?.value || "none",
        petType: els.wdPetType?.value || "floppy",
        petName: (els.wdPetName?.value || "").trim() || "Floppy",
      };
      world?.applyAvatarStyle(draftStyle);
      world?.triggerPetCheer();
    };
    els.wardrobeBtn.onclick = () => {
      draftStyle = {
        heroClass: "ranger",
        tunicColor: "#10b981",
        hat: "none",
        backProp: "none",
        petType: "floppy",
        petName: "Floppy",
        ...(state.currentChild?.avatarStyle || {}),
      };
      if (els.wdHeroClass) els.wdHeroClass.value = draftStyle.heroClass;
      if (els.wdHat) els.wdHat.value = draftStyle.hat;
      if (els.wdBackProp) els.wdBackProp.value = draftStyle.backProp;
      if (els.wdPetType) els.wdPetType.value = draftStyle.petType;
      if (els.wdPetName) els.wdPetName.value = draftStyle.petName;
      syncSwatches();
      els.wardrobeModal.classList.add("open");
    };
    els.closeWardrobeBtn.onclick = () => els.wardrobeModal.classList.remove("open");
    [els.wdHeroClass, els.wdHat, els.wdBackProp, els.wdPetType].forEach((sel) => sel?.addEventListener("change", previewWardrobe));
    els.wdPetName?.addEventListener("change", previewWardrobe);
    document.querySelectorAll(".wd-swatch").forEach((sw) => {
      sw.onclick = () => {
        draftStyle.tunicColor = sw.dataset.color;
        syncSwatches();
        previewWardrobe();
      };
    });
    els.wdSaveBtn.onclick = async () => {
      previewWardrobe();
      if (state.currentChild) {
        state.currentChild.avatarStyle = { ...draftStyle };
        await fetch("/api/children", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: state.currentChild.id, avatarStyle: draftStyle }),
        });
      }
      sfx.playStarFanfare();
      showPraise(`👗 专属新造型 & 宠物「${draftStyle.petName}」已保存！`);
      els.wardrobeModal.classList.remove("open");
    };
  }
  if (els.compendiumBtn) els.compendiumBtn.onclick = () => openHyruleCompendium();
  if (els.closeCompendiumBtn) els.closeCompendiumBtn.onclick = () => els.compendiumModal.classList.remove("open");
  if (els.horseMountBtn) els.horseMountBtn.onclick = () => world?.toggleHorseMount();
  if (els.webcamCalibBtn) els.webcamCalibBtn.onclick = () => localPoseEngine?.calibrate();
  if (els.weatherCycleBtn) els.weatherCycleBtn.onclick = () => world?.cycleWeather();
  if (els.spellingBtn) {
    els.spellingBtn.onclick = () => {
      els.drawerBackdrop?.classList.remove("open");
      startSpellingMiniGame();
    };
  }
  if (els.spellingHearBtn) {
    els.spellingHearBtn.onclick = () => {
      if (state.spelling.word) speakEnglish(state.spelling.word, 0.68 * state.ttsSpeedScale, 1.12, null, "peer");
    };
  }
  if (els.spellingCloseBtn) els.spellingCloseBtn.onclick = () => closeZeldaPanels();
  if (els.fairyHintBtn) {
    els.fairyHintBtn.onclick = () => {
      els.drawerBackdrop?.classList.remove("open");
      world?.triggerFairyHint();
    };
  }
  if (els.ttsSpeedBtn) {
    const speeds = [
      { scale: 0.82, label: "🗣️ 语速: 慢速" },
      { scale: 1.0, label: "🗣️ 语速: 标准" },
      { scale: 1.15, label: "🗣️ 语速: 流利" },
    ];
    let sIdx = 1;
    els.ttsSpeedBtn.onclick = () => {
      sIdx = (sIdx + 1) % speeds.length;
      state.ttsSpeedScale = speeds[sIdx].scale;
      els.ttsSpeedBtn.textContent = speeds[sIdx].label;
      showPraise(`已切换至 ${speeds[sIdx].label}`);
    };
  }
  if (els.tprQuizBtn) els.tprQuizBtn.onclick = () => startTprListenFindQuiz();
  if (els.immersionToggleBtn) {
    els.immersionToggleBtn.onclick = () => {
      state.immersionOnlyEn = !state.immersionOnlyEn;
      els.immersionToggleBtn.textContent = state.immersionOnlyEn ? "🇬🇧 纯英文" : "🌐 双语";
      if (els.npcHintCn) els.npcHintCn.style.display = state.immersionOnlyEn ? "none" : "block";
      showPraise(state.immersionOnlyEn ? "已开启纯英文沉浸模式！" : "已切换回双语引导模式！");
    };
  }
  if (els.slowSpeakBtn) {
    els.slowSpeakBtn.onclick = () => speakEnglish(lastSpokenText || els.npcReplyEn.textContent, 0.64, 1.08);
  }
  els.shadowReplayBtn.onclick = () => startPeerDemoTheater(false);
  els.shadowSlowBtn.onclick = () => {
    if (state.shadowData?.shadowTarget) {
      speakEnglish(state.shadowData.shadowTarget, state.shadowData.slowRate || 0.68, 1.1);
    }
  };
  els.shadowSkipBtn.onclick = () => exitShadowMode();
  document.querySelectorAll(".zone-tp-btn").forEach((b) => {
    b.onclick = () => {
      sfx.playDemoChime();
      const z = b.dataset.zone;
      if (z === "waterfall" && state.tricksterEnabled && !state.tricksterEncounter.befriended) {
        enterTricksterEncounter();
      } else if (z === "cook") {
        if (state.tricksterEncounter.active) exitTricksterEncounter(false);
        world.teleportToZone("cook");
        openCookingPotPanel();
      } else if (z === "shrine") {
        if (state.tricksterEncounter.active) exitTricksterEncounter(false);
        world.startShrineFocus();
        openSheikahShrineTrial();
      } else {
        if (state.tricksterEncounter.active) exitTricksterEncounter(false);
        closeZeldaPanels();
        world.teleportToZone(z);
      }
    };
  });
  if (els.cookNowBtn) els.cookNowBtn.onclick = () => executeZeldaCook();
  if (els.cookCloseBtn) els.cookCloseBtn.onclick = () => closeZeldaPanels();
  if (els.shrineHearBtn) {
    els.shrineHearBtn.onclick = () => {
      if (state.shrineTrial.currentWord) showWordFlashcard(state.shrineTrial.currentWord, true);
    };
  }
  if (els.shrineCloseBtn) {
    els.shrineCloseBtn.onclick = () => {
      closeZeldaPanels();
      world?.endDemoFocus();
      world?.teleportToZone("village");
    };
  }
  if (els.questAlertPill) els.questAlertPill.onclick = () => enterTricksterEncounter();
  if (els.tricksterHintBtn) {
    els.tricksterHintBtn.onclick = () => {
      if (state.tricksterEncounter.currentWord) showWordFlashcard(state.tricksterEncounter.currentWord, true);
    };
  }
  if (els.tricksterLeaveBtn) els.tricksterLeaveBtn.onclick = () => exitTricksterEncounter(true);
  if (els.toggleTricksterBtn) {
    els.toggleTricksterBtn.onclick = () => {
      state.tricksterEnabled = !state.tricksterEnabled;
      els.toggleTricksterBtn.textContent = state.tricksterEnabled ? "🎭 调皮怪: 开" : "🎭 调皮怪: 关";
      world?.setTricksterEnabled(state.tricksterEnabled);
      if (!state.tricksterEnabled && els.questAlertPill) els.questAlertPill.style.display = "none";
      showPraise(state.tricksterEnabled ? "已开启北崖调皮怪互动挑战！" : "已关闭调皮怪，保持纯和平村落模式~");
    };
  }
  els.camZoomBtn.onclick = () => {
    const mode = world.toggleCameraZoom();
    els.camZoomBtn.textContent = mode === "wide" ? "🎥 远景俯瞰" : "🎥 近景跟拍";
  };
  els.sfxToggleBtn.onclick = () => {
    sfx.enabled = !sfx.enabled;
    els.sfxToggleBtn.textContent = sfx.enabled ? "🔊 音效" : "🔇 静音";
  };

  els.sendBtn.onclick = () => {
    const val = els.chatInput.value;
    els.chatInput.value = "";
    sendChildTurn(val, "");
  };
  els.chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const val = els.chatInput.value;
      els.chatInput.value = "";
      sendChildTurn(val, "");
    }
  });
  els.micBtn.onclick = toggleTvMic;
  if (els.handsFreeVoiceBtn) {
    els.handsFreeVoiceBtn.onclick = () => {
      state.handsFreeVoice = !state.handsFreeVoice;
      els.handsFreeVoiceBtn.textContent = state.handsFreeVoice ? "🔁 连续语音: 开" : "🔁 连续语音: 关";
      els.handsFreeVoiceBtn.style.background = state.handsFreeVoice ? "rgba(34,197,94,0.45)" : "rgba(255,255,255,0.12)";
      showPraise(state.handsFreeVoice ? "🎙️ 已开启客厅连续语音！NPC 说完自动听你说话~" : "已关闭连续语音模式");
      if (state.handsFreeVoice && !state.listening && !state.busy) toggleTvMic();
    };
  }
  els.speakAgainBtn.onclick = () => speakEnglish(lastSpokenText || els.npcReplyEn.textContent, lastTtsRate);
  els.openQrBtn.onclick = () => els.qrModal.classList.add("open");
  els.closeQrBtn.onclick = () => els.qrModal.classList.remove("open");
  els.localCamBtn.onclick = toggleLocalWebcam;
  els.finishBtn.onclick = finishSession;
  els.closeReportBtn.onclick = () => els.reportModal.classList.remove("open");
  els.eyeCareFinishBtn.onclick = () => {
    els.eyeCareModal.classList.remove("open");
    finishSession();
  };
  els.eyeCareExtendBtn.onclick = () => {
    els.eyeCareModal.classList.remove("open");
    startEyeCareTimer(5);
  };
}

init();
