/**
 * Next-Gen Articulated Nintendo Characters, Synced Talking Mouth Animations,
 * Zelda/Mario Glowing Fairy Companion, 3D Speech Bubbles & Ambient Bouncing Meadow Critters
 */

import * as THREE from "three";
import { addToonMesh, toonMat } from "./world-terrain.js";
import { createTextSprite } from "./world-architecture.js";

export function createSpeechBubbleSprite(speaker, text, accentBg = "#ffffff", borderHex = "#4f6ef7") {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = accentBg;
  ctx.beginPath();
  ctx.roundRect(24, 16, 720, 196, 42);
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = borderHex;
  ctx.stroke();

  ctx.fillStyle = accentBg;
  ctx.beginPath();
  ctx.moveTo(354, 210);
  ctx.lineTo(384, 248);
  ctx.lineTo(414, 210);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = borderHex;
  ctx.font = '900 32px "Nunito", "Microsoft YaHei", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(speaker, 58, 66);

  ctx.fillStyle = "#111827";
  ctx.font = '900 44px "Nunito", "Microsoft YaHei", sans-serif';
  const words = (text || "").split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > 648 && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, 58, 126 + i * 54));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(4.5, 1.5, 1);
  return sprite;
}

/** Glowing Zelda-Navi / Mario-Luma Fairy Companion orbiting the Hero! */
export function buildFairyCompanion() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3 })
  );
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
  const lw = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), wingMat);
  lw.position.set(-0.15, 0.04, -0.02);
  const rw = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), wingMat);
  rw.position.set(0.15, 0.04, -0.02);
  group.add(core, halo, lw, rw);
  return { group, lw, rw, halo };
}

/** Cute fluffy meadow sheep / bunny hopping gently in the outer grass. */
export function createMeadowCritter(x, z, type = "sheep") {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const wool = toonMat(0xffffff);
  const faceMat = toonMat(type === "sheep" ? 0x334155 : 0xfde68a);
  if (type === "sheep") {
    addToonMesh(g, new THREE.SphereGeometry(0.55, 12, 10), wool, { pos: [0, 0.62, 0], scale: [1.0, 0.9, 1.25], outline: 1.05 });
    addToonMesh(g, new THREE.SphereGeometry(0.32, 10, 8), faceMat, { pos: [0, 0.78, 0.62] });
    for (const [lx, lz] of [[-0.25, 0.3], [0.25, 0.3], [-0.25, -0.3], [0.25, -0.3]]) {
      addToonMesh(g, new THREE.CylinderGeometry(0.08, 0.08, 0.4, 6), faceMat, { pos: [lx, 0.2, lz] });
    }
  } else {
    addToonMesh(g, new THREE.SphereGeometry(0.36, 12, 10), faceMat, { pos: [0, 0.38, 0], scale: [0.95, 0.9, 1.2], outline: 1.05 });
    addToonMesh(g, new THREE.SphereGeometry(0.26, 10, 8), faceMat, { pos: [0, 0.68, 0.28] });
    for (const ex of [-0.1, 0.1]) addToonMesh(g, new THREE.CapsuleGeometry(0.05, 0.26, 4, 6), faceMat, { pos: [ex, 0.98, 0.26] });
  }
  return { group: g, baseX: x, baseZ: z, phase: Math.random() * 6.28, radius: 1.8 + Math.random() * 1.4 };
}

export function buildAdventureHero() {
  const root = new THREE.Group();
  const shadowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.68, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  shadowRing.rotation.x = -Math.PI / 2;
  shadowRing.position.y = 0.05;
  root.add(shadowRing);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bootMat = toonMat(0xe11d48);
  const cuffMat = toonMat(0xfef3c7);
  const pantsMat = toonMat(0x2563eb);
  const tunicMat = toonMat(0x10b981);
  const darkGreen = toonMat(0x059669);
  const beltMat = toonMat(0x78350f);
  const goldMat = toonMat(0xfacc15);
  const skinMat = toonMat(0xffd6b0);
  const gloveMat = toonMat(0xffffff);

  const makeLeg = (xOff) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.74, 0);
    addToonMesh(pivot, new THREE.CylinderGeometry(0.14, 0.12, 0.44, 12), pantsMat, { pos: [0, -0.22, 0] });
    addToonMesh(pivot, new THREE.TorusGeometry(0.14, 0.045, 8, 14), cuffMat, { pos: [0, -0.44, 0], rot: [Math.PI / 2, 0, 0] });
    addToonMesh(pivot, new THREE.SphereGeometry(0.2, 12, 10), bootMat, { pos: [0, -0.6, 0.07], scale: [0.95, 0.72, 1.38], outline: 1.06 });
    return pivot;
  };
  const leftLeg = makeLeg(-0.2);
  const rightLeg = makeLeg(0.2);
  bodyGroup.add(leftLeg, rightLeg);

  addToonMesh(bodyGroup, new THREE.CylinderGeometry(0.35, 0.48, 0.92, 16), tunicMat, { pos: [0, 1.14, 0], outline: 1.05 });
  addToonMesh(bodyGroup, new THREE.TorusGeometry(0.34, 0.075, 10, 18), cuffMat, { pos: [0, 1.54, 0], rot: [Math.PI / 2, 0, 0] });
  addToonMesh(bodyGroup, new THREE.CylinderGeometry(0.45, 0.47, 0.15, 16), beltMat, { pos: [0, 0.92, 0] });
  addToonMesh(bodyGroup, new THREE.BoxGeometry(0.2, 0.17, 0.09), goldMat, { pos: [0, 0.92, 0.45] });
  addToonMesh(bodyGroup, new THREE.BoxGeometry(0.18, 0.22, 0.14), toonMat(0x92400e), { pos: [0.43, 0.88, 0.08] });

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 1.22, -0.46);
  addToonMesh(shieldGroup, new THREE.CylinderGeometry(0.38, 0.32, 0.1, 6), toonMat(0x2563eb), { rot: [Math.PI / 2, 0, 0], outline: 1.06 });
  addToonMesh(shieldGroup, new THREE.TorusGeometry(0.32, 0.045, 8, 6), goldMat, { pos: [0, 0, -0.04] });
  addToonMesh(shieldGroup, new THREE.OctahedronGeometry(0.12, 0), goldMat, { pos: [0, 0, -0.08] });
  bodyGroup.add(shieldGroup);

  const makeArm = (xOff) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.48, 0);
    addToonMesh(pivot, new THREE.SphereGeometry(0.16, 10, 10), darkGreen, { pos: [0, -0.02, 0] });
    addToonMesh(pivot, new THREE.CapsuleGeometry(0.11, 0.34, 6, 10), tunicMat, { pos: [0, -0.22, 0], outline: 1.06 });
    addToonMesh(pivot, new THREE.TorusGeometry(0.12, 0.035, 8, 12), cuffMat, { pos: [0, -0.4, 0], rot: [Math.PI / 2, 0, 0] });
    addToonMesh(pivot, new THREE.SphereGeometry(0.15, 12, 10), gloveMat, { pos: [0, -0.52, 0], outline: 1.06 });
    return pivot;
  };
  const leftArm = makeArm(-0.49);
  const rightArm = makeArm(0.49);
  bodyGroup.add(leftArm, rightArm);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.02, 0);
  addToonMesh(headGroup, new THREE.SphereGeometry(0.47, 22, 18), skinMat, { outline: 1.045 });
  for (const ex of [-0.46, 0.46]) addToonMesh(headGroup, new THREE.SphereGeometry(0.1, 10, 8), skinMat, { pos: [ex, -0.02, 0], scale: [0.8, 1.15, 0.7] });
  addToonMesh(headGroup, new THREE.SphereGeometry(0.05, 8, 8), toonMat(0xf5b98e), { pos: [0, -0.05, 0.46], castShadow: false });

  const hairMat = toonMat(0xf59e0b);
  for (const [hx, hy, hz, sc] of [
    [-0.28, 0.25, 0.33, 0.16], [0, 0.28, 0.37, 0.17], [0.28, 0.25, 0.33, 0.16],
    [-0.4, 0.08, 0.16, 0.14], [0.4, 0.08, 0.16, 0.14],
  ]) addToonMesh(headGroup, new THREE.SphereGeometry(sc, 10, 10), hairMat, { pos: [hx, hy, hz] });

  addToonMesh(headGroup, new THREE.TorusGeometry(0.44, 0.09, 10, 22), toonMat(0xfef08a), { pos: [0, 0.22, 0], rot: [Math.PI / 2, 0, 0] });
  const capTail = new THREE.Group();
  capTail.position.set(0, 0.35, -0.05);
  addToonMesh(capTail, new THREE.ConeGeometry(0.44, 1.05, 16), tunicMat, { pos: [0, 0.3, -0.14], rot: [-0.52, 0, 0], outline: 1.05 });
  addToonMesh(capTail, new THREE.SphereGeometry(0.11, 10, 10), goldMat, { pos: [0, 0.74, -0.44] });
  headGroup.add(capTail);
  addToonMesh(headGroup, new THREE.OctahedronGeometry(0.1, 0), goldMat, { pos: [0, 0.32, 0.46] });

  const eyeGroup = new THREE.Group();
  headGroup.add(eyeGroup);
  const eyeDark = new THREE.MeshBasicMaterial({ color: 0x1e1b4b });
  const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const ex of [-0.17, 0.17]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), eyeWhite);
    sclera.scale.set(0.92, 1.22, 0.55);
    sclera.position.set(ex, 0.03, 0.41);
    eyeGroup.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), eyeDark);
    iris.scale.set(0.85, 1.15, 0.65);
    iris.position.set(ex, 0.03, 0.445);
    eyeGroup.add(iris);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), eyeWhite);
    shine.position.set(ex + 0.025, 0.075, 0.48);
    eyeGroup.add(shine);
    addToonMesh(headGroup, new THREE.CapsuleGeometry(0.022, 0.1, 4, 6), toonMat(0xb45309), { pos: [ex, 0.17, 0.42], rot: [0, 0, ex > 0 ? -1.45 : 1.45], castShadow: false });
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.72 }));
    cheek.scale.set(1.2, 0.7, 0.5);
    cheek.position.set(ex * 1.6, -0.09, 0.38);
    headGroup.add(cheek);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI), eyeDark);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.11, 0.44);
  headGroup.add(smile);

  bodyGroup.add(headGroup);
  const tag = createTextSprite("Hero", "#10b981", "#ffffff", 42);
  tag.position.set(0, 3.25, 0);
  tag.scale.set(1.35, 0.42, 1);
  tag.visible = false; // Clean Nintendo view: never block the hero with a floating "Hero" pill!
  bodyGroup.add(tag);

  return { root, bodyGroup, leftArm, rightArm, leftLeg, rightLeg, headGroup, eyeGroup, capTail, tag, tunicMat };
}

export function buildCartoonNpc(npcData) {
  const root = new THREE.Group();
  const [x, y, z] = npcData.position || [0, 0, -4];
  root.position.set(x, y, z);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.46, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  root.add(ring);

  const body = new THREE.Group();
  root.add(body);

  const species = npcData.species || "bear";
  const furColors = { bear: 0xd98a3c, bunny: 0xfefce8, fox: 0xf97316, panda: 0xffffff, robot: 0x94a3b8, cat: 0xfdba74 };
  const furMat = toonMat(furColors[species] || 0xd98a3c);
  const shirtMat = toonMat(npcData.shirtColor || "#ff595e");
  const accentMat = toonMat(npcData.accentColor || "#fde047");
  const darkMat = toonMat(0x1e293b);
  const pinkMat = toonMat(0xf9a8d4);
  const whiteMat = toonMat(0xffffff);

  addToonMesh(body, new THREE.CylinderGeometry(0.46, 0.58, 1.08, 18), shirtMat, { pos: [0, 0.92, 0], outline: 1.05 });
  addToonMesh(body, new THREE.TorusGeometry(0.43, 0.095, 10, 20), accentMat, { pos: [0, 1.44, 0], rot: [Math.PI / 2, 0, 0] });

  let tailGroup = null;
  if (species === "bear") {
    addToonMesh(body, new THREE.BoxGeometry(0.68, 0.72, 0.14), whiteMat, { pos: [0, 0.85, 0.48] });
    addToonMesh(body, new THREE.BoxGeometry(0.32, 0.24, 0.08), toonMat(0xfde68a), { pos: [0, 0.72, 0.55] });
  } else if (species === "bunny") {
    for (const bx of [-0.18, 0.18]) addToonMesh(body, new THREE.SphereGeometry(0.065, 8, 8), toonMat(0xfacc15), { pos: [bx, 1.12, 0.5] });
    addToonMesh(body, new THREE.SphereGeometry(0.22, 10, 10), whiteMat, { pos: [0, 0.65, -0.58] });
  } else if (species === "fox") {
    for (const bx of [-0.14, 0.14]) addToonMesh(body, new THREE.CylinderGeometry(0.08, 0.09, 0.26, 10), darkMat, { pos: [bx, 1.15, 0.52], rot: [Math.PI / 2, 0, 0] });
    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.62, -0.52);
    addToonMesh(tailGroup, new THREE.ConeGeometry(0.24, 0.88, 10), furMat, { pos: [0, 0.2, -0.22], rot: [-0.85, 0, 0] });
    addToonMesh(tailGroup, new THREE.SphereGeometry(0.16, 8, 8), whiteMat, { pos: [0, 0.48, -0.54] });
    body.add(tailGroup);
  } else if (species === "robot") {
    addToonMesh(body, new THREE.OctahedronGeometry(0.18, 0), toonMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.7 }), { pos: [0, 1.0, 0.52] });
  } else if (species === "cat") {
    addToonMesh(body, new THREE.SphereGeometry(0.11, 10, 10), toonMat(0xfacc15), { pos: [0, 1.38, 0.48] });
    tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.85, -0.62);
    addToonMesh(tailGroup, new THREE.TorusGeometry(0.32, 0.08, 8, 14, Math.PI * 1.15), furMat, { rot: [0, Math.PI / 2, 0.3] });
    body.add(tailGroup);
  }

  for (const fx of [-0.24, 0.24]) addToonMesh(body, new THREE.SphereGeometry(0.23, 12, 10), furMat, { pos: [fx, 0.2, 0.1], scale: [1, 0.68, 1.3], outline: 1.05 });

  const makeNpcArm = (xOff, prop) => {
    const p = new THREE.Group();
    p.position.set(xOff, 1.28, 0);
    addToonMesh(p, new THREE.CapsuleGeometry(0.14, 0.4, 6, 10), furMat, { pos: [0, -0.24, 0], outline: 1.06 });
    if (prop === "panda") addToonMesh(p, new THREE.CylinderGeometry(0.055, 0.06, 0.95, 8), toonMat(0x22c55e), { pos: [0, -0.35, 0.24], rot: [0.3, 0, -0.2] });
    else if (prop === "bunny") addToonMesh(p, new THREE.ConeGeometry(0.1, 0.45, 8), toonMat(0xf97316), { pos: [0, -0.45, 0.2], rot: [1.2, 0, 0] });
    else if (prop === "cat") addToonMesh(p, new THREE.BoxGeometry(0.34, 0.42, 0.1), toonMat(0x6366f1), { pos: [0, -0.42, 0.22], rot: [0.3, 0.2, 0] });
    return p;
  };
  const leftArm = makeNpcArm(-0.59, species);
  const rightArm = makeNpcArm(0.59, null);
  body.add(leftArm, rightArm);

  const head = new THREE.Group();
  head.position.set(0, 1.98, 0);
  const headGeo = species === "robot" ? new THREE.BoxGeometry(0.92, 0.82, 0.82) : new THREE.SphereGeometry(0.56, 20, 18);
  addToonMesh(head, headGeo, furMat, { outline: 1.045 });

  if (species === "bear") {
    for (const ex of [-0.4, 0.4]) {
      addToonMesh(head, new THREE.SphereGeometry(0.21, 12, 10), furMat, { pos: [ex, 0.44, 0], outline: 1.06 });
      addToonMesh(head, new THREE.SphereGeometry(0.11, 10, 8), pinkMat, { pos: [ex, 0.44, 0.11] });
    }
    addToonMesh(head, new THREE.CylinderGeometry(0.36, 0.34, 0.26, 16), whiteMat, { pos: [0, 0.58, 0], outline: 1.05 });
    for (const [cx, cz] of [[0, 0], [0.22, 0.1], [-0.22, 0.1], [0, -0.18]]) addToonMesh(head, new THREE.SphereGeometry(0.24, 12, 10), whiteMat, { pos: [cx, 0.82, cz] });
  } else if (species === "bunny") {
    for (const ex of [-0.22, 0.22]) {
      addToonMesh(head, new THREE.CapsuleGeometry(0.13, 0.56, 6, 10), furMat, { pos: [ex, 0.72, 0], rot: [0, 0, ex > 0 ? -0.18 : 0.18], outline: 1.06 });
      addToonMesh(head, new THREE.CapsuleGeometry(0.07, 0.42, 4, 8), pinkMat, { pos: [ex, 0.72, 0.08], rot: [0, 0, ex > 0 ? -0.18 : 0.18] });
    }
  } else if (species === "robot") {
    addToonMesh(head, new THREE.BoxGeometry(0.74, 0.44, 0.1), darkMat, { pos: [0, 0.04, 0.41] });
    addToonMesh(head, new THREE.CylinderGeometry(0.035, 0.035, 0.38, 8), darkMat, { pos: [0, 0.58, 0] });
    addToonMesh(head, new THREE.SphereGeometry(0.13, 10, 10), toonMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.8 }), { pos: [0, 0.82, 0] });
  } else if (species === "fox") {
    for (const ex of [-0.32, 0.32]) {
      addToonMesh(head, new THREE.ConeGeometry(0.22, 0.48, 6), furMat, { pos: [ex, 0.56, 0], rot: [0, 0, ex > 0 ? -0.28 : 0.28], outline: 1.06 });
      addToonMesh(head, new THREE.ConeGeometry(0.11, 0.3, 6), whiteMat, { pos: [ex, 0.54, 0.07], rot: [0, 0, ex > 0 ? -0.28 : 0.28] });
    }
    addToonMesh(head, new THREE.CylinderGeometry(0.58, 0.62, 0.08, 18), toonMat(0xd4a373), { pos: [0, 0.5, 0] });
    addToonMesh(head, new THREE.CylinderGeometry(0.32, 0.38, 0.34, 16), toonMat(0xbc8a5f), { pos: [0, 0.68, 0] });
  } else if (species === "cat") {
    for (const ex of [-0.32, 0.32]) {
      addToonMesh(head, new THREE.ConeGeometry(0.2, 0.42, 6), furMat, { pos: [ex, 0.54, 0], rot: [0, 0, ex > 0 ? -0.26 : 0.26], outline: 1.06 });
      addToonMesh(head, new THREE.ConeGeometry(0.1, 0.26, 6), pinkMat, { pos: [ex, 0.52, 0.07], rot: [0, 0, ex > 0 ? -0.26 : 0.26] });
    }
    for (const side of [-1, 1]) {
      for (const wy of [-0.06, -0.14]) {
        addToonMesh(head, new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6), darkMat, {
          pos: [side * 0.42, wy, 0.42],
          rot: [0, 0, Math.PI / 2 + side * (wy === -0.06 ? -0.15 : 0.15)],
          castShadow: false,
        });
      }
    }
  } else {
    for (const ex of [-0.4, 0.4]) addToonMesh(head, new THREE.SphereGeometry(0.21, 12, 10), darkMat, { pos: [ex, 0.46, 0] });
  }

  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeGroup = new THREE.Group();
  head.add(eyeGroup);
  for (const ex of [-0.2, 0.2]) {
    if (species === "panda") addToonMesh(head, new THREE.SphereGeometry(0.15, 10, 10), darkMat, { pos: [ex, 0.06, 0.45], scale: [1.1, 1.25, 0.6], castShadow: false });
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 12, 10),
      species === "robot" ? new THREE.MeshBasicMaterial({ color: 0x38bdf8 }) : new THREE.MeshBasicMaterial({ color: 0x111827 })
    );
    eye.scale.set(0.9, 1.18, 0.65);
    eye.position.set(ex, 0.07, 0.51);
    eyeGroup.add(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), shineMat);
    shine.position.set(ex + 0.025, 0.11, 0.56);
    eyeGroup.add(shine);
  }
  if (species !== "robot") {
    addToonMesh(head, new THREE.SphereGeometry(0.2, 12, 10), toonMat(0xfff1e6), { pos: [0, -0.1, 0.49], scale: [1.22, 0.86, 0.8], castShadow: false });
    addToonMesh(head, new THREE.SphereGeometry(0.065, 8, 8), darkMat, { pos: [0, -0.04, 0.64], castShadow: false });
  }

  // Animated Talking Mouth Mesh (opens & closes rhythmically while NPC speaks!)
  const mouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshBasicMaterial({ color: species === "robot" ? 0x38bdf8 : 0xf43f5e })
  );
  mouth.scale.set(1.3, 0.25, 0.5);
  mouth.position.set(0, -0.17, species === "robot" ? 0.48 : 0.6);
  head.add(mouth);

  body.add(head);

  const nameSprite = createTextSprite(`${npcData.name}`, "#ffffff", "#1c2541", 40);
  nameSprite.position.set(0, 2.85, 0);
  nameSprite.scale.set(1.75, 0.48, 1);
  body.add(nameSprite);

  const talkIndicator = createTextSprite("💬 Talk!", "#fef08a", "#78350f", 44);
  talkIndicator.position.set(0, 3.45, 0);
  talkIndicator.scale.set(1.3, 0.38, 1);
  talkIndicator.visible = false;
  body.add(talkIndicator);

  return {
    data: npcData,
    root,
    body,
    head,
    eyeGroup,
    mouth,
    tailGroup,
    leftArm,
    rightArm,
    ring,
    talkIndicator,
    speechBubble: null,
    emotion: "idle",
    emotionTimer: 0,
    isTalking: false,
    blinkTimer: 2.0 + Math.random() * 2.5,
    lookTarget: null,
  };
}

/**
 * 3D Wearable Hero Accessories (Hats & Back Props) that snap cleanly onto any KayKit Adventurer GLB!
 * Supported hats: "none" | "crown" | "wizard" | "ears" | "halo"
 * Supported backProps: "none" | "cape" | "wings" | "backpack" | "magic_key"
 */
export function buildHeroAccessoryGroup(style = {}) {
  const group = new THREE.Group();
  group.userData.keepVisible = true;
  const hat = style.hat || "none";
  const backProp = style.backProp || "none";
  const accentHex = style.tunicColor || "#10b981";
  const animRefs = { group, wings: null, magicKey: null, cape: null, halo: null };

  // --- HEADWEAR (Mounted cleanly above KayKit ~2.15m character head!) ---
  if (hat === "crown") {
    const crown = new THREE.Group();
    crown.position.set(0, 2.22, 0.02);
    const gold = toonMat(0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.25, metalness: 0.5, roughness: 0.25 });
    addToonMesh(crown, new THREE.CylinderGeometry(0.28, 0.24, 0.16, 12), gold, { pos: [0, 0, 0] });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addToonMesh(crown, new THREE.ConeGeometry(0.065, 0.2, 5), gold, { pos: [Math.cos(a) * 0.24, 0.14, Math.sin(a) * 0.24] });
    }
    addToonMesh(crown, new THREE.OctahedronGeometry(0.075, 0), toonMat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.6 }), { pos: [0, 0.04, 0.27] });
    group.add(crown);
  } else if (hat === "wizard") {
    const wiz = new THREE.Group();
    wiz.position.set(0, 2.18, -0.02);
    const hatMat = toonMat(0x6d28d9, { roughness: 0.6 });
    const bandMat = toonMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.35 });
    addToonMesh(wiz, new THREE.CylinderGeometry(0.54, 0.56, 0.06, 18), hatMat, { pos: [0, 0, 0] });
    addToonMesh(wiz, new THREE.CylinderGeometry(0.29, 0.31, 0.11, 14), bandMat, { pos: [0, 0.08, 0] });
    addToonMesh(wiz, new THREE.ConeGeometry(0.32, 0.72, 14), hatMat, { pos: [0, 0.44, -0.04], rot: [-0.22, 0, 0] });
    addToonMesh(wiz, new THREE.OctahedronGeometry(0.09, 0), bandMat, { pos: [0, 0.78, -0.14] });
    group.add(wiz);
  } else if (hat === "ears") {
    const ears = new THREE.Group();
    ears.position.set(0, 2.2, 0.02);
    const fur = toonMat(0xfffbeb);
    const pink = toonMat(0xf9a8d4);
    for (const side of [-1, 1]) {
      addToonMesh(ears, new THREE.CapsuleGeometry(0.09, 0.44, 6, 10), fur, { pos: [side * 0.2, 0.24, 0], rot: [0, 0, side * -0.18] });
      addToonMesh(ears, new THREE.CapsuleGeometry(0.048, 0.32, 4, 8), pink, { pos: [side * 0.2, 0.24, 0.055], rot: [0, 0, side * -0.18] });
    }
    group.add(ears);
  } else if (hat === "halo") {
    const halo = addToonMesh(
      group,
      new THREE.TorusGeometry(0.34, 0.042, 8, 24),
      toonMat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 0.85 }),
      { pos: [0, 2.48, 0], rot: [Math.PI / 2, 0, 0], castShadow: false }
    );
    animRefs.halo = halo;
  }

  // --- BACK PROPS (Cape / Animated Fairy Wings / School Backpack / ORT Glowing Magic Key!) ---
  if (backProp === "cape") {
    const cape = new THREE.Group();
    cape.position.set(0, 1.56, -0.28);
    const capeMat = toonMat(accentHex, { side: THREE.DoubleSide, roughness: 0.7 });
    addToonMesh(cape, new THREE.BoxGeometry(0.76, 1.05, 0.06), capeMat, { pos: [0, -0.48, -0.08], rot: [0.22, 0, 0] });
    addToonMesh(cape, new THREE.BoxGeometry(0.78, 0.1, 0.07), toonMat(0xfacc15), { pos: [0, -0.96, -0.19], rot: [0.22, 0, 0] });
    group.add(cape);
    animRefs.cape = cape;
  } else if (backProp === "wings") {
    const wings = new THREE.Group();
    wings.position.set(0, 1.42, -0.26);
    const wMat = toonMat(0xbae6fd, { emissive: 0x38bdf8, emissiveIntensity: 0.45, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    const lw = new THREE.Group();
    lw.position.set(-0.14, 0, 0);
    addToonMesh(lw, new THREE.SphereGeometry(0.45, 10, 8), wMat, { pos: [-0.38, 0.18, -0.06], scale: [1.35, 0.65, 0.14], rot: [0, 0, 0.35], castShadow: false });
    addToonMesh(lw, new THREE.SphereGeometry(0.3, 10, 8), wMat, { pos: [-0.26, -0.22, -0.05], scale: [1.1, 0.55, 0.14], rot: [0, 0, -0.35], castShadow: false });
    const rw = new THREE.Group();
    rw.position.set(0.14, 0, 0);
    addToonMesh(rw, new THREE.SphereGeometry(0.45, 10, 8), wMat, { pos: [0.38, 0.18, -0.06], scale: [1.35, 0.65, 0.14], rot: [0, 0, -0.35], castShadow: false });
    addToonMesh(rw, new THREE.SphereGeometry(0.3, 10, 8), wMat, { pos: [0.26, -0.22, -0.05], scale: [1.1, 0.55, 0.14], rot: [0, 0, 0.35], castShadow: false });
    wings.add(lw, rw);
    group.add(wings);
    animRefs.wings = { lw, rw };
  } else if (backProp === "backpack") {
    const pack = new THREE.Group();
    pack.position.set(0, 1.24, -0.34);
    addToonMesh(pack, new THREE.BoxGeometry(0.56, 0.66, 0.3), toonMat(0xef4444), { pos: [0, 0, 0] });
    addToonMesh(pack, new THREE.BoxGeometry(0.44, 0.28, 0.12), toonMat(0xfacc15), { pos: [0, -0.14, -0.16] });
    addToonMesh(pack, new THREE.BoxGeometry(0.52, 0.14, 0.32), toonMat(0x2563eb), { pos: [0, 0.3, 0] });
    group.add(pack);
  } else if (backProp === "magic_key") {
    // Oxford Reading Tree Iconic Glowing Golden Magic Key floating behind the Hero!
    const key = new THREE.Group();
    key.position.set(0.18, 1.48, -0.44);
    key.rotation.z = -0.48;
    const gold = toonMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.72, metalness: 0.55, roughness: 0.2 });
    addToonMesh(key, new THREE.TorusGeometry(0.24, 0.055, 8, 20), gold, { pos: [0, 0.38, 0] });
    addToonMesh(key, new THREE.CylinderGeometry(0.052, 0.052, 0.74, 10), gold, { pos: [0, -0.16, 0] });
    addToonMesh(key, new THREE.BoxGeometry(0.22, 0.09, 0.07), gold, { pos: [0.12, -0.34, 0] });
    addToonMesh(key, new THREE.BoxGeometry(0.16, 0.08, 0.07), gold, { pos: [0.09, -0.48, 0] });
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.24 })
    );
    aura.position.set(0, 0.38, 0);
    key.add(aura);
    group.add(key);
    animRefs.magicKey = key;
  }

  return animRefs;
}

/**
 * Living 3D Companion Pet following the Hero at heel!
 * Types: "floppy" (ORT Golden Dog!), "cat" (Orange Tabby), "dragon" (Mini Emerald Dragon), "owl" (Snowy Owl)
 */
export function buildCompanionPet(petType = "floppy", petName = "Floppy") {
  if (!petType || petType === "none") return null;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  let tail = null;
  let leftWing = null;
  let rightWing = null;
  const legs = [];
  let isFlying = false;

  const darkEye = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const whiteShine = new THREE.MeshBasicMaterial({ color: 0xffffff });

  if (petType === "floppy") {
    // Oxford Reading Tree Iconic Golden Dog — Floppy!
    const fur = toonMat(0xf59e0b);
    const earFur = toonMat(0xd97706);
    const belly = toonMat(0xfef3c7);
    const collar = toonMat(0xef4444);
    const goldTag = toonMat(0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.3 });

    addToonMesh(body, new THREE.SphereGeometry(0.42, 14, 12), fur, { pos: [0, 0.56, 0], scale: [0.9, 0.85, 1.38] });
    addToonMesh(body, new THREE.SphereGeometry(0.28, 12, 10), belly, { pos: [0, 0.48, 0.14], scale: [0.85, 0.72, 1.1] });
    addToonMesh(body, new THREE.TorusGeometry(0.26, 0.055, 8, 16), collar, { pos: [0, 0.74, 0.38], rot: [Math.PI / 2 - 0.35, 0, 0] });
    addToonMesh(body, new THREE.SphereGeometry(0.068, 8, 8), goldTag, { pos: [0, 0.62, 0.62] });

    // Cute Head + Long Floppy Ears + Wet Nose + Happy Pink Tongue!
    const head = new THREE.Group();
    head.position.set(0, 0.94, 0.48);
    addToonMesh(head, new THREE.SphereGeometry(0.32, 14, 12), fur, { scale: [1.0, 0.95, 1.05] });
    addToonMesh(head, new THREE.SphereGeometry(0.16, 12, 10), belly, { pos: [0, -0.06, 0.28], scale: [1.15, 0.82, 0.95] });
    addToonMesh(head, new THREE.SphereGeometry(0.065, 8, 8), toonMat(0x1f2937), { pos: [0, -0.01, 0.41] });
    addToonMesh(head, new THREE.SphereGeometry(0.055, 8, 8), toonMat(0xfb7185), { pos: [0, -0.15, 0.33], scale: [0.9, 1.35, 0.4] });
    for (const side of [-1, 1]) {
      // Floppy drooping ears!
      addToonMesh(head, new THREE.CapsuleGeometry(0.095, 0.28, 6, 8), earFur, { pos: [side * 0.3, -0.04, -0.02], rot: [0.1, 0, side * 0.28] });
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkEye);
      e.position.set(side * 0.12, 0.06, 0.27);
      head.add(e);
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), whiteShine);
      s.position.set(side * 0.12 + 0.015, 0.085, 0.31);
      head.add(s);
    }
    body.add(head);

    // 4 Bouncing Legs
    for (const [lx, lz] of [[-0.2, 0.28], [0.2, 0.28], [-0.2, -0.28], [0.2, -0.28]]) {
      const leg = new THREE.Group();
      leg.position.set(lx, 0.36, lz);
      addToonMesh(leg, new THREE.CylinderGeometry(0.085, 0.075, 0.36, 8), fur, { pos: [0, -0.18, 0] });
      body.add(leg);
      legs.push(leg);
    }

    // Wagging Golden Tail
    tail = new THREE.Group();
    tail.position.set(0, 0.66, -0.52);
    addToonMesh(tail, new THREE.CapsuleGeometry(0.065, 0.36, 6, 8), earFur, { pos: [0, 0.16, -0.1], rot: [-0.65, 0, 0] });
    body.add(tail);
  } else if (petType === "cat") {
    const fur = toonMat(0xfb923c);
    const cream = toonMat(0xfffbeb);
    const pink = toonMat(0xf9a8d4);
    addToonMesh(body, new THREE.SphereGeometry(0.36, 14, 12), fur, { pos: [0, 0.48, 0], scale: [0.88, 0.85, 1.3] });
    addToonMesh(body, new THREE.TorusGeometry(0.22, 0.045, 8, 16), toonMat(0xef4444), { pos: [0, 0.66, 0.3], rot: [Math.PI / 2 - 0.2, 0, 0] });
    addToonMesh(body, new THREE.SphereGeometry(0.06, 8, 8), toonMat(0xfacc15), { pos: [0, 0.57, 0.5] });

    const head = new THREE.Group();
    head.position.set(0, 0.84, 0.38);
    addToonMesh(head, new THREE.SphereGeometry(0.28, 14, 12), fur);
    addToonMesh(head, new THREE.SphereGeometry(0.11, 10, 8), cream, { pos: [0, -0.08, 0.22], scale: [1.3, 0.8, 0.8] });
    addToonMesh(head, new THREE.SphereGeometry(0.04, 6, 6), pink, { pos: [0, -0.04, 0.3] });
    for (const side of [-1, 1]) {
      addToonMesh(head, new THREE.ConeGeometry(0.1, 0.22, 5), fur, { pos: [side * 0.18, 0.26, 0], rot: [0, 0, side * -0.25] });
      addToonMesh(head, new THREE.ConeGeometry(0.055, 0.13, 5), pink, { pos: [side * 0.18, 0.25, 0.04], rot: [0, 0, side * -0.25] });
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), darkEye);
      e.position.set(side * 0.11, 0.05, 0.24);
      head.add(e);
    }
    body.add(head);

    for (const [lx, lz] of [[-0.17, 0.22], [0.17, 0.22], [-0.17, -0.22], [0.17, -0.22]]) {
      const leg = new THREE.Group();
      leg.position.set(lx, 0.32, lz);
      addToonMesh(leg, new THREE.CylinderGeometry(0.07, 0.065, 0.32, 8), cream, { pos: [0, -0.16, 0] });
      body.add(leg);
      legs.push(leg);
    }
    tail = new THREE.Group();
    tail.position.set(0, 0.56, -0.44);
    addToonMesh(tail, new THREE.TorusGeometry(0.24, 0.055, 8, 14, Math.PI * 1.1), fur, { pos: [0, 0.18, -0.06], rot: [0, Math.PI / 2, 0.35] });
    body.add(tail);
  } else if (petType === "dragon") {
    isFlying = true;
    const scaleMat = toonMat(0x10b981);
    const belly = toonMat(0xfef08a);
    const wingMat = toonMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.35, side: THREE.DoubleSide });
    addToonMesh(body, new THREE.SphereGeometry(0.36, 14, 12), scaleMat, { pos: [0, 0.5, 0], scale: [0.95, 0.9, 1.35] });
    addToonMesh(body, new THREE.SphereGeometry(0.24, 10, 10), belly, { pos: [0, 0.42, 0.14], scale: [0.9, 0.8, 1.05] });
    addToonMesh(body, new THREE.SphereGeometry(0.26, 14, 12), scaleMat, { pos: [0, 0.84, 0.38] });
    for (const side of [-1, 1]) {
      addToonMesh(body, new THREE.ConeGeometry(0.055, 0.22, 6), toonMat(0xfacc15), { pos: [side * 0.14, 1.1, 0.34], rot: [-0.25, 0, side * -0.25] });
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      e.position.set(side * 0.11, 0.88, 0.6);
      body.add(e);
    }
    leftWing = new THREE.Group();
    leftWing.position.set(-0.28, 0.68, 0.04);
    addToonMesh(leftWing, new THREE.BoxGeometry(0.62, 0.05, 0.38), wingMat, { pos: [-0.3, 0, 0] });
    rightWing = new THREE.Group();
    rightWing.position.set(0.28, 0.68, 0.04);
    addToonMesh(rightWing, new THREE.BoxGeometry(0.62, 0.05, 0.38), wingMat, { pos: [0.3, 0, 0] });
    body.add(leftWing, rightWing);
    tail = new THREE.Group();
    tail.position.set(0, 0.48, -0.48);
    addToonMesh(tail, new THREE.ConeGeometry(0.11, 0.55, 8), scaleMat, { pos: [0, -0.05, -0.24], rot: [-Math.PI / 2, 0, 0] });
    addToonMesh(tail, new THREE.SphereGeometry(0.09, 8, 8), toonMat(0xf97316, { emissive: 0xf97316, emissiveIntensity: 0.85 }), { pos: [0, -0.05, -0.54] });
    body.add(tail);
  } else {
    // Snowy Magic Owl!
    isFlying = true;
    const white = toonMat(0xf8fafc);
    const wingCol = toonMat(0xe2e8f0);
    addToonMesh(body, new THREE.SphereGeometry(0.34, 14, 12), white, { pos: [0, 0.55, 0], scale: [0.95, 1.18, 0.92] });
    addToonMesh(body, new THREE.TorusGeometry(0.24, 0.055, 8, 16), toonMat(0x7c3aed), { pos: [0, 0.72, 0], rot: [Math.PI / 2, 0, 0] });
    addToonMesh(body, new THREE.ConeGeometry(0.075, 0.16, 6), toonMat(0xf59e0b), { pos: [0, 0.78, 0.34], rot: [Math.PI / 2, 0, 0] });
    for (const side of [-1, 1]) {
      addToonMesh(body, new THREE.SphereGeometry(0.085, 10, 8), toonMat(0xfacc15), { pos: [side * 0.13, 0.86, 0.28], castShadow: false });
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), darkEye);
      p.position.set(side * 0.13, 0.86, 0.35);
      body.add(p);
    }
    leftWing = new THREE.Group();
    leftWing.position.set(-0.3, 0.62, 0);
    addToonMesh(leftWing, new THREE.SphereGeometry(0.28, 10, 8), wingCol, { pos: [-0.2, 0, 0], scale: [1.35, 0.28, 0.8] });
    rightWing = new THREE.Group();
    rightWing.position.set(0.3, 0.62, 0);
    addToonMesh(rightWing, new THREE.SphereGeometry(0.28, 10, 8), wingCol, { pos: [0.2, 0, 0], scale: [1.35, 0.28, 0.8] });
    body.add(leftWing, rightWing);
  }

  const labelSprite = createTextSprite(`🐾 ${petName || "Floppy"}`, "#fef9c3", "#78350f", 34);
  labelSprite.position.set(0, isFlying ? 1.55 : 1.52, 0);
  labelSprite.scale.set(1.35, 0.36, 1);
  body.add(labelSprite);

  return {
    root,
    body,
    tail,
    leftWing,
    rightWing,
    legs,
    labelSprite,
    isFlying,
    petType,
    petName: petName || "Floppy",
    cheerTimer: 0,
  };
}
