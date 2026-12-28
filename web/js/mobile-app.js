/**
 * Mobile Motion-Capture & Voice Controller
 * - Connects to TV room over WSS/WS
 * - Dual-Engine Motion Capture:
 *     1) MediaPipe Pose Landmarker (33-keypoint AI skeleton tracking)
 *     2) Instant Zero-CDN Optical Motion Engine fallback (guaranteed to work offline!)
 * - Sends lightweight 20Hz pose telemetry (video stays 100% local on phone)
 * - Web Speech API microphone streaming spoken English directly to TV NPC
 */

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
};

els.roomInput.value = roomCode;

let ws = null;
let stream = null;
let facingMode = "user";
let camRunning = false;
let rafId = 0;
let lastSendTs = 0;

// Dual engine state: "auto" tries MediaPipe first while running instant optical fallback
let useMediaPipe = true;
let poseLandmarker = null;
let mpLoading = false;

let prevOpticalFrame = null;
let shoulderBaselineY = null;
let neutralCenterX = 0.5;
let neutralShoulderW = 0.24;
let smoothPose = { leanX: 0, moveZ: 0, leftArmAngle: 0.2, rightArmAngle: 0.2, headYaw: 0 };
let lastJumpTs = 0;
let lastWaveTs = 0;
let lastCelebrateTs = 0;
let wristHistory = [];

function deadzone(val, dz = 0.11) {
  if (Math.abs(val) < dz) return 0;
  return (val - Math.sign(val) * dz) / (1 - dz);
}

function haptic(ms = 30) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {}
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

function sendWs(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function tryInitMediaPipe() {
  if (poseLandmarker || mpLoading) return;
  mpLoading = true;
  els.engineBadge.textContent = "⚡ 极速动捕运行中（后台加载 AI 骨骼...）";
  try {
    const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
    const fileset = await vision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );
    poseLandmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
    });
    els.engineBadge.textContent = "🦴 AI 33点骨骼动捕已激活";
  } catch (err) {
    els.engineBadge.textContent = "⚡ 离线视觉动捕已激活（免模型零延迟）";
  } finally {
    mpLoading = false;
  }
}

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
    prevOpticalFrame = null;
    shoulderBaselineY = null;

    if (useMediaPipe) tryInitMediaPipe();
    else els.engineBadge.textContent = "⚡ 离线极速视觉动捕运行中";

    runCaptureLoop();
  } catch (err) {
    alert("摄像头开启失败：" + err.message);
  }
}

function stopCamera() {
  camRunning = false;
  cancelAnimationFrame(rafId);
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  els.startCamBtn.textContent = "🎥 开启前置体感摄像头";
  els.startCamBtn.className = "btn btn-success";
}

function angleFromVertical(shoulder, wrist) {
  const dx = wrist.x - shoulder.x;
  const dy = wrist.y - shoulder.y; // +y is downward in image space
  // 0 = straight down, PI = straight up
  const ang = Math.atan2(Math.abs(dx), dy);
  return Math.max(0.1, Math.min(2.8, ang));
}

function runCaptureLoop() {
  const overlayCtx = els.canvas.getContext("2d");
  const off = document.createElement("canvas");
  off.width = 96;
  off.height = 72;
  const offCtx = off.getContext("2d", { willReadFrequently: true });

  const step = () => {
    if (!camRunning) return;
    rafId = requestAnimationFrame(step);
    if (els.video.readyState < 2) return;

    const w = els.video.videoWidth || 640;
    const h = els.video.videoHeight || 480;
    if (els.canvas.width !== w || els.canvas.height !== h) {
      els.canvas.width = w;
      els.canvas.height = h;
    }
    overlayCtx.clearRect(0, 0, w, h);

    const now = performance.now();
    let posePayload = null;

    if (useMediaPipe && poseLandmarker) {
      const res = poseLandmarker.detectForVideo(els.video, now);
      if (res.landmarks && res.landmarks[0]) {
        const lm = res.landmarks[0];
        drawSkeleton(overlayCtx, lm, w, h);

        const nose = lm[0];
        const lSh = lm[11];
        const rSh = lm[12];
        const lWr = lm[15];
        const rWr = lm[16];

        const centerX = (lSh.x + rSh.x) * 0.5;
        const centerY = (lSh.y + rSh.y) * 0.5;
        const shoulderWidth = Math.hypot(lSh.x - rSh.x, lSh.y - rSh.y);

        // Mirrored horizontal lean (-1 left .. +1 right) around calibrated neutral center
        const rawLeanX = Math.max(-1, Math.min(1, (neutralCenterX - centerX) * 3.2));
        // Forward/back via shoulder scale change around calibrated neutral shoulder width
        const rawMoveZ = Math.max(-1, Math.min(1, (shoulderWidth - neutralShoulderW) * 5.2));
        const rawHeadYaw = Math.max(-0.65, Math.min(0.65, (centerX - nose.x) * 4.2));

        // Mirror user's arms to avatar's arms
        const rawLeftArm = angleFromVertical(rSh, rWr);
        const rawRightArm = angleFromVertical(lSh, lWr);

        // Exponential Moving Average (EMA) low-pass filter for buttery-smooth TV avatar motion!
        const a = 0.34;
        smoothPose.leanX = smoothPose.leanX * (1 - a) + deadzone(rawLeanX, 0.1) * a;
        smoothPose.moveZ = smoothPose.moveZ * (1 - a) + deadzone(rawMoveZ, 0.12) * a;
        smoothPose.leftArmAngle = smoothPose.leftArmAngle * 0.65 + rawLeftArm * 0.35;
        smoothPose.rightArmAngle = smoothPose.rightArmAngle * 0.65 + rawRightArm * 0.35;
        smoothPose.headYaw = smoothPose.headYaw * 0.7 + rawHeadYaw * 0.3;

        // Jump detection via upward shoulder impulse
        if (shoulderBaselineY === null) shoulderBaselineY = centerY;
        const jumpDelta = shoulderBaselineY - centerY;
        shoulderBaselineY = shoulderBaselineY * 0.96 + centerY * 0.04;

        let isJumping = false;
        let gesture = "";

        if (jumpDelta > 0.07 && now - lastJumpTs > 1050) {
          isJumping = true;
          lastJumpTs = now;
          haptic(40);
        }

        // Celebrate: both hands high above shoulders
        if (lWr.y < lSh.y - 0.13 && rWr.y < rSh.y - 0.13 && now - lastCelebrateTs > 2000) {
          gesture = "celebrate";
          lastCelebrateTs = now;
          haptic([35, 30, 50]);
        } else {
          // Wave: either hand raised above shoulder + lateral oscillation
          const handUp = lWr.y < lSh.y - 0.05 || rWr.y < rSh.y - 0.05;
          if (handUp) {
            const activeX = lWr.y < rWr.y ? lWr.x : rWr.x;
            wristHistory.push({ x: activeX, t: now });
            wristHistory = wristHistory.filter((p) => now - p.t < 750);
            if (wristHistory.length >= 5) {
              const xs = wristHistory.map((p) => p.x);
              const span = Math.max(...xs) - Math.min(...xs);
              if (span > 0.075 && now - lastWaveTs > 1600) {
                gesture = "wave";
                lastWaveTs = now;
                wristHistory = [];
                haptic(35);
              }
            }
          } else {
            wristHistory = [];
          }
        }

        posePayload = {
          leanX: Number(smoothPose.leanX.toFixed(3)),
          moveZ: Number(smoothPose.moveZ.toFixed(3)),
          leftArmAngle: Number(smoothPose.leftArmAngle.toFixed(2)),
          rightArmAngle: Number(smoothPose.rightArmAngle.toFixed(2)),
          headYaw: Number(smoothPose.headYaw.toFixed(2)),
          isJumping,
          gesture,
        };
        // Store last raw landmarks for 1-click neutral posture calibration
        window.__lastCalib = { centerX, centerY, shoulderWidth };
      }
    } else {
      // Zero-CDN Instant Canvas Optical Motion Engine
      offCtx.drawImage(els.video, 0, 0, 96, 72);
      const cur = offCtx.getImageData(0, 0, 96, 72).data;
      if (prevOpticalFrame) {
        let sumX = 0, total = 0, topE = 0, leftTopE = 0, rightTopE = 0;
        for (let y = 0; y < 72; y += 2) {
          for (let x = 0; x < 96; x += 2) {
            const i = (y * 96 + x) * 4;
            const d = Math.abs(cur[i] - prevOpticalFrame[i]) + Math.abs(cur[i + 1] - prevOpticalFrame[i + 1]);
            if (d > 48) {
              total += d;
              sumX += x * d;
              if (y < 24) {
                topE += d;
                if (x < 42) rightTopE += d; // mirrored
                if (x > 54) leftTopE += d;
              }
            }
          }
        }
        if (total > 22000) {
          const cx = sumX / total;
          const leanX = Math.max(-1, Math.min(1, (48 - cx) / 26));
          const leftArmAngle = leftTopE > 6500 ? 2.2 : 0.2;
          const rightArmAngle = rightTopE > 6500 ? 2.2 : 0.2;
          let isJumping = false;
          let gesture = "";
          if (topE > 22000 && now - lastJumpTs > 1200) {
            isJumping = true;
            lastJumpTs = now;
          } else if ((leftTopE > 10000 || rightTopE > 10000) && now - lastWaveTs > 1800) {
            gesture = "wave";
            lastWaveTs = now;
          }

          // Draw tracking reticle on overlay
          overlayCtx.strokeStyle = "#38bdf8";
          overlayCtx.lineWidth = 4;
          overlayCtx.beginPath();
          overlayCtx.arc((cx / 96) * w, h * 0.45, 36, 0, Math.PI * 2);
          overlayCtx.stroke();

          posePayload = { leanX, moveZ: 0, leftArmAngle, rightArmAngle, headYaw: 0, isJumping, gesture };
        }
      }
      prevOpticalFrame = new Uint8ClampedArray(cur);
    }

    if (posePayload && now - lastSendTs > 48) {
      lastSendTs = now;
      sendWs({ type: "pose", ts: Date.now(), ...posePayload });
      els.teleMove.textContent =
        posePayload.leanX < -0.2 ? "走位: ⬅️ 向左" : posePayload.leanX > 0.2 ? "走位: ➡️ 向右" : "走位: 居中";
      els.teleArms.textContent =
        posePayload.leftArmAngle > 1.4 || posePayload.rightArmAngle > 1.4 ? "双臂: 🙋 抬起" : "双臂: 自然";
      els.teleGesture.textContent = posePayload.gesture
        ? `动作: ✨ ${posePayload.gesture}`
        : posePayload.isJumping
          ? "动作: 🦘 跳跃"
          : "动作: 追踪中";
    }
  };
  step();
}

function drawSkeleton(ctx, lm, w, h) {
  const pairs = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 24],
  ];
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 5;
  for (const [a, b] of pairs) {
    if (!lm[a] || !lm[b]) continue;
    ctx.beginPath();
    ctx.moveTo(lm[a].x * w, lm[a].y * h);
    ctx.lineTo(lm[b].x * w, lm[b].y * h);
    ctx.stroke();
  }
  ctx.fillStyle = "#facc15";
  for (const idx of [0, 11, 12, 13, 14, 15, 16, 23, 24]) {
    const p = lm[idx];
    if (!p) continue;
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ==================== MOBILE MICROPHONE VOICE ==================== */
let rec = null;
let listening = false;
els.micBtn.onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    const manual = prompt("当前浏览器不支持语音识别，请输入想对 NPC 说的英语：");
    if (manual) sendWs({ type: "speech", text: manual });
    return;
  }
  if (listening && rec) {
    rec.stop();
    return;
  }
  rec = new SR();
  rec.lang = "en-US";
  rec.interimResults = true;
  listening = true;
  els.micBtn.classList.add("listening");
  els.micBtn.textContent = "🎙️ 正在聆听英语... 点击停止";

  rec.onresult = (e) => {
    let interim = "";
    let finalText = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
      else interim += e.results[i][0].transcript;
    }
    if (interim) {
      els.tvNpcLine.textContent = `🎙️ 正在识别：${interim}...`;
    }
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
  };
  rec.start();
};

/* ==================== TOUCH D-PAD & BUTTONS ==================== */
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
    btn.onclick = () => sendWs({ type: "gesture", gesture: act });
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
    shoulderBaselineY = null;
    smoothPose = { leanX: 0, moveZ: 0, leftArmAngle: 0.2, rightArmAngle: 0.2, headYaw: 0 };
    if (typeof window.__lastCalib === "object" && window.__lastCalib) {
      neutralCenterX = window.__lastCalib.centerX;
      neutralShoulderW = Math.max(0.14, Math.min(0.42, window.__lastCalib.shoulderWidth));
      shoulderBaselineY = window.__lastCalib.centerY;
    } else {
      neutralCenterX = 0.5;
      neutralShoulderW = 0.24;
    }
    haptic(35);
    els.engineBadge.textContent = "🎯 已校准当前身高与站位！";
  };
}
els.flipCamBtn.onclick = () => {
  facingMode = facingMode === "user" ? "environment" : "user";
  if (camRunning) startCamera();
};
els.toggleModeBtn.onclick = () => {
  useMediaPipe = !useMediaPipe;
  if (useMediaPipe) {
    if (camRunning) tryInitMediaPipe();
  } else {
    els.engineBadge.textContent = "⚡ 已切换至离线极速视觉动捕";
  }
};

connectWs();
