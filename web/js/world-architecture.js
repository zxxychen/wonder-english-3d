/**
 * Handcrafted Nintendo-Style Architecture, Landmarks, and Living Animated Theme Setpieces
 * Covers: Market Village + Cafe + Bakery, Animated Zoo Safari (Elephant, Giraffe, Lion, Monkey),
 * Animated Dino Valley (Brontosaurus, Baby Triceratops, Hatching Egg, Volcano),
 * Half-Timbered Hateno Cottage + Well + Campfire, Mario Galaxy Space Observatory, Rainbow Picnic Park.
 */

import * as THREE from "three";
import {
  getChalkboardSignTexture,
  getCheckeredClothTexture,
  getCobbleTexture,
  getHalfTimberWallTexture,
  getShingleTexture,
  getVolcanoRockTexture,
  getWoodPlankTexture,
} from "./textures.js";
import { TOON_GRADIENT, addToonMesh, toonMat } from "./world-terrain.js";

export function createTextSprite(text, bgColor = "#ffffff", textColor = "#1c2541", fontSize = 42) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(16, 18, 480, 104, 52);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#241b35";
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = `900 ${fontSize}px "Nunito", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
  sprite.scale.set(1.85, 0.5, 1);
  return sprite;
}

export function createStylizedTree(x, z, scale = 1, leafColor = 0x22c55e, pine = false) {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: getWoodPlankTexture("#8d5524", 1, 2), roughness: 0.85 });
  addToonMesh(group, new THREE.CylinderGeometry(0.24, 0.46, 2.2, 12), woodMat, { pos: [0, 1.1, 0] });

  if (pine) {
    addToonMesh(group, new THREE.ConeGeometry(1.75, 2.3, 8), toonMat(0x15803d), { pos: [0, 2.3, 0] });
    addToonMesh(group, new THREE.ConeGeometry(1.32, 2.0, 8), toonMat(0x22c55e), { pos: [0, 3.45, 0] });
    addToonMesh(group, new THREE.ConeGeometry(0.86, 1.6, 8), toonMat(0x4ade80), { pos: [0, 4.45, 0] });
  } else {
    const canopyMat = toonMat(leafColor);
    const hiMat = toonMat(0x4ade80);
    for (const [bx, by, bz, r, m] of [
      [0, 2.6, 0, 1.4, canopyMat],
      [0.92, 2.2, 0.35, 0.96, canopyMat],
      [-0.88, 2.25, -0.25, 0.98, canopyMat],
      [0.12, 3.45, -0.1, 1.05, hiMat],
      [-0.32, 3.0, 0.7, 0.78, hiMat],
    ]) {
      addToonMesh(group, new THREE.SphereGeometry(r, 14, 12), m, { pos: [bx, by, bz] });
    }
    const fruitMat = toonMat(0xf43f5e);
    for (const [fx, fy, fz] of [[0.9, 2.35, 1.05], [-0.8, 2.55, 0.8], [0.25, 3.45, 0.85]]) {
      addToonMesh(group, new THREE.SphereGeometry(0.16, 10, 8), fruitMat, { pos: [fx, fy, fz] });
    }
  }
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  return group;
}

export function createCloud(x, y, z) {
  const group = new THREE.Group();
  const mat = toonMat(0xffffff);
  for (const [px, py, pz, r] of [
    [0, 0, 0, 1.75], [1.45, -0.1, 0.2, 1.25], [-1.45, -0.12, -0.1, 1.18], [0.5, 0.72, -0.15, 1.08], [-0.55, 0.56, 0.25, 0.98],
  ]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
    m.position.set(px, py, pz);
    group.add(m);
  }
  group.position.set(x, y, z);
  return group;
}

export function createFlowerPatch(x, z) {
  const group = new THREE.Group();
  const colors = [0xfef08a, 0xf472b6, 0x60a5fa, 0xffffff];
  const stemMat = toonMat(0x16a34a);
  for (let i = 0; i < 4; i++) {
    const fx = Math.sin(x + i * 2.1) * 0.5;
    const fz = Math.cos(z + i * 1.7) * 0.5;
    addToonMesh(group, new THREE.CylinderGeometry(0.03, 0.03, 0.28, 6), stemMat, { pos: [fx, 0.14, fz], castShadow: false });
    addToonMesh(group, new THREE.SphereGeometry(0.14, 8, 8), toonMat(colors[(i + Math.abs(Math.round(x))) % colors.length]), {
      pos: [fx, 0.28, fz],
      scale: [1, 0.42, 1],
      castShadow: false,
    });
    addToonMesh(group, new THREE.SphereGeometry(0.055, 6, 6), toonMat(0xf59e0b), { pos: [fx, 0.32, fz], castShadow: false });
  }
  group.position.set(x, 0, z);
  return group;
}

export function createButterfly(x, y, z, color = 0xf472b6) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const lw = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  lw.position.x = -0.14;
  const rw = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  rw.position.x = 0.14;
  g.add(lw, rw);
  return { group: g, lw, rw, baseX: x, baseY: y, baseZ: z, phase: Math.random() * 6.28 };
}

export function createStreetLamp(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const iron = toonMat(0x334155);
  addToonMesh(g, new THREE.CylinderGeometry(0.16, 0.24, 0.35, 10), iron, { pos: [0, 0.18, 0] });
  addToonMesh(g, new THREE.CylinderGeometry(0.07, 0.1, 3.2, 10), iron, { pos: [0, 1.7, 0] });
  addToonMesh(g, new THREE.BoxGeometry(0.65, 0.08, 0.08), iron, { pos: [0.3, 3.25, 0] });
  addToonMesh(g, new THREE.ConeGeometry(0.28, 0.22, 6), iron, { pos: [0.58, 3.16, 0] });
  const bulb = addToonMesh(
    g,
    new THREE.SphereGeometry(0.2, 10, 8),
    toonMat(0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.85 }),
    { pos: [0.58, 2.94, 0], castShadow: false }
  );
  return { group: g, bulb };
}

export function createParkBench(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = new THREE.MeshStandardMaterial({ map: getWoodPlankTexture("#b4652a", 2, 1), roughness: 0.8 });
  const iron = toonMat(0x334155, { metalness: 0.35, roughness: 0.55 });
  addToonMesh(g, new THREE.BoxGeometry(1.9, 0.12, 0.56), wood, { pos: [0, 0.55, 0] });
  addToonMesh(g, new THREE.BoxGeometry(1.9, 0.48, 0.1), wood, { pos: [0, 0.88, -0.24], rot: [-0.15, 0, 0] });
  for (const lx of [-0.78, 0.78]) {
    addToonMesh(g, new THREE.BoxGeometry(0.1, 0.55, 0.5), iron, { pos: [lx, 0.28, 0] });
  }
  return g;
}

export function createWindmillTower(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const wallMat = new THREE.MeshStandardMaterial({ map: getCobbleTexture(3), roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ map: getShingleTexture("#dc2626", 3, 2), roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ map: getWoodPlankTexture("#9a5b25", 1, 2), roughness: 0.82 });

  addToonMesh(g, new THREE.CylinderGeometry(1.75, 2.5, 6.6, 16), wallMat, { pos: [0, 3.3, 0], outline: 1.025 });
  // Timber balcony ring mid-way up
  addToonMesh(g, new THREE.CylinderGeometry(2.35, 2.35, 0.18, 16), woodMat, { pos: [0, 3.6, 0] });
  addToonMesh(g, new THREE.TorusGeometry(2.25, 0.06, 6, 16), woodMat, { pos: [0, 4.2, 0], rot: [Math.PI / 2, 0, 0] });
  addToonMesh(g, new THREE.ConeGeometry(2.45, 2.6, 16), roofMat, { pos: [0, 7.85, 0], outline: 1.025 });
  // Golden weathervane finial
  addToonMesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), toonMat(0xfacc15), { pos: [0, 9.45, 0] });
  addToonMesh(g, new THREE.OctahedronGeometry(0.2, 0), toonMat(0xfacc15), { pos: [0, 9.9, 0] });

  addToonMesh(g, new THREE.BoxGeometry(1.15, 1.75, 0.3), woodMat, { pos: [0, 0.88, 2.35] });
  const win = addToonMesh(
    g,
    new THREE.BoxGeometry(0.88, 0.88, 0.2),
    toonMat(0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.6 }),
    { pos: [0, 4.15, 1.95], castShadow: false }
  );

  const hub = new THREE.Group();
  hub.position.set(0, 5.85, 2.02);
  addToonMesh(hub, new THREE.CylinderGeometry(0.3, 0.3, 0.48, 12), woodMat, { rot: [Math.PI / 2, 0, 0] });
  const sailMat = toonMat(0xfffbeb);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    addToonMesh(blade, new THREE.BoxGeometry(0.18, 4.1, 0.1), woodMat, { pos: [0, 2.05, 0.1] });
    addToonMesh(blade, new THREE.BoxGeometry(0.98, 3.0, 0.05), sailMat, { pos: [0.54, 2.35, 0.14] });
    hub.add(blade);
  }
  g.add(hub);
  return { group: g, hub, windowBulb: win };
}

export function createCentralFountain(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const stoneMat = new THREE.MeshStandardMaterial({ map: getCobbleTexture(2), roughness: 0.86 });
  const waterMat = toonMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.28, roughness: 0.15 });

  addToonMesh(g, new THREE.CylinderGeometry(2.55, 2.75, 0.74, 14), stoneMat, { pos: [0, 0.37, 0], outline: 1.02 });
  addToonMesh(g, new THREE.CylinderGeometry(2.28, 2.28, 0.56, 18), waterMat, { pos: [0, 0.49, 0], castShadow: false });
  addToonMesh(g, new THREE.CylinderGeometry(0.45, 0.68, 2.1, 12), stoneMat, { pos: [0, 1.15, 0] });
  addToonMesh(g, new THREE.CylinderGeometry(1.25, 0.65, 0.35, 14), stoneMat, { pos: [0, 2.0, 0] });
  addToonMesh(g, new THREE.SphereGeometry(0.35, 12, 10), toonMat(0xfacc15), { pos: [0, 2.48, 0] });

  const drops = [];
  for (let i = 0; i < 16; i++) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.85 })
    );
    g.add(drop);
    drops.push({ mesh: drop, angle: (i / 16) * Math.PI * 2, offset: (i % 4) * 0.25 });
  }
  return { group: g, drops };
}

export function createHotAirBalloon(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const basketMat = new THREE.MeshToonMaterial({ map: getWoodPlankTexture("#9a5b25", 1, 1), gradientMap: TOON_GRADIENT });
  addToonMesh(g, new THREE.BoxGeometry(1.15, 0.95, 1.15), basketMat, { pos: [0, 0, 0] });
  addToonMesh(g, new THREE.SphereGeometry(2.55, 18, 14), toonMat(0xff595e), { pos: [0, 3.9, 0], scale: [1, 1.18, 1], outline: 1.02 });
  addToonMesh(g, new THREE.TorusGeometry(2.52, 0.24, 8, 24), toonMat(0xfacc15), { pos: [0, 4.0, 0], rot: [Math.PI / 2, 0, 0] });
  addToonMesh(g, new THREE.TorusGeometry(2.15, 0.2, 8, 24), toonMat(0x38bdf8), { pos: [0, 5.05, 0], rot: [Math.PI / 2, 0, 0] });
  for (const [rx, rz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) {
    addToonMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 1.7, 6), toonMat(0x78350f), { pos: [rx, 1.3, rz] });
  }
  return { group: g, baseY: y, baseX: x };
}

export function createSkyBird(radius, y, speed, color = 0xffffff, isPterodactyl = false) {
  const g = new THREE.Group();
  const mat = toonMat(color);
  addToonMesh(g, new THREE.ConeGeometry(isPterodactyl ? 0.34 : 0.16, isPterodactyl ? 1.5 : 0.65, 8), mat, { rot: [Math.PI / 2, 0, 0] });
  const lw = addToonMesh(g, new THREE.BoxGeometry(isPterodactyl ? 1.65 : 0.68, 0.06, isPterodactyl ? 0.58 : 0.26), mat, { pos: [isPterodactyl ? -0.82 : -0.35, 0, 0] });
  const rw = addToonMesh(g, new THREE.BoxGeometry(isPterodactyl ? 1.65 : 0.68, 0.06, isPterodactyl ? 0.58 : 0.26), mat, { pos: [isPterodactyl ? 0.82 : 0.35, 0, 0] });
  return { group: g, lw, rw, radius, y, speed, phase: Math.random() * 6.28 };
}

export function createMarioPipe(x, z) {
  const group = new THREE.Group();
  addToonMesh(group, new THREE.CylinderGeometry(0.75, 0.75, 1.6, 22), toonMat(0x22c55e), { pos: [0, 0.8, 0], outline: 1.04 });
  addToonMesh(group, new THREE.CylinderGeometry(0.92, 0.92, 0.48, 22), toonMat(0x16a34a), { pos: [0, 1.68, 0], outline: 1.04 });
  addToonMesh(group, new THREE.BoxGeometry(0.16, 1.4, 0.08), new THREE.MeshBasicMaterial({ color: 0x86efac }), { pos: [-0.36, 0.85, 0.66], castShadow: false });
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.66, 18), new THREE.MeshBasicMaterial({ color: 0x052e16 }));
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 1.93;
  group.add(hole);
  addToonMesh(group, new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), toonMat(0x4ade80), { pos: [0, 2.15, 0] });
  addToonMesh(group, new THREE.SphereGeometry(0.24, 12, 10), toonMat(0xfacc15), { pos: [0, 2.48, 0] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addToonMesh(group, new THREE.SphereGeometry(0.14, 8, 8), toonMat(0xfb7185), {
      pos: [Math.cos(a) * 0.25, 2.48 + Math.sin(a) * 0.14, Math.sin(a) * 0.2],
    });
  }
  group.position.set(x, 0, z);
  return group;
}

export function createBuntingLine(p1, p2) {
  const g = new THREE.Group();
  const colors = [0xef4444, 0xfacc15, 0x38bdf8, 0x22c55e, 0xf472b6];
  const steps = 9;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 3), toonMat(colors[i % colors.length]));
    flag.rotation.x = Math.PI;
    flag.position.set(
      p1[0] + (p2[0] - p1[0]) * t,
      p1[1] + (p2[1] - p1[1]) * t - Math.sin(t * Math.PI) * 0.48,
      p1[2] + (p2[2] - p1[2]) * t
    );
    g.add(flag);
  }
  return g;
}

/** Build detailed half-timbered storybook cottage (Zelda Hateno × Toad-Town). */
function createStorybookCottage(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wallMat = new THREE.MeshStandardMaterial({ map: getHalfTimberWallTexture(2, 1), roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ map: getShingleTexture("#dc2626", 3, 2), roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ map: getWoodPlankTexture("#9a5b25", 1, 1), roughness: 0.8 });

  addToonMesh(g, new THREE.BoxGeometry(4.8, 3.0, 4.0), wallMat, { pos: [0, 1.5, 0], outline: 1.025 });
  // Pitched A-frame shingled roof
  addToonMesh(g, new THREE.ConeGeometry(3.85, 2.55, 4), roofMat, { pos: [0, 4.2, 0], rot: [0, Math.PI / 4, 0], outline: 1.025 });
  // Stone chimney
  addToonMesh(g, new THREE.BoxGeometry(0.75, 2.2, 0.75), toonMat(0x94a3b8), { pos: [1.5, 4.4, -0.7] });
  // Arched wood front door + step + brass knob
  addToonMesh(g, new THREE.BoxGeometry(1.25, 1.85, 0.25), woodMat, { pos: [0, 0.95, 2.02], outline: 1.04 });
  addToonMesh(g, new THREE.BoxGeometry(1.75, 0.2, 0.75), toonMat(0x94a3b8), { pos: [0, 0.1, 2.3] });
  addToonMesh(g, new THREE.SphereGeometry(0.08, 8, 8), toonMat(0xfacc15), { pos: [0.4, 0.95, 2.18] });

  // Glowing warm windows + flower boxes
  const windows = [];
  for (const wx of [-1.55, 1.55]) {
    const win = addToonMesh(
      g,
      new THREE.BoxGeometry(0.95, 0.95, 0.16),
      toonMat(0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.58 }),
      { pos: [wx, 1.75, 2.02], castShadow: false }
    );
    windows.push(win);
    addToonMesh(g, new THREE.BoxGeometry(1.1, 0.26, 0.32), woodMat, { pos: [wx, 1.18, 2.18] });
    for (const fx of [-0.3, 0, 0.3]) {
      addToonMesh(g, new THREE.SphereGeometry(0.14, 8, 8), toonMat(fx === 0 ? 0xfacc15 : 0xf472b6), { pos: [wx + fx, 1.38, 2.2], castShadow: false });
    }
  }
  // Cute red mailbox outside cottage!
  addToonMesh(g, new THREE.CylinderGeometry(0.07, 0.08, 1.1, 8), woodMat, { pos: [2.9, 0.55, 1.8] });
  addToonMesh(g, new THREE.BoxGeometry(0.42, 0.34, 0.62), toonMat(0xef4444), { pos: [2.9, 1.2, 1.8], outline: 1.05 });

  return { group: g, windows, chimneyWorldPos: [x + 1.5, 5.6, z - 0.7] };
}

/** Build detailed Theme Props & Living Animated Creatures/Landmarks. */
export function buildThemeArchitecture(worldGroup, unit) {
  const theme = unit.theme || "market";
  const woodMat = new THREE.MeshStandardMaterial({ map: getWoodPlankTexture("#b4652a", 2, 1), roughness: 0.8 });
  const animated = {
    creatures: [], // { update(t, dt) }
    smokePuffs: [],
    lampBulbs: [],
    campfireFlame: null,
    rocketFlame: null,
    orbiters: [],
  };

  if (theme === "market") {
    // 1. Multi-stall Fruit Pavilion w/ Chalkboard Sign, Scalloped Canopy, Sculpted Fruits + Barrel
    const stall = new THREE.Group();
    stall.position.set(-4.8, 0, -7.4);
    addToonMesh(stall, new THREE.BoxGeometry(5.2, 1.18, 1.85), woodMat, { pos: [0, 0.59, 0], outline: 1.03 });
    for (const px of [-2.4, 2.4]) addToonMesh(stall, new THREE.CylinderGeometry(0.13, 0.14, 3.15, 10), woodMat, { pos: [px, 1.58, -0.7] });
    for (let i = 0; i < 6; i++) {
      const ax = -2.15 + i * 0.86;
      const col = i % 2 === 0 ? 0xef4444 : 0xfffbeb;
      addToonMesh(stall, new THREE.BoxGeometry(0.86, 0.18, 2.45), toonMat(col), { pos: [ax, 3.08, 0.05], rot: [0.24, 0, 0] });
      addToonMesh(stall, new THREE.SphereGeometry(0.38, 10, 8), toonMat(col), { pos: [ax, 2.78, 1.18], scale: [1.05, 0.65, 0.5] });
    }
    stall.add(createBuntingLine([-2.4, 2.62, 1.22], [2.4, 2.62, 1.22]));

    // Chalkboard price sign standing beside the fruit stall!
    const chalkMat = new THREE.MeshStandardMaterial({
      map: getChalkboardSignTexture("FRESH FRUIT", "APPLE  ★", "BANANA ★"),
      roughness: 0.85,
    });
    addToonMesh(stall, new THREE.BoxGeometry(1.15, 1.45, 0.12), chalkMat, { pos: [-3.35, 0.78, 0.85], rot: [-0.15, 0.35, 0], outline: 1.04 });

    // Sculpted Fruits (apples with stems & leaves + curved bananas + oranges + berries)
    const leafMat = toonMat(0x22c55e);
    for (const [fx, col] of [[-1.7, 0xef4444], [-1.2, 0xef4444], [0.7, 0xf97316], [1.2, 0xf97316], [1.8, 0xf43f5e]]) {
      addToonMesh(stall, new THREE.SphereGeometry(0.26, 12, 10), toonMat(col), { pos: [fx, 1.48, 0.15], outline: 1.06 });
      addToonMesh(stall, new THREE.SphereGeometry(0.08, 6, 6), leafMat, { pos: [fx + 0.08, 1.75, 0.15], scale: [1.4, 0.5, 0.8], castShadow: false });
    }
    // Curved yellow banana bunch!
    for (const bx of [-0.45, -0.15, 0.15]) {
      addToonMesh(stall, new THREE.TorusGeometry(0.26, 0.08, 8, 12, Math.PI * 0.85), toonMat(0xfacc15), { pos: [bx, 1.44, 0.15], rot: [0.3, 0.2, 0.4] });
    }
    worldGroup.add(stall);

    // 2. Outdoor Café Table w/ Red-White Checkered Cloth + Chairs + Teacups!
    const cafe = new THREE.Group();
    cafe.position.set(-9.5, 0, -2.5);
    const checkMat = new THREE.MeshStandardMaterial({ map: getCheckeredClothTexture("#ef4444", "#ffffff", 3), roughness: 0.78 });
    addToonMesh(cafe, new THREE.CylinderGeometry(1.05, 1.05, 0.12, 18), checkMat, { pos: [0, 0.92, 0], outline: 1.03 });
    addToonMesh(cafe, new THREE.CylinderGeometry(0.14, 0.28, 0.9, 10), woodMat, { pos: [0, 0.45, 0] });
    // Little plate + red apple on table
    addToonMesh(cafe, new THREE.CylinderGeometry(0.32, 0.26, 0.06, 14), toonMat(0xffffff), { pos: [0.2, 1.0, 0.1] });
    addToonMesh(cafe, new THREE.SphereGeometry(0.16, 10, 8), toonMat(0xef4444), { pos: [0.2, 1.16, 0.1] });
    for (const cx of [-1.45, 1.45]) {
      addToonMesh(cafe, new THREE.CylinderGeometry(0.34, 0.32, 0.55, 10), woodMat, { pos: [cx, 0.28, 0] });
    }
    worldGroup.add(cafe);

    // 3. Background Storybook Cottage + East Plaza Bakery Stand!
    const cottage = createStorybookCottage(-11.2, -10.5, 0.42);
    worldGroup.add(cottage.group);
    animated.lampBulbs.push(...cottage.windows);
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + i * 0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 }));
      worldGroup.add(puff);
      animated.smokePuffs.push({ mesh: puff, offset: i * 0.33, baseX: cottage.chimneyWorldPos[0], baseY: cottage.chimneyWorldPos[1], baseZ: cottage.chimneyWorldPos[2] });
    }

    const bakery = new THREE.Group();
    bakery.position.set(10.2, 0, -9.8);
    addToonMesh(bakery, new THREE.BoxGeometry(4.0, 1.12, 1.6), toonMat(0xfef3c7), { pos: [0, 0.56, 0], outline: 1.03 });
    for (let i = 0; i < 4; i++) addToonMesh(bakery, new THREE.BoxGeometry(1.02, 0.18, 2.1), toonMat(i % 2 === 0 ? 0x38bdf8 : 0xffffff), { pos: [-1.52 + i * 1.02, 2.85, 0], rot: [0.22, 0, 0] });
    addToonMesh(bakery, new THREE.CylinderGeometry(0.48, 0.48, 0.45, 16), toonMat(0xfda4af), { pos: [0, 1.35, 0] });
    addToonMesh(bakery, new THREE.CylinderGeometry(0.5, 0.5, 0.12, 16), toonMat(0xffffff), { pos: [0, 1.6, 0] });
    addToonMesh(bakery, new THREE.SphereGeometry(0.14, 8, 8), toonMat(0xef4444), { pos: [0, 1.72, 0] });
    worldGroup.add(bakery);
  } else if (theme === "zoo") {
    // 1. Lush Bamboo Panda Sanctuary & Wooden Safari Gate (Sculpted Clay Safari GLB animals spawn in tv-world.js!)
    for (let i = 0; i < 14; i++) {
      const bx = -9.2 + (i % 5) * 0.72;
      const bz = -8.4 - Math.floor(i / 5) * 0.78;
      const h = 4.2 + (i % 3) * 1.1;
      addToonMesh(worldGroup, new THREE.CylinderGeometry(0.12, 0.14, h, 8), toonMat(0x22c55e), { pos: [bx, h / 2, bz] });
      addToonMesh(worldGroup, new THREE.SphereGeometry(0.36, 8, 6), toonMat(0x4ade80), { pos: [bx + 0.28, h - 0.4, bz], scale: [1.6, 0.4, 0.8] });
    }
    // Safari viewing timber fence along the north clearing
    for (let fx = -7.5; fx <= -1.5; fx += 2.0) {
      addToonMesh(worldGroup, new THREE.CylinderGeometry(0.11, 0.13, 1.35, 8), woodMat, { pos: [fx, 0.68, -7.8] });
    }
    addToonMesh(worldGroup, new THREE.BoxGeometry(6.4, 0.14, 0.12), woodMat, { pos: [-4.5, 1.1, -7.8] });
    addToonMesh(worldGroup, new THREE.BoxGeometry(6.4, 0.14, 0.12), woodMat, { pos: [-4.5, 0.62, -7.8] });
  } else if (theme === "dino") {
    // 1. ANIMATED GIANT SMILING BRONTOSAURUS (Swaying Long Neck & Tail!)
    const dino = new THREE.Group();
    dino.position.set(-7.5, 0, -8.8);
    dino.rotation.y = 0.45;
    const dGreen = toonMat(0x22c55e);
    addToonMesh(dino, new THREE.SphereGeometry(1.8, 16, 14), dGreen, { pos: [0, 2.0, 0], scale: [1.0, 0.9, 1.48], outline: 1.04 });
    for (const [lx, lz] of [[-0.9, 1.0], [0.9, 1.0], [-0.9, -1.0], [0.9, -1.0]]) addToonMesh(dino, new THREE.CylinderGeometry(0.36, 0.42, 1.6, 10), dGreen, { pos: [lx, 0.8, lz], outline: 1.04 });
    const dNeck = new THREE.Group();
    dNeck.position.set(0, 2.4, 1.4);
    addToonMesh(dNeck, new THREE.CylinderGeometry(0.36, 0.58, 3.4, 12), dGreen, { pos: [0, 1.5, 0.55], rot: [0.32, 0, 0], outline: 1.04 });
    addToonMesh(dNeck, new THREE.SphereGeometry(0.7, 14, 12), dGreen, { pos: [0, 3.15, 1.15], scale: [0.95, 0.85, 1.25], outline: 1.05 });
    for (const ex of [-0.32, 0.32]) addToonMesh(dNeck, new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: 0x111827 }), { pos: [ex, 3.35, 1.7], castShadow: false });
    dino.add(dNeck);
    const dTail = new THREE.Group();
    dTail.position.set(0, 1.7, -1.8);
    addToonMesh(dTail, new THREE.ConeGeometry(0.62, 3.2, 10), dGreen, { pos: [0, -0.2, -1.4], rot: [-1.42, 0, 0] });
    dino.add(dTail);
    worldGroup.add(dino);
    animated.creatures.push({
      update: (t) => {
        dNeck.rotation.y = Math.sin(t * 1.3) * 0.25;
        dNeck.rotation.x = Math.sin(t * 2.0) * 0.08;
        dTail.rotation.y = Math.cos(t * 1.8) * 0.3;
      },
    });

    // 2. ANIMATED BABY TRICERATOPS hopping near Wobbling Hatching Egg!
    const tri = new THREE.Group();
    tri.position.set(10.5, 0, -9.2);
    const tOrange = toonMat(0xf97316);
    addToonMesh(tri, new THREE.SphereGeometry(0.85, 14, 12), tOrange, { pos: [0, 0.9, 0], scale: [1, 0.85, 1.25], outline: 1.04 });
    addToonMesh(tri, new THREE.CylinderGeometry(0.72, 0.72, 0.14, 12), toonMat(0xea580c), { pos: [0, 1.35, 0.82], rot: [Math.PI / 2 - 0.3, 0, 0] });
    addToonMesh(tri, new THREE.SphereGeometry(0.5, 12, 10), tOrange, { pos: [0, 1.15, 1.05], outline: 1.05 });
    for (const hx of [-0.24, 0, 0.24]) addToonMesh(tri, new THREE.ConeGeometry(0.08, 0.45, 6), toonMat(0xfffbeb), { pos: [hx, 1.35, 1.48], rot: [1.2, 0, 0] });
    worldGroup.add(tri);

    const hatchEgg = addToonMesh(worldGroup, new THREE.SphereGeometry(0.45, 12, 10), toonMat(0xfef3c7), { pos: [8.4, 0.5, -8.5], scale: [0.85, 1.25, 0.85], outline: 1.05 });
    animated.creatures.push({
      update: (t) => {
        tri.position.y = Math.abs(Math.sin(t * 3.1)) * 0.42;
        hatchEgg.rotation.z = Math.sin(t * 7.5) * 0.18;
      },
    });

    // 3. Multi-Tiered Erupting Volcano w/ Lava Veins + Glowing Magma Crater + Prehistoric Palm Ferns!
    const volcMat = new THREE.MeshStandardMaterial({ map: getVolcanoRockTexture(3), roughness: 0.9, flatShading: true });
    addToonMesh(worldGroup, new THREE.ConeGeometry(5.2, 7.6, 14), volcMat, { pos: [15.5, 3.8, -14.5] });
    addToonMesh(worldGroup, new THREE.CylinderGeometry(1.25, 1.45, 0.5, 14), toonMat(0xf97316, { emissive: 0xef4444, emissiveIntensity: 0.95 }), { pos: [15.5, 7.45, -14.5] });
    // Glowing lava pool & prehistoric palm ferns around Dino Valley
    addToonMesh(worldGroup, new THREE.RingGeometry(4.8, 5.6, 20), toonMat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.72, side: THREE.DoubleSide }), { pos: [15.5, 0.14, -14.5], rot: [-Math.PI / 2, 0, 0], castShadow: false });
    for (const [fx, fz] of [[-11.2, -5.5], [-9.2, 3.4], [10.6, 3.2], [14.2, -6.5]]) {
      const fern = new THREE.Group();
      fern.position.set(fx, 0, fz);
      addToonMesh(fern, new THREE.CylinderGeometry(0.18, 0.28, 2.4, 8), toonMat(0x78350f), { pos: [0, 1.2, 0] });
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        addToonMesh(fern, new THREE.ConeGeometry(0.55, 1.9, 5), toonMat(0x16a34a), { pos: [Math.cos(a) * 0.8, 2.4, Math.sin(a) * 0.8], rot: [Math.sin(a) * 1.1, a, -Math.cos(a) * 1.1] });
      }
      worldGroup.add(fern);
    }
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.65 + i * 0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65 }));
      worldGroup.add(puff);
      animated.smokePuffs.push({ mesh: puff, offset: i * 0.25, baseX: 15.5, baseY: 7.8, baseZ: -14.5 });
    }
  } else if (theme === "space") {
    // 1. Multi-Stage Launch Rocket + Gantry Tower + Flickering Blue Plasma Thruster!
    const rocket = new THREE.Group();
    rocket.position.set(-6.0, 1.0, -8.2);
    addToonMesh(rocket, new THREE.CylinderGeometry(1.05, 1.3, 4.2, 18), toonMat(0xf8fafc), { pos: [0, 2.5, 0], outline: 1.04 });
    addToonMesh(rocket, new THREE.ConeGeometry(1.08, 1.9, 18), toonMat(0xef4444), { pos: [0, 5.55, 0], outline: 1.04 });
    addToonMesh(rocket, new THREE.SphereGeometry(0.52, 12, 12), toonMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.75 }), { pos: [0, 3.2, 0.98] });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addToonMesh(rocket, new THREE.BoxGeometry(0.24, 1.4, 1.15), toonMat(0xef4444), { pos: [Math.cos(a) * 1.35, 0.85, Math.sin(a) * 1.35], rot: [0, -a, 0] });
    }
    animated.rocketFlame = addToonMesh(rocket, new THREE.ConeGeometry(0.72, 1.8, 12), toonMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.95 }), { pos: [0, -0.2, 0], rot: [Math.PI, 0, 0], castShadow: false });
    worldGroup.add(rocket);

    // 2. Orbiting Miniature Solar System (Saturn + Orbiting Moon!)
    const saturn = new THREE.Group();
    saturn.position.set(12.5, 8.2, -12.5);
    addToonMesh(saturn, new THREE.SphereGeometry(2.2, 18, 16), toonMat(0xf59e0b), { outline: 1.03 });
    addToonMesh(saturn, new THREE.TorusGeometry(3.6, 0.34, 8, 32), toonMat(0xfef08a), { rot: [1.25, 0.3, 0] });
    const moon = addToonMesh(saturn, new THREE.SphereGeometry(0.65, 12, 10), toonMat(0xe2e8f0), { pos: [4.8, 0.6, 0] });
    worldGroup.add(saturn);
    animated.orbiters.push({ group: saturn, moon });
    addToonMesh(worldGroup, new THREE.TorusGeometry(2.6, 0.22, 10, 28), toonMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.85 }), { pos: [10.0, 2.6, -7.2], rot: [0, -0.4, 0] });
  } else if (theme === "sky") {
    // Hyrule Great Sky Island (Tears of the Kingdom Golden Temple Gazebo + Giant 7-Band Rainbow Arch + Floating Sky Crystals!)
    const gazebo = new THREE.Group();
    gazebo.position.set(-4.8, 0, -7.6);
    const marble = toonMat(0xfef9c3, { roughness: 0.52 });
    const gold = toonMat(0xfacc15, { roughness: 0.3, metalness: 0.38 });
    addToonMesh(gazebo, new THREE.CylinderGeometry(3.2, 3.5, 0.42, 8), marble, { pos: [0, 0.21, 0] });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addToonMesh(gazebo, new THREE.CylinderGeometry(0.18, 0.22, 3.4, 10), marble, { pos: [Math.cos(a) * 2.5, 1.9, Math.sin(a) * 2.5] });
      addToonMesh(gazebo, new THREE.BoxGeometry(0.45, 0.22, 0.45), gold, { pos: [Math.cos(a) * 2.5, 3.65, Math.sin(a) * 2.5] });
    }
    addToonMesh(gazebo, new THREE.ConeGeometry(3.6, 1.85, 8), gold, { pos: [0, 4.65, 0] });
    addToonMesh(gazebo, new THREE.OctahedronGeometry(0.65, 0), toonMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.85 }), { pos: [0, 6.2, 0], castShadow: false });
    worldGroup.add(gazebo);

    // Giant 7-Band 3D Rainbow Arch soaring over the Sky Island Creek!
    const rainbowCols = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0x6366f1, 0xa855f7];
    const rb = new THREE.Group();
    rb.position.set(3.8, 0.2, -11.5);
    rainbowCols.forEach((col, i) => {
      addToonMesh(rb, new THREE.TorusGeometry(11.2 - i * 0.36, 0.2, 8, 40, Math.PI), toonMat(col, { emissive: col, emissiveIntensity: 0.16 }), { castShadow: false });
    });
    worldGroup.add(rb);

    // Floating Golden Zonai Sky Islands positioned cleanly within natural camera horizon!
    for (const [ix, iy, iz, rad] of [[-13.5, 5.4, -13.5, 2.5], [15.5, 5.8, -14.0, 2.7], [2.5, 6.8, -18.5, 2.9]]) {
      const isl = new THREE.Group();
      isl.position.set(ix, iy, iz);
      addToonMesh(isl, new THREE.CylinderGeometry(rad, rad * 0.35, 2.2, 7), toonMat(0x94a3b8, { flatShading: true }), { pos: [0, -1.1, 0] });
      addToonMesh(isl, new THREE.CylinderGeometry(rad * 1.05, rad, 0.45, 7), toonMat(0xf59e0b), { pos: [0, 0.15, 0] });
      worldGroup.add(isl);
      animated.creatures.push({
        update: (t) => {
          isl.position.y = iy + Math.sin(t * 0.9 + ix) * 0.55;
        },
      });
    }
  } else if (theme === "castle") {
    // 🏰 OXFORD READING TREE — THE MAGIC KEY CASTLE!
    const castle = new THREE.Group();
    castle.position.set(-5.8, 0, -9.2);
    const stone = new THREE.MeshStandardMaterial({ map: getCobbleTexture(4), color: 0xf1f5f9, roughness: 0.82 });
    const spireMat = toonMat(0x7c3aed);
    const goldMat = toonMat(0xfacc15, { emissive: 0xd97706, emissiveIntensity: 0.32, metalness: 0.45, roughness: 0.28 });
    const portalMat = toonMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.85 });

    // Central keep & arched glowing Magic Key gate
    addToonMesh(castle, new THREE.BoxGeometry(6.8, 4.6, 3.8), stone, { pos: [0, 2.3, 0] });
    addToonMesh(castle, new THREE.CylinderGeometry(1.15, 1.15, 0.35, 18), portalMat, { pos: [0, 1.65, 1.92], rot: [Math.PI / 2, 0, 0], castShadow: false });
    addToonMesh(castle, new THREE.BoxGeometry(2.3, 1.65, 0.36), portalMat, { pos: [0, 0.82, 1.92], castShadow: false });
    addToonMesh(castle, new THREE.TorusGeometry(1.3, 0.16, 8, 22, Math.PI), goldMat, { pos: [0, 1.65, 2.02] });

    // Twin fairy-tale turrets + central tall spire + fluttering royal pennants
    for (const [tx, th, rad] of [[-3.3, 6.2, 1.28], [3.3, 6.2, 1.28], [0, 7.8, 1.48]]) {
      addToonMesh(castle, new THREE.CylinderGeometry(rad * 0.92, rad, th, 14), stone, { pos: [tx, th / 2, 0] });
      addToonMesh(castle, new THREE.ConeGeometry(rad * 1.22, 2.6, 14), spireMat, { pos: [tx, th + 1.3, 0] });
      addToonMesh(castle, new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), goldMat, { pos: [tx, th + 2.9, 0] });
      addToonMesh(castle, new THREE.BoxGeometry(0.75, 0.32, 0.06), toonMat(0xf43f5e), { pos: [tx + 0.38, th + 3.2, 0] });
      const win = addToonMesh(castle, new THREE.BoxGeometry(0.55, 0.82, 0.16), toonMat(0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.75 }), { pos: [tx, th * 0.65, rad * 0.92], castShadow: false });
      animated.lampBulbs.push(win);
    }
    worldGroup.add(castle);

    // Floating Giant Spinning Golden MAGIC KEY Monument (Oxford Reading Tree Centerpiece!)
    const magicKeyPedestal = new THREE.Group();
    magicKeyPedestal.position.set(10.8, 0, -8.8);
    addToonMesh(magicKeyPedestal, new THREE.CylinderGeometry(1.5, 1.85, 0.6, 12), stone, { pos: [0, 0.3, 0] });
    addToonMesh(magicKeyPedestal, new THREE.TorusGeometry(1.55, 0.1, 8, 24), goldMat, { pos: [0, 0.62, 0], rot: [Math.PI / 2, 0, 0] });
    const bigKey = new THREE.Group();
    bigKey.position.set(0, 2.65, 0);
    addToonMesh(bigKey, new THREE.TorusGeometry(0.68, 0.15, 10, 24), goldMat, { pos: [0, 0.85, 0] });
    addToonMesh(bigKey, new THREE.CylinderGeometry(0.14, 0.14, 1.95, 12), goldMat, { pos: [0, -0.5, 0] });
    addToonMesh(bigKey, new THREE.BoxGeometry(0.58, 0.22, 0.16), goldMat, { pos: [0.32, -0.95, 0] });
    addToonMesh(bigKey, new THREE.BoxGeometry(0.42, 0.2, 0.16), goldMat, { pos: [0.24, -1.32, 0] });
    magicKeyPedestal.add(bigKey);
    const keySign = createTextSprite("🗝️ The Magic Key", "#fef9c3", "#78350f", 38);
    keySign.position.set(0, 4.65, 0);
    keySign.scale.set(2.3, 0.58, 1);
    magicKeyPedestal.add(keySign);
    worldGroup.add(magicKeyPedestal);
    animated.creatures.push({
      update: (t) => {
        bigKey.rotation.y = t * 1.4;
        bigKey.position.y = 2.65 + Math.sin(t * 2.4) * 0.32;
      },
    });
  } else if (theme === "ocean") {
    // 🐠 UNDERSEA CORAL KINGDOM!
    const coralPalette = [0xf472b6, 0xf97316, 0xa855f7, 0x38bdf8, 0xfacc15];
    // Vibrant Branching Coral Reefs around village & east plaza
    for (const [cx, cz, idx] of [[-8.6, -7.8, 0], [-4.2, -9.8, 1], [-10.8, -2.6, 2], [11.2, -9.2, 3], [14.4, -5.2, 4], [-7.5, 4.8, 0], [9.5, 4.6, 1]]) {
      const coral = new THREE.Group();
      coral.position.set(cx, 0, cz);
      const col = toonMat(coralPalette[idx % coralPalette.length], { emissive: coralPalette[idx % coralPalette.length], emissiveIntensity: 0.12 });
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2;
        const h = 1.4 + (b % 3) * 0.65;
        addToonMesh(coral, new THREE.CapsuleGeometry(0.24, h, 6, 10), col, { pos: [Math.cos(a) * 0.55, h * 0.5, Math.sin(a) * 0.55], rot: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] });
      }
      worldGroup.add(coral);
    }

    // Giant Opening Pearl Clam Shell with Glowing Pearl!
    const clam = new THREE.Group();
    clam.position.set(-5.8, 0.1, -8.2);
    const shellMat = toonMat(0xfda4af, { roughness: 0.45 });
    addToonMesh(clam, new THREE.SphereGeometry(2.1, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shellMat, { pos: [0, 1.0, 0], scale: [1.2, 0.55, 1.0] });
    const topShell = new THREE.Group();
    topShell.position.set(0, 1.05, -1.7);
    addToonMesh(topShell, new THREE.SphereGeometry(2.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellMat, { pos: [0, 0, 1.7], scale: [1.2, 0.55, 1.0] });
    clam.add(topShell);
    const pearl = addToonMesh(clam, new THREE.SphereGeometry(0.68, 16, 14), toonMat(0xffffff, { emissive: 0xbae6fd, emissiveIntensity: 0.65, roughness: 0.12 }), { pos: [0, 1.25, 0] });
    worldGroup.add(clam);

    // Animated Swimming Tropical Clownfish & Blue Tang School + Swaying Kelp + Rising Bubbles!
    const fishList = [];
    for (let i = 0; i < 8; i++) {
      const fg = new THREE.Group();
      const fCol = i % 2 === 0 ? 0xf97316 : 0x38bdf8;
      addToonMesh(fg, new THREE.SphereGeometry(0.32, 10, 8), toonMat(fCol), { scale: [0.7, 0.9, 1.55] });
      addToonMesh(fg, new THREE.ConeGeometry(0.24, 0.42, 4), toonMat(0xfef08a), { pos: [0, 0, -0.58], rot: [Math.PI / 2, 0, 0] });
      worldGroup.add(fg);
      fishList.push({ g: fg, rad: 6.5 + (i % 3) * 3.2, y: 2.8 + (i % 4) * 0.95, spd: 0.42 + (i % 3) * 0.14, phase: i * 0.85 });
    }
    const bubbles = [];
    for (let i = 0; i < 14; i++) {
      const bm = new THREE.Mesh(
        new THREE.SphereGeometry(0.14 + (i % 3) * 0.08, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 })
      );
      const bx = -10 + (i % 7) * 3.8;
      const bz = -9 + Math.floor(i / 7) * 10;
      bm.position.set(bx, 0.5 + (i % 5) * 1.4, bz);
      worldGroup.add(bm);
      bubbles.push({ m: bm, bx, bz, off: i * 0.4 });
    }
    animated.creatures.push({
      update: (t) => {
        topShell.rotation.x = -0.52 - Math.sin(t * 1.1) * 0.22;
        pearl.position.y = 1.28 + Math.sin(t * 2.2) * 0.12;
        for (const f of fishList) {
          const ang = t * f.spd + f.phase;
          f.g.position.set(Math.cos(ang) * f.rad, f.y + Math.sin(t * 2 + f.phase) * 0.35, -3 + Math.sin(ang) * f.rad * 0.72);
          f.g.rotation.y = -ang;
        }
        for (const b of bubbles) {
          b.m.position.y = 0.6 + ((t * 1.4 + b.off) % 8.5);
          b.m.position.x = b.bx + Math.sin(t * 2.4 + b.off) * 0.28;
        }
      },
    });
  } else if (theme === "school") {
    // 🏫 OXFORD READING TREE — SUNSHINE ENGLISH SCHOOL CAMPUS!
    const school = new THREE.Group();
    school.position.set(-5.8, 0, -9.2);
    const brick = toonMat(0xef4444);
    const cream = toonMat(0xfffbeb);
    const roof = new THREE.MeshStandardMaterial({ map: getShingleTexture("#2563eb", 3, 2), roughness: 0.72 });
    addToonMesh(school, new THREE.BoxGeometry(7.6, 4.0, 3.8), cream, { pos: [0, 2.0, 0] });
    addToonMesh(school, new THREE.BoxGeometry(7.8, 0.9, 4.0), brick, { pos: [0, 0.45, 0] });
    addToonMesh(school, new THREE.ConeGeometry(5.6, 2.2, 4), roof, { pos: [0, 5.1, 0], rot: [0, Math.PI / 4, 0] });
    // School Clock Tower + Golden Bell!
    addToonMesh(school, new THREE.BoxGeometry(1.7, 2.2, 1.7), cream, { pos: [0, 6.4, 0] });
    addToonMesh(school, new THREE.ConeGeometry(1.4, 1.4, 4), roof, { pos: [0, 8.2, 0], rot: [0, Math.PI / 4, 0] });
    addToonMesh(school, new THREE.CylinderGeometry(0.55, 0.55, 0.14, 16), toonMat(0xffffff), { pos: [0, 6.5, 0.88], rot: [Math.PI / 2, 0, 0] });
    const door = addToonMesh(school, new THREE.BoxGeometry(1.5, 2.2, 0.2), woodMat, { pos: [0, 1.1, 1.92] });
    const sBoard = createTextSprite("🏫 Sunshine School", "#dbeafe", "#1e3a8a", 36);
    sBoard.position.set(0, 3.45, 2.05);
    sBoard.scale.set(3.2, 0.72, 1);
    school.add(sBoard);
    for (const wx of [-2.4, 2.4]) {
      const win = addToonMesh(school, new THREE.BoxGeometry(1.15, 1.15, 0.16), toonMat(0xfef08a, { emissive: 0xfbbf24, emissiveIntensity: 0.6 }), { pos: [wx, 2.2, 1.92], castShadow: false });
      animated.lampBulbs.push(win);
    }
    worldGroup.add(school);

    // Outdoor Chalkboard Easel + Colorful Desks + Playground Slide!
    const chalk = new THREE.Group();
    chalk.position.set(-10.2, 0, -3.4);
    chalk.rotation.y = 0.45;
    addToonMesh(chalk, new THREE.BoxGeometry(2.6, 1.8, 0.16), new THREE.MeshStandardMaterial({ map: getChalkboardSignTexture("A B C · Read!", "Good Morning!"), roughness: 0.88 }), { pos: [0, 1.6, 0] });
    for (const lx of [-1.0, 1.0]) addToonMesh(chalk, new THREE.CylinderGeometry(0.08, 0.08, 1.5, 8), woodMat, { pos: [lx, 0.75, 0] });
    worldGroup.add(chalk);

    // Sunny Playground Slide in East Lawn!
    const slide = new THREE.Group();
    slide.position.set(11.4, 0, -8.8);
    addToonMesh(slide, new THREE.BoxGeometry(1.5, 2.2, 1.5), toonMat(0x3b82f6), { pos: [0, 1.1, 0] });
    addToonMesh(slide, new THREE.BoxGeometry(1.1, 0.14, 3.4), toonMat(0xfacc15), { pos: [0, 1.15, 2.1], rot: [0.64, 0, 0] });
    // Red & white giant soccer ball!
    const ball = addToonMesh(worldGroup, new THREE.SphereGeometry(0.55, 14, 12), toonMat(0xffffff), { pos: [9.8, 0.55, -5.6] });
    worldGroup.add(slide);
    animated.creatures.push({
      update: (t) => {
        ball.rotation.x = t * 1.4;
        ball.position.x = 9.8 + Math.sin(t * 1.2) * 0.45;
      },
    });
  } else {
    // Home / Park: Half-Timbered Hateno Cottage + Rainbow Arch + Wishing Well + Campfire!
    const cottage = createStorybookCottage(-6.2, -8.8, 0.18);
    worldGroup.add(cottage.group);
    animated.lampBulbs.push(...cottage.windows);
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.34 + i * 0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 }));
      worldGroup.add(puff);
      animated.smokePuffs.push({ mesh: puff, offset: i * 0.33, baseX: cottage.chimneyWorldPos[0], baseY: cottage.chimneyWorldPos[1], baseZ: cottage.chimneyWorldPos[2] });
    }

    // Giant 7-Band 3D Rainbow Arch over the Creek!
    const rainbowCols = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0x6366f1, 0xa855f7];
    const rb = new THREE.Group();
    rb.position.set(3.8, 0, -13.5);
    rainbowCols.forEach((col, i) => {
      addToonMesh(rb, new THREE.TorusGeometry(9.6 - i * 0.34, 0.18, 8, 36, Math.PI), toonMat(col), { castShadow: false });
    });
    worldGroup.add(rb);

    // Cozy Flickering Campfire + Log Benches in East Garden!
    const fire = new THREE.Group();
    fire.position.set(10.8, 0, -9.2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addToonMesh(fire, new THREE.SphereGeometry(0.24, 8, 8), toonMat(0x94a3b8), { pos: [Math.cos(a) * 0.72, 0.16, Math.sin(a) * 0.72] });
    }
    animated.campfireFlame = addToonMesh(fire, new THREE.ConeGeometry(0.48, 1.25, 8), toonMat(0xf97316, { emissive: 0xf59e0b, emissiveIntensity: 0.9 }), { pos: [0, 0.62, 0], castShadow: false });
    worldGroup.add(fire);
  }

  return animated;
}
