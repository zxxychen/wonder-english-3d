/**
 * Mobile Motion-Capture & Voice Controller (Powered by Unified 6-Action Zelda Pose Engine)
 * - Connects to TV room over WSS/WS (video stays 100% local on phone)
 * - Recognizes: Jog-in-Place Sprint, Lean Steer, T-Pose Paraglider, Jump, Squat-Interact, Wave, Celebrate
 * - Live streaming English voice recognition + 1-click posture calibration + haptic feedback
 */

import { createPoseEngine } from "./pose-engine.js";

const params = new URLSearchParams(location.search);
let roomCode = (params.get("room") || "1024").trim();

const els = {
  roomInput: document.getElementById("room-input"),
  joinBtn: document.getElementById("join-btn"),
  connStatus: document.getElementById("conn-status"),
  video: document.getElementById("cam-video"),
  canvas: document.getElementById("cam-overlay"),
  engineBadge: document.getElementById("engine-badge"),
  teleMove: document.getElementById("tele-move"),
  teleArms: document.getElementById("tele-arms"),
  teleGesture: document.getElementById("tele-gesture"),
  startCamBtn: document.getElementById("start-cam-btn"),
  calibrateBtn: document.getElementById("calibrate-btn"),
  flipCamBtn: document.getElementById("flip-cam-btn"),
  toggleModeBtn: document.getElementById("toggle-mode-btn"),
  tvNpcLabel: document.getElementById("tv-npc-label"),
  tvLevelPill: document.getElementById("tv-level-pill"),
  tvNpcLine: document.getElementById("tv-npc-line"),
  mobileChoices: document.getElementById("mobile-choices"),
  micBtn: document.getElementById("mobile-mic-btn"),
  autoListenBtn: document.getElementById("auto-listen-btn"),
};

els.roomInput.value = roomCode;

let ws = null;
let stream = null;
let facingMode = "user";
let camRunning = false;
let lastSendTs = 0;
let wakeLock = null;
let fpsFrames = 0;
let fpsLastTs = performance.now();
let currentFps = 0;

async function acquireWakeLock() {
  try {
    if ("wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
  } catch {}
}

function releaseWakeLock() {
  try {
    wakeLock?.release?.();
    wakeLock = null;
  } catch {}
}

function haptic(ms = 30) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {}
}

function sendWs(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function connectWs() {
  if (ws) {
    try { ws.close(); } catch {}
  }
  const proto = location.protocol === "https:" ? "wss:" : "ws:";
  const url = `${proto}//${location.host}/ws?room=${encodeURIComponent(roomCode)}&role=mobile`;
  ws = new WebSocket(url);

  ws.onopen = () => {
    els.connStatus.textContent = `已连接房间 ${roomCode}（等待电视端）`;
    els.connStatus.style.color = "#38bdf8";
  };

  ws.onmessage = (evt) => {
    let msg;
    try { msg = JSON.parse(evt.data); } catch { return; }
    if (msg.type === "presence") {
      const hasTv = (msg.counts?.tv || 0) > 0;
      els.connStatus.textContent = hasTv
        ? `✅ 已与电视配对成功 (房间 ${roomCode})`
        : `房间 ${roomCode} 已就绪（请打开电视端）`;
      els.connStatus.style.color = hasTv ? "#4ade80" : "#fbbf24";
    } else if (msg.type === "tv_state") {
      els.tvNpcLabel.textContent = `${msg.unitTitle || ""} · ${msg.npcName || ""}`;
      els.tvLevelPill.textContent = msg.level || "L1";
      if (msg.shadowTarget) {
        els.tvNpcLine.textContent = `🎤 跟着小伙伴说：“${msg.shadowTarget}”`;
      } else if (msg.npcLine) {
        els.tvNpcLine.textContent = msg.npcLine;
      }
      if (Array.isArray(msg.choices)) {
        els.mobileChoices.innerHTML = "";
        for (const c of msg.choices) {
          const b = document.createElement("button");
          b.className = "choice-btn";
          b.style.fontSize = "13px";
          b.textContent = `💬 ${c}`;
          b.onclick = () => sendWs({ type: "speech", text: c });
          els.mobileChoices.appendChild(b);
        }
      }
    }
  };

  ws.onclose = () => {
    els.connStatus.textContent = "连接断开，正在重连...";
    els.connStatus.style.color = "#f87171";
    setTimeout(connectWs, 2000);
  };
}

const poseEngine = createPoseEngine({
  videoEl: els.video,
  canvasEl: els.canvas,
  onStatus: (txt) => {
    els.engineBadge.textContent = txt;
  },
  onPose: (posePayload, now) => {
    fpsFrames += 1;
    if (now - fpsLastTs >= 1000) {
      currentFps = fpsFrames;
      fpsFrames = 0;
      fpsLastTs = now;
    }
    if (posePayload.isJumping || posePayload.gesture) haptic(35);
    if (now - lastSendTs > 48) {
      lastSendTs = now;
      sendWs({ type: "pose", ts: Date.now(), ...posePayload });
      els.teleMove.textContent =
        posePayload.isSprinting
          ? `走位: 🏃 奔跑 (${currentFps}fps)`
          : posePayload.leanX < -0.2
            ? `走位: ⬅️ 向左 (${currentFps}fps)`
            : posePayload.leanX > 0.2
              ? `走位: ➡️ 向右 (${currentFps}fps)`
              : `走位: 居中 (${currentFps}fps)`;
      els.teleArms.textContent = posePayload.isGliding
        ? "双臂: 🪂 滑翔展臂"
        : posePayload.leftArmAngle > 1.4 || posePayload.rightArmAngle > 1.4
          ? "双臂: 🙋 抬起"
          : "双臂: 自然";
      els.teleGesture.textContent = posePayload.actionLabel
        ? `动作: ${posePayload.actionLabel}`
        : "动作: 追踪中";
    }
  },
});

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert("无法调用摄像头！请确认你使用的是 HTTPS 安全地址（https://<局域网IP>:8443/mobile）或本机 localhost。");
    return;
  }
  stopCamera();
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode, width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    els.video.srcObject = stream;
    await els.video.play();
    camRunning = true;
    els.startCamBtn.textContent = "⏹ 停止体感摄像头";
    els.startCamBtn.className = "btn btn-danger";
    acquireWakeLock();
    poseEngine.start();
  } catch (err) {
    alert("摄像头开启失败：" + err.message);
  }
}

function stopCamera() {
  camRunning = false;
  releaseWakeLock();
  poseEngine.stop();
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  els.startCamBtn.textContent = "🎥 开启前置体感摄像头";
  els.startCamBtn.className = "btn btn-success";
}

/* ==================== MOBILE MICROPHONE VOICE (Single + R29 Hands-Free Auto-Listen) ==================== */
let rec = null;
let listening = false;
let autoListen = false;

function startMobileSpeech() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    const manual = prompt("当前浏览器不支持语音识别，请输入想对 NPC 说的英语：");
    if (manual) sendWs({ type: "speech", text: manual });
    return;
  }
  rec = new SR();
  rec.lang = "en-US";
  rec.interimResults = true;
  listening = true;
  els.micBtn.classList.add("listening");
  els.micBtn.textContent = autoListen ? "🎙️ 客厅自动连麦中... 点击停止" : "🎙️ 正在聆听英语... 点击停止";

  rec.onresult = (e) => {
    let interim = "";
    let finalText = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
      else interim += e.results[i][0].transcript;
    }
    if (interim) els.tvNpcLine.textContent = `🎙️ 正在识别：${interim}...`;
    if (finalText.trim()) {
      els.tvNpcLine.textContent = `🗣️ 宝贝说：“${finalText.trim()}”`;
      haptic(30);
      sendWs({ type: "speech", text: finalText.trim() });
    }
  };
  rec.onend = () => {
    listening = false;
    els.micBtn.classList.remove("listening");
    els.micBtn.textContent = "🎤 点击说话（同步给电视 NPC）";
    if (autoListen) {
      setTimeout(() => {
        if (autoListen && !listening) startMobileSpeech();
      }, 650);
    }
  };
  try {
    rec.start();
  } catch {
    listening = false;
  }
}

els.micBtn.onclick = () => {
  if (listening && rec) {
    autoListen = false;
    if (els.autoListenBtn) els.autoListenBtn.textContent = "🎙️ 自动连麦: 关";
    rec.stop();
    return;
  }
  startMobileSpeech();
};

if (els.autoListenBtn) {
  els.autoListenBtn.onclick = () => {
    autoListen = !autoListen;
    els.autoListenBtn.textContent = autoListen ? "🎙️ 自动连麦: 开" : "🎙️ 自动连麦: 关";
    els.autoListenBtn.style.background = autoListen ? "#16a34a" : "#334155";
    haptic(25);
    if (autoListen && !listening) startMobileSpeech();
    else if (!autoListen && listening && rec) rec.stop();
  };
}

/* ==================== TOUCH D-PAD & ZELDA ACTION BUTTONS ==================== */
let padTimer = null;
document.querySelectorAll(".mobile-pad-btn").forEach((btn) => {
  const dir = btn.dataset.dir;
  const act = btn.dataset.act;
  const say = btn.dataset.say;

  if (dir) {
    const emit = () => {
      const leanX = dir === "left" ? -0.9 : dir === "right" ? 0.9 : 0;
      const moveZ = dir === "forward" ? 0.9 : dir === "back" ? -0.9 : 0;
      sendWs({ type: "pose", leanX, moveZ, leftArmAngle: 0.2, rightArmAngle: 0.2 });
    };
    const start = (e) => {
      e.preventDefault();
      emit();
      clearInterval(padTimer);
      padTimer = setInterval(emit, 70);
    };
    const stop = () => clearInterval(padTimer);
    btn.addEventListener("pointerdown", start);
    btn.addEventListener("pointerup", stop);
    btn.addEventListener("pointerleave", stop);
  } else if (act) {
    btn.onclick = () => {
      haptic(30);
      sendWs({ type: "gesture", gesture: act });
    };
  } else if (say) {
    btn.onclick = () => sendWs({ type: "speech", text: say });
  }
});

els.joinBtn.onclick = () => {
  roomCode = els.roomInput.value.trim() || "1024";
  connectWs();
};
els.startCamBtn.onclick = () => (camRunning ? stopCamera() : startCamera());
if (els.calibrateBtn) {
  els.calibrateBtn.onclick = () => {
    poseEngine.calibrate();
    haptic(35);
  };
}
els.flipCamBtn.onclick = () => {
  facingMode = facingMode === "user" ? "environment" : "user";
  if (camRunning) startCamera();
};
els.toggleModeBtn.onclick = () => poseEngine.toggleMode();

connectWs();
