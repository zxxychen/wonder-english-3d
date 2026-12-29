/**
 * Sculpted Undulating Zelda-Style Open-World Terrain, Carved S-Curved Riverbed,
 * Atmospheric Rayleigh/Mie Sky, Shimmering Reflective Water, Arched Bridges & Swaying Grass
 */

import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import {
  getCobbleTexture,
  getGrassTexture,
  getMosaicPlazaTexture,
  getSpaceGroundTexture,
  getWaterTexture,
  getWoodPlankTexture,
} from "./textures.js";

export function createToonGradient() {
  const colors = new Uint8Array([100, 180, 255]);
  const tex = new THREE.DataTexture(colors, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export const TOON_GRADIENT = createToonGradient();
export const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x241b35, side: THREE.BackSide });

/** Rich PBR-friendly stylized material (replaces flat toy shading!) */
export function toonMat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: extra.roughness !== undefined ? extra.roughness : 0.62,
    metalness: extra.metalness !== undefined ? extra.metalness : 0.05,
    ...extra,
  });
}

export function addToonMesh(parent, geo, mat, opts = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  if (opts.pos) mesh.position.set(...opts.pos);
  if (opts.rot) mesh.rotation.set(...opts.rot);
  if (opts.scale) {
    if (Array.isArray(opts.scale)) mesh.scale.set(...opts.scale);
    else mesh.scale.setScalar(opts.scale);
  }
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow !== false;
  parent.add(mesh);
  return mesh;
}

/** Smooth S-curve X coordinate of the creek as a function of Z. */
export function riverCenterX(z) {
  return 4.2 + Math.sin(z * 0.12) * 2.4;
}

/**
 * Continuous sculpted heightmap for the 110m × 110m Nintendo open world!
 * - Flat sunny village & plaza clearings for clean character/building grounding
 * - Naturally carved sunken riverbed along the S-curved creek
 * - Smooth rolling Zelda emerald hills surrounding the valley
 */
export function getTerrainHeight(x, z, isSpace = false) {
  if (isSpace) {
    const r = Math.hypot(x, z);
    return r > 22 ? Math.sin(x * 0.12) * Math.cos(z * 0.12) * 2.2 : 0;
  }

  const distWest = Math.hypot(x + 4.2, z + 4.5);
  const distEast = Math.hypot(x - 12.2, z + 5.0);
  const distSpawn = Math.hypot(x + 2.6, z - 4.2);

  // Smooth clearing mask (0 inside plazas/village, smoothly rises to 1 outside)
  const flatMask = Math.min(
    1,
    THREE.MathUtils.smoothstep(distWest, 6.2, 13.0) *
      THREE.MathUtils.smoothstep(distEast, 6.5, 13.5) *
      THREE.MathUtils.smoothstep(distSpawn, 4.5, 10.0)
  );

  // Natural rolling Zelda hills
  const radial = Math.hypot(x, z);
  const outerRim = THREE.MathUtils.smoothstep(radial, 20, 48) * 11.5;
  const rolling =
    (Math.sin(x * 0.095) * Math.cos(z * 0.085) * 2.1 +
      Math.sin((x + z) * 0.06) * 1.45 +
      Math.cos(x * 0.18 - z * 0.14) * 0.55) *
    flatMask;

  // Carved sunken riverbed along the S-curved creek!
  const riverDist = Math.abs(x - riverCenterX(z));
  const riverCarve = (1 - THREE.MathUtils.smoothstep(riverDist, 1.5, 4.2)) * -1.15;

  // Keep bridge abutments smooth
  const nearBridge = Math.abs(z + 5.0) < 2.4 || Math.abs(z - 5.5) < 2.4;
  const carve = nearBridge && riverDist > 2.2 ? riverCarve * 0.35 : riverCarve;

  return outerRim + rolling + carve;
}

export function createAtmosphericSky() {
  const sky = new Sky();
  sky.scale.setScalar(260);
  const u = sky.material.uniforms;
  u.turbidity.value = 3.2;
  u.rayleigh.value = 1.45;
  u.mieCoefficient.value = 0.004;
  u.mieDirectionalG.value = 0.82;
  const sunVec = new THREE.Vector3();
  sunVec.setFromSphericalCoords(1, THREE.MathUtils.degToRad(58), THREE.MathUtils.degToRad(145));
  u.sunPosition.value.copy(sunVec);
  return sky;
}

export function createSkyDomeMesh(topHex = "#0284c7", midHex = "#7dd3fc", bottomHex = "#fef9c3") {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, topHex);
  g.addColorStop(0.5, midHex);
  g.addColorStop(0.86, bottomHex);
  g.addColorStop(1, bottomHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(180, 28, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

function createArchedBridge(zPos) {
  const x = riverCenterX(zPos);
  const g = new THREE.Group();
  g.position.set(x, -0.08, zPos);
  const plankMat = new THREE.MeshStandardMaterial({ map: getWoodPlankTexture("#a65d28", 2, 1), roughness: 0.78 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6b3818, roughness: 0.8 });
  const lampBulbs = [];

  for (let i = -5; i <= 5; i++) {
    const px = i * 0.56;
    const archY = 0.62 * Math.cos((i / 5) * (Math.PI / 2)) + 0.08;
    const tilt = -(i / 5) * 0.16;
    addToonMesh(g, new THREE.BoxGeometry(0.54, 0.16, 3.1), plankMat, { pos: [px, archY, 0], rot: [0, 0, tilt] });
  }
  for (const sz of [-1.46, 1.46]) {
    for (const px of [-2.6, 0, 2.6]) {
      const py = px === 0 ? 0.68 : 0.14;
      addToonMesh(g, new THREE.CylinderGeometry(0.11, 0.13, 1.32, 10), postMat, { pos: [px, py + 0.66, sz] });
      if (px === 0) {
        addToonMesh(g, new THREE.ConeGeometry(0.24, 0.2, 6), toonMat(0x334155), { pos: [px, py + 1.56, sz] });
        const bulb = addToonMesh(
          g,
          new THREE.SphereGeometry(0.18, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.9, roughness: 0.2 }),
          { pos: [px, py + 1.38, sz], castShadow: false }
        );
        lampBulbs.push(bulb);
      }
    }
    addToonMesh(g, new THREE.BoxGeometry(5.5, 0.12, 0.12), plankMat, { pos: [0, 1.42, sz] });
    addToonMesh(g, new THREE.BoxGeometry(5.5, 0.08, 0.08), plankMat, { pos: [0, 0.88, sz] });
  }
  return { group: g, x, z: zPos, lampBulbs };
}

function createWaterfallCliff(zNorth) {
  const cx = riverCenterX(zNorth);
  const g = new THREE.Group();
  g.position.set(cx, -0.4, zNorth - 2.2);

  // Sculpted angular flat-shaded basalt cliff terraces (replaces crude smooth brown spheres!)
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7a7672, roughness: 0.92, flatShading: true });
  const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x5d5a58, roughness: 0.94, flatShading: true });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.82, flatShading: true });

  const ledges = [
    [-3.8, 1.8, -0.9, [2.4, 2.2, 2.0], [0.1, 0.4, 0.08], rockMat],
    [3.8, 1.9, -0.8, [2.5, 2.3, 2.1], [-0.08, -0.5, -0.06], rockMat],
    [-2.5, 3.8, -1.9, [2.2, 2.4, 1.9], [0.05, 0.9, -0.1], darkRockMat],
    [2.6, 3.7, -1.8, [2.2, 2.3, 1.9], [-0.05, -0.8, 0.1], darkRockMat],
    [0, 2.6, -2.5, [3.2, 3.0, 2.2], [0, 0.2, 0], darkRockMat],
    [-1.4, 5.2, -2.6, [2.1, 1.8, 1.8], [0.1, 0.5, 0], rockMat],
    [1.5, 5.0, -2.5, [2.0, 1.7, 1.8], [-0.1, -0.6, 0], rockMat],
  ];
  for (const [rx, ry, rz, sc, rot, mat] of ledges) {
    addToonMesh(g, new THREE.DodecahedronGeometry(1.15, 0), mat, { pos: [rx, ry, rz], scale: sc, rot });
    addToonMesh(g, new THREE.CylinderGeometry(sc[0] * 0.78, sc[0] * 0.92, 0.42, 7), mossMat, {
      pos: [rx, ry + sc[1] * 0.82, rz],
      rot: [0, rot[1], 0],
    });
  }

  // Dual layered sparkling waterfall ribbons + side spray
  const fallTex = getWaterTexture(1, 3);
  const fallMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.8),
    new THREE.MeshStandardMaterial({
      map: fallTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
      roughness: 0.14,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
    })
  );
  fallMesh.position.set(0, 2.8, 0.25);
  fallMesh.rotation.x = -0.16;
  g.add(fallMesh);

  // Crest lip foam at top of waterfall
  for (let i = -2; i <= 2; i++) {
    addToonMesh(
      g,
      new THREE.DodecahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.82 }),
      { pos: [i * 0.65, 5.45, -0.2], castShadow: false }
    );
  }

  const splashFoam = [];
  for (let i = 0; i < 10; i++) {
    const f = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.38 + (i % 3) * 0.14, 1),
      new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.8 })
    );
    f.position.set(-1.7 + i * 0.38, 0.28 + (i % 2) * 0.18, 1.15 + (i % 3) * 0.28);
    g.add(f);
    splashFoam.push({ mesh: f, phase: i * 0.65 });
  }
  return { group: g, fallTex, splashFoam };
}

function createKoiFish(zCenter, color = 0xf97316) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), toonMat(color, { roughness: 0.25 }));
  body.scale.set(0.7, 0.65, 1.85);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), toonMat(0xffffff));
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -0.32;
  g.add(body, tail);
  return { group: g, tail, zCenter, phase: Math.random() * 6.28 };
}

function createInstancedGrass(count = 1650) {
  const bladeGeo = new THREE.ConeGeometry(0.08, 0.5, 3);
  bladeGeo.translate(0, 0.25, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const mesh = new THREE.InstancedMesh(bladeGeo, mat, count);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const placements = [];
  const palette = [
    new THREE.Color("#4ade80"),
    new THREE.Color("#22c55e"),
    new THREE.Color("#65c466"),
    new THREE.Color("#86efac"),
  ];

  for (let i = 0; i < count; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const rad = 3.2 + Math.sqrt(i / count) * 35.0;
    const gx = Math.cos(angle) * rad;
    const gz = Math.sin(angle) * rad;
    if (Math.abs(gx - riverCenterX(gz)) < 3.1) continue;
    if (Math.hypot(gx - 12.2, gz + 5.0) < 7.2 || Math.hypot(gx + 4.2, gz + 4.5) < 6.6) continue;

    const gy = getTerrainHeight(gx, gz, false);
    const sc = 0.72 + (i % 5) * 0.17;
    dummy.position.set(gx, gy - 0.04, gz);
    dummy.rotation.set(0, (i * 1.1) % 6.28, 0);
    dummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.2), sc);
    dummy.updateMatrix();
    const idx = placements.length;
    mesh.setMatrixAt(idx, dummy.matrix);
    mesh.setColorAt(idx, palette[i % palette.length]);
    placements.push({ x: gx, y: gy - 0.04, z: gz, sc, rotY: (i * 1.1) % 6.28 });
  }
  mesh.count = placements.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return { mesh, placements, dummy };
}

export function buildOpenWorldTerrain(worldGroup, unit) {
  const isSpace = unit.theme === "space";
  const isSky = unit.theme === "sky";
  const isOcean = unit.theme === "ocean";
  const isCastle = unit.theme === "castle";
  const anim = {
    waterTex: null,
    fallTex: null,
    splashFoam: [],
    koiFish: [],
    grass: null,
    bridges: [],
    lampBulbs: [],
    skyObj: null,
    skyDome: null,
    sunOrb: null,
    motes: null,
  };

  // Real Physical Atmospheric Sky (Day/Sunset) OR Starry Space / Turquoise Ocean SkyDome
  if (isSpace) {
    anim.skyDome = createSkyDomeMesh("#050816", "#1e1b4b", "#312e81");
    worldGroup.add(anim.skyDome);
  } else if (isOcean) {
    anim.skyDome = createSkyDomeMesh("#042f4b", "#0284c7", "#5eead4");
    worldGroup.add(anim.skyDome);
  } else {
    anim.skyObj = createAtmosphericSky();
    worldGroup.add(anim.skyObj);
  }

  // Sculpted 96x96 Rolling Heightmap Terrain Mesh with Smooth Vertex-Color Blending!
  const terrainGeo = new THREE.PlaneGeometry(116, 116, 96, 96);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color(isSpace ? "#312e81" : isOcean ? "#e6c78c" : isSky ? "#d9b44a" : isCastle ? "#3ba35c" : "#44a84c");
  const cSunHill = new THREE.Color(isSpace ? "#4f46e5" : isOcean ? "#2dd4bf" : isSky ? "#f6d365" : isCastle ? "#60b86d" : "#67c155");
  const cSand = new THREE.Color(isSpace ? "#1e1b4b" : isOcean ? "#0e7490" : isSky ? "#bae6fd" : "#dfb978");
  const cRock = new THREE.Color(isSpace ? "#6366f1" : isOcean ? "#0f766e" : isSky ? "#fef3c7" : isCastle ? "#7c6fa3" : "#6b8262");
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z, isSpace);
    pos.setY(i, y);

    if (isSpace) {
      tmpColor.copy(cGrass).lerp(cSunHill, THREE.MathUtils.clamp((y + 1) / 3, 0, 1));
    } else if (y < -0.22) {
      tmpColor.copy(cSand);
    } else if (y > 4.2) {
      tmpColor.copy(cSunHill).lerp(cRock, THREE.MathUtils.clamp((y - 4.2) / 7.0, 0, 0.7));
    } else {
      const hillBlend = THREE.MathUtils.clamp(y / 3.5, 0, 1);
      tmpColor.copy(cGrass).lerp(cSunHill, hillBlend * 0.65);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const groundTex = isSpace ? getSpaceGroundTexture(14) : getGrassTexture("#ffffff", 11);
  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      map: groundTex,
      vertexColors: true,
      roughness: isSpace ? 0.65 : 0.88,
      metalness: 0.02,
    })
  );
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // Shimmering Reflective Water Sheet nestled cleanly inside the carved sunken riverbed!
  if (!isSpace) {
    anim.waterTex = getWaterTexture(3, 14);
    const waterPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 92),
      new THREE.MeshPhysicalMaterial({
        map: anim.waterTex,
        color: 0x38bdf8,
        roughness: 0.14,
        metalness: 0.08,
        transmission: 0.15,
        transparent: true,
        opacity: 0.88,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      })
    );
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.set(4.2, -0.34, 0);
    waterPlane.receiveShadow = true;
    worldGroup.add(waterPlane);

    // Smooth Riverbank Boulders & Lily Pads
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    for (let z = -20; z <= 20; z += 4.2) {
      const cx = riverCenterX(z);
      addToonMesh(worldGroup, new THREE.DodecahedronGeometry(0.45 + (Math.abs(z) % 2) * 0.18, 1), rockMat, {
        pos: [cx - 2.6, getTerrainHeight(cx - 2.6, z) + 0.15, z],
        scale: [1.1, 0.65, 1.0],
      });
      addToonMesh(worldGroup, new THREE.DodecahedronGeometry(0.4, 1), rockMat, {
        pos: [cx + 2.6, getTerrainHeight(cx + 2.6, z + 1.6) + 0.15, z + 1.6],
        scale: [1.0, 0.6, 1.2],
      });
      if (Math.abs(z + 5.0) > 2.8 && Math.abs(z - 5.5) > 2.8) {
        addToonMesh(worldGroup, new THREE.CylinderGeometry(0.4, 0.4, 0.04, 14), toonMat(0x16a34a), {
          pos: [cx + (z % 2 === 0 ? 0.9 : -0.9), -0.3, z],
          castShadow: false,
        });
      }
    }

    const wf = createWaterfallCliff(-23.0);
    worldGroup.add(wf.group);
    anim.fallTex = wf.fallTex;
    anim.splashFoam = wf.splashFoam;

    for (const [zc, col] of [[-11, 0xf97316], [0, 0xef4444], [12, 0xfacc15]]) {
      const koi = createKoiFish(zc, col);
      worldGroup.add(koi.group);
      anim.koiFish.push(koi);
    }

    for (const bz of [-5.0, 5.5]) {
      const br = createArchedBridge(bz);
      worldGroup.add(br.group);
      anim.bridges.push(br);
      anim.lampBulbs.push(...br.lampBulbs);
    }

    anim.grass = createInstancedGrass(1650);
    worldGroup.add(anim.grass.mesh);
  }

  // Grounded Mosaic East Plaza & Warm Cobblestone West Village Square + Carved Stone Rim Edging
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb8a890, roughness: 0.88, flatShading: true });
  const mosaicMat = new THREE.MeshStandardMaterial({ map: getMosaicPlazaTexture(4), color: 0xe6d7bd, roughness: 0.88 });
  const eastPlaza = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.3, 0.18, 32), mosaicMat);
  eastPlaza.position.set(12.2, 0.02, -5.0);
  eastPlaza.receiveShadow = true;
  worldGroup.add(eastPlaza);
  addToonMesh(worldGroup, new THREE.TorusGeometry(7.15, 0.16, 6, 36), rimMat, { pos: [12.2, 0.08, -5.0], rot: [Math.PI / 2, 0, 0] });

  const cobbleMat = new THREE.MeshStandardMaterial({ map: getCobbleTexture(4), color: 0xe2d2b5, roughness: 0.9 });
  const westPlaza = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.7, 0.18, 32), cobbleMat);
  westPlaza.position.set(-4.2, 0.02, -4.5);
  westPlaza.receiveShadow = true;
  worldGroup.add(westPlaza);
  addToonMesh(worldGroup, new THREE.TorusGeometry(6.55, 0.16, 6, 36), rimMat, { pos: [-4.2, 0.08, -4.5], rot: [Math.PI / 2, 0, 0] });

  // Tears of the Kingdom Floating Sky Island Cloud Sea Ring!
  if (isSky) {
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, emissive: 0xe0f2fe, emissiveIntensity: 0.14 });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rad = 26 + (i % 3) * 6;
      const cg = new THREE.Group();
      cg.position.set(Math.cos(a) * rad, 3.2 + (i % 4) * 1.4, Math.sin(a) * rad);
      for (const [ox, oy, oz, r] of [[0, 0, 0, 3.2], [2.4, -0.3, 0.4, 2.3], [-2.2, -0.2, -0.3, 2.2]]) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
        m.position.set(ox, oy, oz);
        cg.add(m);
      }
      worldGroup.add(cg);
    }
  }

  // Floating Golden Pollen / Starfield Motes
  const moteGeo = new THREE.BufferGeometry();
  const moteCount = isSpace ? 380 : 140;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * (isSpace ? 80 : 52);
    motePos[i * 3 + 1] = 1.0 + Math.random() * (isSpace ? 28 : 9);
    motePos[i * 3 + 2] = (Math.random() - 0.5) * (isSpace ? 80 : 52);
  }
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
  anim.motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: isSpace ? 0xffffff : 0xfef08a, size: isSpace ? 0.25 : 0.15, transparent: true, opacity: 0.85 })
  );
  worldGroup.add(anim.motes);

  return anim;
}
