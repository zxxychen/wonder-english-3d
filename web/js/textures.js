/**
 * Procedural Painterly Nintendo-Style Canvas Textures (100% offline, zero external image downloads)
 * Includes: grass meadow, space nebula, wood planks, cobblestones, roof shingles, creek water,
 * half-timbered cottage walls, mosaic plaza tiles, market chalkboard signs, checkered cloth,
 * brick masonry, sandy riverbanks, and Mario "?" mystery blocks.
 */

import * as THREE from "three";

const cache = new Map();

function makeTex(key, size, drawFn, repeatX = 1, repeatY = 1) {
  const fullKey = `${key}:${repeatX}x${repeatY}`;
  if (cache.has(fullKey)) return cache.get(fullKey);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  cache.set(fullKey, tex);
  return tex;
}

export function getGrassTexture(baseHex = "#5fd36b", repeat = 12) {
  return makeTex(
    `grass-v2-${baseHex}`,
    512,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      // Seamless wrapped soft painterly meadow shading (zero repeating grid blotches!)
      const drawWrappedCircle = (cx, cy, r, fill) => {
        ctx.fillStyle = fill;
        for (const ox of [-s, 0, s]) {
          for (const oy of [-s, 0, s]) {
            if (cx + ox + r < 0 || cx + ox - r > s || cy + oy + r < 0 || cy + oy - r > s) continue;
            ctx.beginPath();
            ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };
      for (let i = 0; i < 64; i++) {
        const x = (i * 157 + 29) % s;
        const y = (i * 263 + 41) % s;
        const r = 34 + (i % 5) * 14;
        const col = i % 2 === 0 ? "rgba(254,252,215,0.065)" : "rgba(20,83,45,0.055)";
        drawWrappedCircle(x, y, r, col);
      }
      // Fine painterly Zelda grass brush strokes
      for (let i = 0; i < 420; i++) {
        const x = (i * 97 + 13) % s;
        const y = (i * 173 + 31) % s;
        const h = 6 + (i % 4) * 2.5;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(187,247,208,0.22)" : "rgba(21,128,61,0.22)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + ((i % 3) - 1) * 3, y - h);
        ctx.stroke();
      }
      // Delicate sunlit clover & daisy flecks
      for (let i = 0; i < 46; i++) {
        const x = (i * 131 + 19) % s;
        const y = (i * 211 + 53) % s;
        ctx.fillStyle = i % 4 === 0 ? "rgba(254,249,195,0.45)" : "rgba(255,255,255,0.28)";
        ctx.beginPath();
        ctx.arc(x, y, 1.8 + (i % 2) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    repeat,
    repeat
  );
}

export function getSpaceGroundTexture(repeat = 12) {
  return makeTex(
    "space-ground",
    256,
    (ctx, s) => {
      ctx.fillStyle = "#262163";
      ctx.fillRect(0, 0, s, s);
      const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
      g.addColorStop(0, "rgba(129,140,248,0.45)");
      g.addColorStop(1, "rgba(30,27,75,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = "rgba(165,180,252,0.24)";
      ctx.lineWidth = 2;
      for (let i = 0; i <= s; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, s);
        ctx.moveTo(0, i);
        ctx.lineTo(s, i);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(254,240,138,0.8)";
      for (let i = 0; i < 28; i++) {
        ctx.beginPath();
        ctx.arc((i * 47) % s, (i * 83) % s, 1.8 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    },
    repeat,
    repeat
  );
}

export function getWoodPlankTexture(baseHex = "#b4652a", repeatX = 2, repeatY = 2) {
  return makeTex(
    `wood-${baseHex}`,
    256,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      const planks = 4;
      const h = s / planks;
      for (let i = 0; i < planks; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,235,205,0.09)" : "rgba(69,26,3,0.1)";
        ctx.fillRect(0, i * h, s, h);
        ctx.strokeStyle = "rgba(69,26,3,0.24)";
        ctx.lineWidth = 2;
        for (let g = 1; g < 4; g++) {
          ctx.beginPath();
          ctx.moveTo(0, i * h + g * (h / 4));
          ctx.bezierCurveTo(s * 0.3, i * h + g * (h / 4) + 3, s * 0.7, i * h + g * (h / 4) - 3, s, i * h + g * (h / 4));
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(45,20,5,0.45)";
        ctx.fillRect(0, i * h, s, 3);
      }
    },
    repeatX,
    repeatY
  );
}

export function getCobbleTexture(repeat = 4) {
  return makeTex(
    "cobble",
    256,
    (ctx, s) => {
      ctx.fillStyle = "#d6c7a9";
      ctx.fillRect(0, 0, s, s);
      const palette = ["#f5ebd6", "#ede0c8", "#e5d4b3", "#fbf4e4"];
      const rows = 4;
      const cols = 4;
      const rw = s / cols;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = palette[(r * 3 + c + 4) % palette.length];
          ctx.beginPath();
          ctx.roundRect(c * rw + offset + 4, r * rh + 4, rw - 8, rh - 8, 12);
          ctx.fill();
          ctx.strokeStyle = "rgba(120,90,60,0.28)";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    },
    repeat,
    repeat
  );
}

export function getMosaicPlazaTexture(repeat = 3) {
  return makeTex(
    "mosaic-plaza",
    256,
    (ctx, s) => {
      ctx.fillStyle = "#f5ebd6";
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = "#d4a373";
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, s - 20, s - 20);
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.moveTo(s / 2, 26);
      ctx.lineTo(s - 26, s / 2);
      ctx.lineTo(s / 2, s - 26);
      ctx.lineTo(26, s / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 24, 0, Math.PI * 2);
      ctx.fill();
    },
    repeat,
    repeat
  );
}

export function getHalfTimberWallTexture(repeatX = 2, repeatY = 1) {
  return makeTex(
    "half-timber",
    256,
    (ctx, s) => {
      // Warm cream Hateno Village plaster
      ctx.fillStyle = "#fff7ed";
      ctx.fillRect(0, 0, s, s);
      // Lower stone wainscot
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(0, s * 0.72, s, s * 0.28);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 3;
      for (let x = 0; x < s; x += 42) {
        ctx.strokeRect(x, s * 0.72, 42, s * 0.14);
        ctx.strokeRect(x - 21, s * 0.86, 42, s * 0.14);
      }
      // Dark oak Tudor beams
      ctx.fillStyle = "#78350f";
      ctx.fillRect(0, 0, s, 16);
      ctx.fillRect(0, s * 0.7, s, 14);
      ctx.fillRect(0, 0, 16, s * 0.72);
      ctx.fillRect(s - 16, 0, 16, s * 0.72);
      ctx.fillRect(s / 2 - 7, 0, 14, s * 0.72);
      // Diagonal timber braces
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(14, s * 0.68);
      ctx.lineTo(s / 2 - 4, 18);
      ctx.moveTo(s - 14, s * 0.68);
      ctx.lineTo(s / 2 + 4, 18);
      ctx.stroke();
    },
    repeatX,
    repeatY
  );
}

export function getShingleTexture(baseHex = "#dc2626", repeatX = 3, repeatY = 2) {
  return makeTex(
    `shingle-${baseHex}`,
    256,
    (ctx, s) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      const rows = 5;
      const cols = 4;
      const rw = s / cols;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(255,255,255,0.11)" : "rgba(0,0,0,0.11)";
          ctx.beginPath();
          ctx.arc(c * rw + off + rw / 2, r * rh + rh * 0.65, rw * 0.48, 0, Math.PI);
          ctx.fill();
          ctx.strokeStyle = "rgba(69,10,10,0.36)";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    },
    repeatX,
    repeatY
  );
}

export function getWaterTexture(repeatX = 2, repeatY = 8) {
  return makeTex(
    "water-creek",
    256,
    (ctx, s) => {
      const grad = ctx.createLinearGradient(0, 0, s, 0);
      grad.addColorStop(0, "#7dd3fc");
      grad.addColorStop(0.2, "#38bdf8");
      grad.addColorStop(0.5, "#0ea5e9");
      grad.addColorStop(0.8, "#38bdf8");
      grad.addColorStop(1, "#7dd3fc");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = "rgba(224,247,255,0.72)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      for (let i = 0; i < 14; i++) {
        const x = (i * 57) % s;
        const y = (i * 39 + 18) % s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 22, y - 10, x + 44, y);
        ctx.stroke();
      }
    },
    repeatX,
    repeatY
  );
}

export function getSandBankTexture(repeatX = 1, repeatY = 8) {
  return makeTex(
    "sand-bank",
    128,
    (ctx, s) => {
      ctx.fillStyle = "#fde68a";
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(217,119,6,0.2)" : "rgba(255,255,255,0.3)";
        ctx.beginPath();
        ctx.arc((i * 37) % s, (i * 61) % s, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    },
    repeatX,
    repeatY
  );
}

export function getCheckeredClothTexture(colorA = "#ef4444", colorB = "#ffffff", repeat = 3) {
  return makeTex(
    `check-${colorA}-${colorB}`,
    128,
    (ctx, s) => {
      const half = s / 2;
      ctx.fillStyle = colorB;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = colorA;
      ctx.fillRect(0, 0, half, half);
      ctx.fillRect(half, half, half, half);
      ctx.fillStyle = "rgba(239,68,68,0.28)";
      ctx.fillRect(half, 0, half, half);
      ctx.fillRect(0, half, half, half);
    },
    repeat,
    repeat
  );
}

export function getChalkboardSignTexture(title = "FRESH FRUIT", line1 = "APPLE  ★", line2 = "BANANA ★") {
  return makeTex(
    `chalk-${title}-${line1}`,
    256,
    (ctx, s) => {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, s - 18, s - 18);
      ctx.fillStyle = "#fde047";
      ctx.font = '900 30px "Nunito", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(title, s / 2, 62);
      ctx.fillStyle = "#ffffff";
      ctx.font = '800 26px "Nunito", sans-serif';
      ctx.fillText(line1, s / 2, 128);
      ctx.fillText(line2, s / 2, 178);
      ctx.fillStyle = "#4ade80";
      ctx.font = '800 22px "Nunito", sans-serif';
      ctx.fillText("Say PLEASE!", s / 2, 222);
    },
    1,
    1
  );
}

export function getVolcanoRockTexture(repeat = 3) {
  return makeTex(
    "volcano-rock",
    256,
    (ctx, s) => {
      ctx.fillStyle = "#57534e";
      ctx.fillRect(0, 0, s, s);
      // Glowing lava veins
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo((i * 47) % s, 0);
        ctx.lineTo(((i * 47 + 20) % s), s * 0.5);
        ctx.lineTo(((i * 47 - 12 + s) % s), s);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(41,37,36,0.45)";
      for (let i = 0; i < 30; i++) {
        ctx.beginPath();
        ctx.arc((i * 53) % s, (i * 79) % s, 8 + (i % 7), 0, Math.PI * 2);
        ctx.fill();
      }
    },
    repeat,
    repeat
  );
}

export function getQuestionBlockTexture() {
  return makeTex(
    "mario-qblock",
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, "#fde047");
      grad.addColorStop(1, "#f59e0b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = "#92400e";
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, 238, 238);
      ctx.strokeStyle = "#fef9c3";
      ctx.lineWidth = 8;
      ctx.strokeRect(22, 22, 212, 212);

      ctx.fillStyle = "#78350f";
      for (const [bx, by] of [[38, 38], [218, 38], [38, 218], [218, 218]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = '900 156px "Nunito", "Arial Black", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#78350f";
      ctx.fillText("?", 136, 144);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("?", 128, 134);
    },
    1,
    1
  );
}
