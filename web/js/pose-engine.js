/**
 * Unified Zelda Motion-Capture & 33-Keypoint Pose Recognition Engine
 * Works identically on Mobile Camera (/mobile) AND Laptop/TV Webcam (📷 本机体感)!
 *
 * Recognizes 6 Kid-Friendly Physical Zelda Actions in Real Time (video stays 100% local):
 *   1. 🏃 Jogging / High-Knees in Place -> Hero sprints forward across Hyrule!
 *   2. ↔️ Body Lean Left / Right        -> Hero steers & runs left / right!
 *   3. 🪂 T-Pose Spread Arms (Wings)    -> Hero opens 3D Zelda Paraglider & glides!
 *   4. 🦘 Jump Upward Impulse           -> Hero jumps (+ 2x Super-Bounce charge!)
 *   5. 🎁 Squat / Crouch Down           -> Hero opens Chests, finds Koroks, stirs Cooking Pot!
 *   6. 👋 Wave / 🙌 Both Hands High     -> Talk to NPC, bounce bubbles, Victory Cheer!
 *
 * Dual Engine:
 *   - Primary: MediaPipe Tasks Vision PoseLandmarker (33 body keypoints + neon skeleton overlay)
 *   - Instant Fallback: Zero-CDN Optical Motion Engine (guaranteed to work 100% offline)
 */

export function createPoseEngine({ videoEl, canvasEl, onStatus, onPose }) {
  let running = false;
  let rafId = 0;
  let useMediaPipe = true;
  let poseLandmarker = null;
  let mpLoading = false;

  let prevOpticalFrame = null;
  let shoulderBaselineY = null;
  let neutralCenterX = 0.5;
  let neutralShoulderW = 0.24;
  let lastRawCalib = null;

  let smooth = { leanX: 0, moveZ: 0, leftArmAngle: 0.2, rightArmAngle: 0.2, headYaw: 0 };
  let lastJumpTs = 0;
  let lastWaveTs = 0;
  let lastSquatTs = 0;
  let lastCelebrateTs = 0;
  let wristHistory = [];
  let kneeEnergy = 0;
  let prevKneeDiff = null;
  let tPoseHoldMs = 0;
  let lastFrameTs = performance.now();

  const off = document.createElement("canvas");
  off.width = 96;
  off.height = 72;
  const offCtx = off.getContext("2d", { willReadFrequently: true });

  function deadzone(val, dz = 0.11) {
    if (Math.abs(val) < dz) return 0;
    return (val - Math.sign(val) * dz) / (1 - dz);
  }

  function angleFromVertical(shoulder, wrist) {
    const dx = wrist.x - shoulder.x;
    const dy = wrist.y - shoulder.y;
    const ang = Math.atan2(Math.abs(dx), dy);
    return Math.max(0.1, Math.min(2.8, ang));
  }

  async function initMediaPipe() {
    if (poseLandmarker || mpLoading) return;
    mpLoading = true;
    onStatus?.("⚡ 极速视觉动捕运行中（后台加载 AI 33点骨骼...）");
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
      onStatus?.("🦴 AI 33点骨骼识别已就绪（支持滑翔/跑步/深蹲/跳跃/挥手）");
    } catch {
      onStatus?.("⚡ 离线光学动捕已激活（零网络延迟）");
    } finally {
      mpLoading = false;
    }
  }

  function drawSkeleton(ctx, lm, w, h, actionTag) {
    // R26: Standing Alignment Guide Box (helps kids stand 1.5-2.5m cleanly centered!)
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = "rgba(187, 247, 208, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(w * 0.22, h * 0.1, w * 0.56, h * 0.82);
    ctx.restore();

    const pairs = [
      [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
      [11, 23], [12, 24], [23, 24], [23, 25], [24, 26],
    ];
    ctx.strokeStyle = actionTag === "glide" ? "#4ade80" : actionTag === "jog" ? "#facc15" : "#38bdf8";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (const [a, b] of pairs) {
      if (!lm[a] || !lm[b]) continue;
      if ((lm[a].visibility ?? 1) < 0.35 || (lm[b].visibility ?? 1) < 0.35) continue;
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }
    ctx.fillStyle = "#fde047";
    for (const idx of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26]) {
      const p = lm[idx];
      if (!p || (p.visibility ?? 1) < 0.35) continue;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function step() {
    if (!running) return;
    rafId = requestAnimationFrame(step);
    if (!videoEl || videoEl.readyState < 2) return;

    const now = performance.now();
    const dtMs = Math.min(100, now - lastFrameTs);
    lastFrameTs = now;

    const w = videoEl.videoWidth || 640;
    const h = videoEl.videoHeight || 480;
    let overlayCtx = null;
    if (canvasEl) {
      if (canvasEl.width !== w || canvasEl.height !== h) {
        canvasEl.width = w;
        canvasEl.height = h;
      }
      overlayCtx = canvasEl.getContext("2d");
      overlayCtx.clearRect(0, 0, w, h);
    }

    let payload = null;

    if (useMediaPipe && poseLandmarker) {
      const res = poseLandmarker.detectForVideo(videoEl, now);
      if (res.landmarks && res.landmarks[0]) {
        const lm = res.landmarks[0];
        const nose = lm[0];
        const lSh = lm[11];
        const rSh = lm[12];
        const lWr = lm[15];
        const rWr = lm[16];
        const lKn = lm[25];
        const rKn = lm[26];

        const centerX = (lSh.x + rSh.x) * 0.5;
        const centerY = (lSh.y + rSh.y) * 0.5;
        const shoulderWidth = Math.max(0.08, Math.hypot(lSh.x - rSh.x, lSh.y - rSh.y));
        lastRawCalib = { centerX, centerY, shoulderWidth };

        if (shoulderBaselineY === null) shoulderBaselineY = centerY;
        const vertDelta = shoulderBaselineY - centerY; // + when jumping up, - when squatting down
        // Adapt baseline slowly only when close to neutral standing
        if (Math.abs(vertDelta) < 0.05) {
          shoulderBaselineY = shoulderBaselineY * 0.96 + centerY * 0.04;
        }

        const rawLeanX = Math.max(-1, Math.min(1, (neutralCenterX - centerX) * 3.2));
        const rawHeadYaw = Math.max(-0.65, Math.min(0.65, (centerX - nose.x) * 4.2));
        const rawLeftArm = angleFromVertical(rSh, rWr);
        const rawRightArm = angleFromVertical(lSh, lWr);

        // 1. Detect 🪂 T-Pose Spread Arms (Airplane Wings) -> Zelda Paraglider!
        const armSpan = Math.abs(lWr.x - rWr.x);
        const wristsNearShoulderY =
          Math.abs(lWr.y - lSh.y) < 0.17 && Math.abs(rWr.y - rSh.y) < 0.17;
        const isTPoseNow = armSpan > shoulderWidth * 2.15 && wristsNearShoulderY;
        tPoseHoldMs = isTPoseNow ? Math.min(1000, tPoseHoldMs + dtMs) : Math.max(0, tPoseHoldMs - dtMs * 2);
        const isGliding = tPoseHoldMs > 240;

        // 2. Detect 🏃 Jogging / High-Knees in Place -> Forward Zelda Sprint!
        let jogMoveZ = 0;
        if (lKn && rKn && (lKn.visibility ?? 0) > 0.35 && (rKn.visibility ?? 0) > 0.35) {
          const kDiff = lKn.y - rKn.y;
          if (prevKneeDiff !== null) {
            const deltaK = Math.abs(kDiff - prevKneeDiff);
            if (deltaK > 0.022) kneeEnergy = Math.min(1, kneeEnergy + deltaK * 6.5);
          }
          prevKneeDiff = kDiff;
        }
        kneeEnergy = Math.max(0, kneeEnergy - dtMs * 0.0014);
        if (kneeEnergy > 0.34) jogMoveZ = 0.92;

        // Combine distance step + jogging in place for smooth forward movement
        const stepZ = Math.max(-1, Math.min(1, (shoulderWidth - neutralShoulderW) * 5.0));
        const rawMoveZ = Math.max(-1, Math.min(1, jogMoveZ > 0.4 ? jogMoveZ : deadzone(stepZ, 0.14)));

        // Smooth axes via EMA
        const a = 0.34;
        smooth.leanX = smooth.leanX * (1 - a) + deadzone(rawLeanX, 0.1) * a;
        smooth.moveZ = smooth.moveZ * (1 - a) + rawMoveZ * a;
        smooth.leftArmAngle = smooth.leftArmAngle * 0.65 + rawLeftArm * 0.35;
        smooth.rightArmAngle = smooth.rightArmAngle * 0.65 + rawRightArm * 0.35;
        smooth.headYaw = smooth.headYaw * 0.7 + rawHeadYaw * 0.3;

        let isJumping = false;
        let gesture = "";
        let actionLabel = isGliding ? "🪂 张臂滑翔" : jogMoveZ > 0.4 ? "🏃 原地奔跑" : "";

        // 3. Detect 🦘 Jump Upward Impulse
        if (vertDelta > 0.068 && now - lastJumpTs > 1050) {
          isJumping = true;
          lastJumpTs = now;
          actionLabel = "🦘 跳跃!";
        }

        // 4. Detect 🎁 Squat / Crouch Down -> Open Chest / Interact!
        if (vertDelta < -0.085 && now - lastSquatTs > 1500) {
          gesture = "squat";
          lastSquatTs = now;
          actionLabel = "🎁 下蹲互动!";
        }

        // 5. Detect 🙌 Celebrate (Both hands high overhead)
        if (!gesture && lWr.y < lSh.y - 0.14 && rWr.y < rSh.y - 0.14 && now - lastCelebrateTs > 2000) {
          gesture = "celebrate";
          lastCelebrateTs = now;
          actionLabel = "🙌 双手欢呼!";
        }

        // 6. Detect 👋 Wave (Hand raised + lateral oscillation)
        if (!gesture && !isGliding) {
          const handUp = lWr.y < lSh.y - 0.05 || rWr.y < rSh.y - 0.05;
          if (handUp) {
            const activeX = lWr.y < rWr.y ? lWr.x : rWr.x;
            wristHistory.push({ x: activeX, t: now });
            wristHistory = wristHistory.filter((p) => now - p.t < 750);
            if (wristHistory.length >= 5) {
              const xs = wristHistory.map((p) => p.x);
              if (Math.max(...xs) - Math.min(...xs) > 0.075 && now - lastWaveTs > 1600) {
                gesture = "wave";
                lastWaveTs = now;
                wristHistory = [];
                actionLabel = "👋 挥手互动!";
              }
            }
          } else {
            wristHistory = [];
          }
        }

        if (overlayCtx) {
          drawSkeleton(overlayCtx, lm, w, h, isGliding ? "glide" : jogMoveZ > 0.4 ? "jog" : "normal");
        }

        payload = {
          leanX: Number(smooth.leanX.toFixed(3)),
          moveZ: Number(smooth.moveZ.toFixed(3)),
          leftArmAngle: Number(smooth.leftArmAngle.toFixed(2)),
          rightArmAngle: Number(smooth.rightArmAngle.toFixed(2)),
          headYaw: Number(smooth.headYaw.toFixed(2)),
          isJumping,
          isGliding,
          isSprinting: jogMoveZ > 0.4,
          gesture,
          actionLabel,
        };
      }
    } else {
      // Zero-CDN Instant Canvas Optical Motion Fallback
      offCtx.drawImage(videoEl, 0, 0, 96, 72);
      const cur = offCtx.getImageData(0, 0, 96, 72).data;
      if (prevOpticalFrame) {
        let sumX = 0, total = 0, topE = 0, leftTopE = 0, rightTopE = 0, lowE = 0;
        for (let y = 0; y < 72; y += 2) {
          for (let x = 0; x < 96; x += 2) {
            const i = (y * 96 + x) * 4;
            const d = Math.abs(cur[i] - prevOpticalFrame[i]) + Math.abs(cur[i + 1] - prevOpticalFrame[i + 1]);
            if (d > 48) {
              total += d;
              sumX += x * d;
              if (y < 24) {
                topE += d;
                if (x < 42) rightTopE += d;
                if (x > 54) leftTopE += d;
              } else if (y > 48) {
                lowE += d;
              }
            }
          }
        }
        if (total > 20000) {
          const cx = sumX / total;
          const leanX = Math.max(-1, Math.min(1, (48 - cx) / 26));
          const leftArmAngle = leftTopE > 6000 ? 2.2 : 0.2;
          const rightArmAngle = rightTopE > 6000 ? 2.2 : 0.2;
          const isGliding = leftTopE > 7000 && rightTopE > 7000 && topE < 22000;
          let isJumping = false;
          let gesture = "";
          let actionLabel = isGliding ? "🪂 张臂滑翔" : "";
          if (topE > 22000 && now - lastJumpTs > 1200) {
            isJumping = true;
            lastJumpTs = now;
            actionLabel = "🦘 跳跃!";
          } else if ((leftTopE > 10000 || rightTopE > 10000) && now - lastWaveTs > 1800) {
            gesture = "wave";
            lastWaveTs = now;
            actionLabel = "👋 挥手!";
          } else if (lowE > 18000 && topE < 6000 && now - lastSquatTs > 1600) {
            gesture = "squat";
            lastSquatTs = now;
            actionLabel = "🎁 下蹲互动!";
          }
          if (overlayCtx) {
            overlayCtx.strokeStyle = isGliding ? "#4ade80" : "#38bdf8";
            overlayCtx.lineWidth = 4;
            overlayCtx.beginPath();
            overlayCtx.arc((cx / 96) * w, h * 0.45, 34, 0, Math.PI * 2);
            overlayCtx.stroke();
          }
          payload = {
            leanX: Number(leanX.toFixed(3)),
            moveZ: lowE > 14000 ? 0.65 : 0,
            leftArmAngle,
            rightArmAngle,
            headYaw: 0,
            isJumping,
            isGliding,
            isSprinting: lowE > 16000,
            gesture,
            actionLabel,
          };
        }
      }
      prevOpticalFrame = new Uint8ClampedArray(cur);
    }

    if (payload) onPose?.(payload, now);
  }

  return {
    start() {
      running = true;
      prevOpticalFrame = null;
      shoulderBaselineY = null;
      tPoseHoldMs = 0;
      kneeEnergy = 0;
      if (useMediaPipe) initMediaPipe();
      else onStatus?.("⚡ 离线光学动捕运行中");
      step();
    },
    stop() {
      running = false;
      cancelAnimationFrame(rafId);
    },
    calibrate() {
      shoulderBaselineY = lastRawCalib ? lastRawCalib.centerY : null;
      neutralCenterX = lastRawCalib ? lastRawCalib.centerX : 0.5;
      neutralShoulderW = lastRawCalib ? Math.max(0.14, Math.min(0.42, lastRawCalib.shoulderWidth)) : 0.24;
      smooth = { leanX: 0, moveZ: 0, leftArmAngle: 0.2, rightArmAngle: 0.2, headYaw: 0 };
      onStatus?.("🎯 已校准当前站姿（适配当前身高与距离）");
    },
    toggleMode() {
      useMediaPipe = !useMediaPipe;
      if (useMediaPipe && running) initMediaPipe();
      else onStatus?.("⚡ 已切换至离线极速光学动捕");
      return useMediaPipe;
    },
  };
}
