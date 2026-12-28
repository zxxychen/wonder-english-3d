/**
 * WonderWorld3D — Studio-Grade Immersive Nintendo Open-World Engine
 * - PBR + RoomEnvironment IBL studio lighting + Physical Rayleigh/Mie Atmospheric Sky
 * - 96x96 Sculpted Rolling-Hill Heightmap Terrain with carved sunken river valley & reflective water
 * - Real Sculpted & Rigged GLB/GLTF Characters with skeletal AnimationMixer (Idle/Walk/Run/Jump/Wave/Dance)
 * - Real Animated Flying Parrot/Flamingo/Stork, Trotting Meadow Horse, Sculpted GLTF Forest Trees & Ancient Ruins
 * - Live 3D Speech Bubbles, Cinematic 2-NPC Demo Framing, Day/Sunset/Night Lighting, Zelda Zone Discovery
 */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ASSET_URLS, loadRiggedModel, loadStaticProp } from "./asset-loader.js";
import { getQuestionBlockTexture, getWoodPlankTexture } from "./textures.js";
import {
  addToonMesh,
  buildOpenWorldTerrain,
  createSkyDomeMesh,
  getTerrainHeight,
  riverCenterX,
  toonMat,
} from "./world-terrain.js";
import {
  buildThemeArchitecture,
  createBuntingLine,
  createButterfly,
  createCentralFountain,
  createCloud,
  createFlowerPatch,
  createHotAirBalloon,
  createMarioPipe,
  createParkBench,
  createStreetLamp,
  createStylizedTree,
  createTextSprite,
  createWindmillTower,
} from "./world-architecture.js";
import {
  buildAdventureHero,
  buildCartoonNpc,
  buildFairyCompanion,
  createSpeechBubbleSprite,
} from "./world-characters.js";

function createStarMesh(color = 0xfacc15) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.52 : 0.23;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
  geo.center();
  const mesh = new THREE.Mesh(geo, toonMat(color, { emissive: 0xf59e0b, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.35 }));
  mesh.castShadow = true;
  return mesh;
}

function createGoldCoin(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y + 1.05, z);
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.09, 20),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.28, roughness: 0.22, metalness: 0.72 })
  );
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  g.add(disc);
  return g;
}

export class WonderWorld3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, container.clientWidth / container.clientHeight, 0.1, 320);
    this.camera.position.set(-2.6, 4.6, 11.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    container.appendChild(this.renderer.domElement);

    // Balanced Studio IBL Environment Map (rich Nintendo contrast, never washed out!)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x2e7d32, 0.45);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5db, 1.25);
    this.sunLight.position.set(24, 38, 20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.camera.left = -36;
    this.sunLight.shadow.camera.right = 36;
    this.sunLight.shadow.camera.top = 36;
    this.sunLight.shadow.camera.bottom = -36;
    this.scene.add(this.sunLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.loadToken = 0;
    this.terrainAnim = null;
    this.themeAnim = null;
    this.clouds = [];
    this.npcs = [];
    this.stars = [];
    this.coins = [];
    this.questionBlocks = [];
    this.butterflies = [];
    this.glbWildlife = []; // { group, anim, update(t, dt) }
    this.lampBulbs = [];
    this.confetti = [];
    this.joySprites = [];
    this.dustPuffs = [];
    this.wordMonster = null;
    this.magicSpells = [];
    this.windmill = null;
    this.fountain = null;
    this.balloon = null;
    this.currentUnit = null;
    this.timeOfDay = "day";
    this.currentZone = "";
    this.heroTint = "#10b981";

    // Build Hero container (starts with lightweight placeholder, instantly upgrades to rigged GLB!)
    this.player = buildAdventureHero();
    this.player.glbRig = null;
    this.player.root.position.set(-2.6, 0, 4.2);
    this.scene.add(this.player.root);
    this._upgradeHeroToGlb();

    this.fairy = buildFairyCompanion();
    this.scene.add(this.fairy.group);

    this.playerState = { vy: 0, y: 0, facing: Math.PI, waveTimer: 0, celebrateTimer: 0, walkCycle: 0, squash: 1, blinkTimer: 3.0, stepDustCooldown: 0, isMoving: false };
    this.motionInput = { leanX: 0, moveZ: 0, leftArmAngle: 0.15, rightArmAngle: 0.15, headYaw: 0, lastUpdate: 0 };
    this.cameraRig = { yaw: 0, zoomMode: "normal", demoTarget: null, demoLookAt: null };
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.keys = new Set();
    this.nearestNpcId = null;
    this.clock = new THREE.Clock();

    this._bindEvents();
    this._animate();
  }

  async _upgradeHeroToGlb(customUrl = "") {
    const urls = [customUrl, ASSET_URLS.heroAdventurer, ASSET_URLS.robotExpressive].filter(Boolean);
    const rig = await loadRiggedModel(urls, { targetHeight: 2.15, tintColor: this.heroTint });
    if (!rig) return;
    // Remove older GLB if switching
    if (this.player.glbRig) {
      this.player.bodyGroup.remove(this.player.glbRig.group);
    }
    // Hide primitive spheres/cylinders while keeping any sprite tag
    this.player.bodyGroup.children.forEach((ch) => {
      if (!ch.isSprite) ch.visible = false;
    });
    this.player.bodyGroup.add(rig.group);
    this.player.glbRig = rig;
  }

  _bindEvents() {
    window.addEventListener("resize", () => {
      if (!this.container) return;
      this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    });
    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      this.keys.add(e.code);
      if (e.code === "Space") {
        e.preventDefault();
        this.triggerJump();
      }
      if (e.code === "KeyE") this.triggerWave();
      if (e.code === "KeyQ") this.cameraRig.yaw -= 0.25;
      if (e.code === "KeyR") this.cameraRig.yaw += 0.25;
      if (e.code === "KeyT" && this.callbacks.onCycleTimeKey) this.callbacks.onCycleTimeKey();
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));

    let dragging = false;
    let downX = 0;
    let downY = 0;
    let lastX = 0;
    this.renderer.domElement.addEventListener("pointerdown", (e) => {
      dragging = true;
      downX = e.clientX;
      downY = e.clientY;
      lastX = e.clientX;
    });
    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      this.cameraRig.yaw -= (e.clientX - lastX) * 0.006;
      lastX = e.clientX;
    });
    window.addEventListener("pointerup", (e) => {
      if (!dragging) return;
      dragging = false;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
        this._handleWorldClick(e);
      }
    });
  }

  _handleWorldClick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    // 0. Check click on active 3D Word Monster!
    if (this.wordMonster && !this.wordMonster.defeated) {
      if (this.raycaster.intersectObject(this.wordMonster.root, true).length > 0) {
        this.wordMonster.hitTimer = Math.max(this.wordMonster.hitTimer, 0.28);
        if (this.callbacks.onClickMonster) this.callbacks.onClickMonster();
        return;
      }
    }

    // 1. Check click on any NPC -> select, wave & greet!
    for (const npc of this.npcs) {
      const hits = this.raycaster.intersectObject(npc.root, true);
      if (hits.length > 0) {
        this.playerState.facing = Math.atan2(
          npc.root.position.x - this.player.root.position.x,
          npc.root.position.z - this.player.root.position.z
        );
        this.setNpcEmotion(npc.data.id, "happy");
        this.spawnConfetti(npc.root.position.x, npc.root.position.y + 2.3, npc.root.position.z);
        if (this.callbacks.onClickNpc) this.callbacks.onClickNpc(npc.data);
        return;
      }
    }

    // 2. Check click on "?" blocks or word stars -> bounce & pronounce!
    for (const blk of this.questionBlocks) {
      if (this.raycaster.intersectObject(blk.group, true).length > 0) {
        blk.bounce = 1;
        if (!blk.hit) {
          blk.hit = true;
          blk.mesh.material = toonMat(0x94a3b8);
        }
        this.spawnConfetti(blk.group.position.x, blk.group.position.y + 0.7, blk.group.position.z);
        if (this.callbacks.onCollectBlock) this.callbacks.onCollectBlock(blk.word);
        return;
      }
    }
    for (const st of this.stars) {
      if (!st.collected && this.raycaster.intersectObject(st.group, true).length > 0) {
        st.collected = true;
        st.group.visible = false;
        this.spawnConfetti(st.group.position.x, st.group.position.y, st.group.position.z);
        if (this.callbacks.onCollectWordStar) this.callbacks.onCollectWordStar(st.word);
        return;
      }
    }
  }

  setHeroColors(tunicHex) {
    if (!tunicHex) return;
    this.heroTint = tunicHex;
    if (this.player.tunicMat) this.player.tunicMat.color.set(tunicHex);
    this._upgradeHeroToGlb(this.currentUnit?.heroGlbUrl || "");
  }

  toggleCameraZoom() {
    this.cameraRig.zoomMode = this.cameraRig.zoomMode === "normal" ? "wide" : "normal";
    return this.cameraRig.zoomMode;
  }

  setTimeOfDay(mode = "day") {
    this.timeOfDay = mode;
    if (this.currentUnit?.theme === "space") return;

    const presets = {
      day: { elev: 34, azim: 145, fog: "#87ceeb", fogDens: 0.0075, sunCol: 0xfff5db, sunInt: 1.25, hemiSky: 0x93c5fd, hemiGnd: 0x2e7d32, hemiInt: 0.45, lamp: 0.35, exp: 0.88 },
      sunset: { elev: 4, azim: 158, fog: "#f59e6c", fogDens: 0.011, sunCol: 0xff7b29, sunInt: 1.45, hemiSky: 0xfdba74, hemiGnd: 0x6b2814, hemiInt: 0.52, lamp: 1.85, exp: 0.9 },
      night: { elev: -5, azim: 180, fog: "#111633", fogDens: 0.013, sunCol: 0x818cf8, sunInt: 0.45, hemiSky: 0x3730a3, hemiGnd: 0x0f172a, hemiInt: 0.38, lamp: 2.6, exp: 0.86 },
    };
    const p = presets[mode] || presets.day;
    this.scene.fog = new THREE.FogExp2(p.fog, p.fogDens);
    this.renderer.toneMappingExposure = p.exp;
    this.sunLight.color.setHex(p.sunCol);
    this.sunLight.intensity = p.sunInt;
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGnd);
    this.hemiLight.intensity = p.hemiInt;

    if (this.terrainAnim?.skyObj) {
      if (mode === "night") {
        this.terrainAnim.skyObj.visible = false;
        if (!this.terrainAnim.skyDome) {
          this.terrainAnim.skyDome = createSkyDomeMesh("#050816", "#161b3a", "#312e81");
          this.worldGroup.add(this.terrainAnim.skyDome);
        }
        this.terrainAnim.skyDome.visible = true;
      } else if (mode === "sunset") {
        this.terrainAnim.skyObj.visible = false;
        if (this.terrainAnim.skyDome) this.worldGroup.remove(this.terrainAnim.skyDome);
        this.terrainAnim.skyDome = createSkyDomeMesh("#4c1d95", "#f97316", "#fde68a");
        this.worldGroup.add(this.terrainAnim.skyDome);
      } else {
        this.terrainAnim.skyObj.visible = true;
        if (this.terrainAnim.skyDome) this.terrainAnim.skyDome.visible = false;
        const sunVec = new THREE.Vector3();
        sunVec.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - p.elev), THREE.MathUtils.degToRad(p.azim));
        this.terrainAnim.skyObj.material.uniforms.sunPosition.value.copy(sunVec);
        this.terrainAnim.skyObj.material.uniforms.turbidity.value = 3.2;
      }
    }
    for (const bulb of this.lampBulbs) {
      if (bulb?.material && "emissiveIntensity" in bulb.material) bulb.material.emissiveIntensity = p.lamp;
    }
  }

  teleportToZone(zoneKey) {
    const spots = {
      village: [-2.8, 3.6],
      plaza: [10.4, -2.5],
      windmill: [-12.5, -9.5],
      waterfall: [riverCenterX(-18.5) - 2.8, -18.5],
    };
    const pt = spots[zoneKey];
    if (!pt) return;
    const ty = getTerrainHeight(pt[0], pt[1], this.currentUnit?.theme === "space");
    this.player.root.position.set(pt[0], 0, pt[1]);
    this.playerState.y = Math.max(0, ty);
    this.playerState.vy = 0;
    this.spawnConfetti(pt[0], this.playerState.y + 2.0, pt[1]);
  }

  setNpcTalking(npcId, talking) {
    for (const n of this.npcs) {
      n.isTalking = n.data.id === npcId ? !!talking : false;
      if (n.glbRig) {
        n.glbRig.anim.play(n.isTalking ? "talk" : "idle");
      }
    }
  }

  startDemoFocus(leadNpcId, peerNpcId) {
    const lead = this.npcs.find((n) => n.data.id === leadNpcId) || this.npcs[0];
    const peer = this.npcs.find((n) => n.data.id === peerNpcId) || this.npcs[1];
    if (!lead) return;
    if (peer) {
      lead.lookTarget = peer.root.position;
      peer.lookTarget = lead.root.position;
      const midX = (lead.root.position.x + peer.root.position.x) * 0.5;
      const midZ = (lead.root.position.z + peer.root.position.z) * 0.5;
      // Wide theatrical 3/4 framing so BOTH NPCs + Hero stay cleanly above the bottom dialogue bar!
      this.cameraRig.demoTarget = new THREE.Vector3(midX + 1.1, 4.1, midZ + 7.4);
      this.cameraRig.demoLookAt = new THREE.Vector3(midX, 1.35, midZ - 0.6);
    } else {
      this.cameraRig.demoTarget = new THREE.Vector3(lead.root.position.x + 0.8, 3.8, lead.root.position.z + 6.8);
      this.cameraRig.demoLookAt = new THREE.Vector3(lead.root.position.x, 1.35, lead.root.position.z);
    }
  }

  showNpcSpeechBubble(npcId, speaker, text, isPeer = false) {
    for (const n of this.npcs) {
      if (n.speechBubble) {
        n.body.remove(n.speechBubble);
        n.speechBubble = null;
      }
    }
    const target = this.npcs.find((n) => n.data.id === npcId);
    if (!target || !text) return;
    const bubble = createSpeechBubbleSprite(
      isPeer ? `🌟 示范伙伴 · ${speaker}` : `💬 ${speaker}`,
      text,
      isPeer ? "#fef9c3" : "#ffffff",
      isPeer ? "#ea580c" : "#4f6ef7"
    );
    bubble.position.set(0, 4.15, 0);
    target.body.add(bubble);
    target.speechBubble = bubble;
  }

  endDemoFocus() {
    this.cameraRig.demoTarget = null;
    this.cameraRig.demoLookAt = null;
    for (const n of this.npcs) {
      n.lookTarget = null;
      n.isTalking = false;
      if (n.glbRig) n.glbRig.anim.play("idle");
      if (n.speechBubble) {
        n.body.remove(n.speechBubble);
        n.speechBubble = null;
      }
    }
  }

  getRadarState() {
    const riverPts = [];
    for (let z = -23; z <= 23; z += 4) riverPts.push({ x: riverCenterX(z), z });
    return {
      bounds: 24,
      riverPts,
      bridges: this.terrainAnim?.bridges?.map((b) => ({ x: b.x, z: b.z })) || [],
      player: { x: this.player.root.position.x, z: this.player.root.position.z, facing: this.playerState.facing },
      npcs: this.npcs.map((n) => ({
        id: n.data.id,
        name: n.data.name,
        x: n.root.position.x,
        z: n.root.position.z,
        active: n.data.id === this.nearestNpcId,
      })),
      blocks: this.questionBlocks.filter((b) => !b.hit).map((b) => ({ x: b.group.position.x, z: b.group.position.z })),
      stars: this.stars.filter((s) => !s.collected).map((s) => ({ x: s.group.position.x, z: s.group.position.z })),
    };
  }

  loadUnitWorld(unit) {
    const myLoad = ++this.loadToken;
    while (this.worldGroup.children.length) this.worldGroup.remove(this.worldGroup.children[0]);
    this.currentUnit = unit;
    this.clouds = [];
    this.npcs = [];
    this.stars = [];
    this.coins = [];
    this.questionBlocks = [];
    this.butterflies = [];
    this.glbWildlife = [];
    this.lampBulbs = [];
    this.windmill = null;
    this.fountain = null;
    this.balloon = null;
    this.currentZone = "";
    this.clearWordMonster();
    this.endDemoFocus();

    const isSpace = unit.theme === "space";
    this.scene.fog = new THREE.FogExp2(isSpace ? "#151538" : "#a7ddf7", isSpace ? 0.011 : 0.0088);

    // 1. Sculpted Rolling-Hill Terrain + Sunken Riverbed + Physical Sky
    this.terrainAnim = buildOpenWorldTerrain(this.worldGroup, unit);
    this.lampBulbs.push(...this.terrainAnim.lampBulbs);

    // 2. Village Landmarks & Sculpted GLTF Forest + Animated Wildlife!
    if (!isSpace) {
      this.fountain = createCentralFountain(13.8, -2.5);
      this.worldGroup.add(this.fountain.group);
      this.worldGroup.add(createParkBench(10.0, -2.5, Math.PI / 2));
      this.worldGroup.add(createParkBench(13.8, 1.5, Math.PI));

      for (const [lx, lz] of [[-7.2, -1.5], [16.8, -6.2], [-1.0, -8.5]]) {
        const lamp = createStreetLamp(lx, lz);
        lamp.group.position.y = Math.max(0, getTerrainHeight(lx, lz));
        this.worldGroup.add(lamp.group);
        this.lampBulbs.push(lamp.bulb);
      }

      const wmY = getTerrainHeight(-15.5, -14.5);
      this.windmill = createWindmillTower(-15.5, -14.5);
      this.windmill.group.position.y = Math.max(0, wmY - 0.3);
      this.worldGroup.add(this.windmill.group);
      this.lampBulbs.push(this.windmill.windowBulb);

      this.balloon = createHotAirBalloon(18.5, 13.5, -17.5);
      this.worldGroup.add(this.balloon.group);

      // Stream in REAL Sculpted GLTF Trees & Ancient Zelda Ruins on the Rolling Hills!
      this._spawnSculptedForestAndRuins(myLoad);
      // Stream in REAL Animated Flying Parrots/Flamingos & Trotting Meadow Horse!
      this._spawnAnimatedGlbWildlife(myLoad);

      for (const [fx, fz] of [[-9.5, 3.2], [-7.2, 8.8], [-1.5, 10.2], [9.5, 9.2], [17.0, 3.5], [14.5, -12.5], [-11.5, -7.5]]) {
        const fl = createFlowerPatch(fx, fz);
        fl.position.y = getTerrainHeight(fx, fz);
        this.worldGroup.add(fl);
      }
      for (const [bx, by, bz, col] of [[-6.2, 2.2, 1.5, 0xf472b6], [9.8, 2.4, 1.2, 0xfacc15], [-0.5, 2.6, -2.5, 0x38bdf8], [13.5, 2.3, -4.5, 0xc084fc]]) {
        const bf = createButterfly(bx, by, bz, col);
        this.butterflies.push(bf);
        this.worldGroup.add(bf.group);
      }
      for (let i = 0; i < 9; i++) {
        const cloud = createCloud(-28 + i * 7.2, 16.5 + (i % 3) * 2.5, -22 - (i % 3) * 6);
        this.clouds.push(cloud);
        this.worldGroup.add(cloud);
      }
    } else {
      // Stream in REAL Local CC0 KayKit Space Base Modules, Lander, Solar Panels & Lunar Rocks!
      this._spawnSpaceBaseProps(myLoad);
    }

    const pipeY = getTerrainHeight(-11.2, 0.8, isSpace);
    const pipe = createMarioPipe(-11.2, 0.8);
    pipe.position.y = pipeY;
    this.worldGroup.add(pipe);

    for (const [cx, cz] of [
      [-4.0, 2.5], [-1.2, 2.5], [riverCenterX(5.5) - 2.2, 5.5], [riverCenterX(5.5), 5.5],
      [riverCenterX(5.5) + 2.2, 5.5], [9.5, 2.0], [9.5, -1.2], [riverCenterX(-5.0), -5.0],
    ]) {
      const cy = Math.max(0, getTerrainHeight(cx, cz, isSpace));
      const coin = createGoldCoin(cx, cy, cz);
      this.worldGroup.add(coin);
      this.coins.push({ mesh: coin, collected: false });
    }

    // 3. Detailed Theme Architecture
    this.themeAnim = buildThemeArchitecture(this.worldGroup, unit);
    this.lampBulbs.push(...this.themeAnim.lampBulbs);

    // Grand Zelda Archway
    const arch = new THREE.Group();
    arch.position.set(-3.2, Math.max(0, getTerrainHeight(-3.2, -12.0, isSpace)), -12.0);
    const woodMat = new THREE.MeshStandardMaterial({ map: getWoodPlankTexture("#9a5b25", 1, 2), roughness: 0.78 });
    for (const px of [-2.8, 2.8]) {
      addToonMesh(arch, new THREE.CylinderGeometry(0.45, 0.54, 0.48, 8), toonMat(0x94a3b8), { pos: [px, 0.24, 0] });
      addToonMesh(arch, new THREE.CylinderGeometry(0.24, 0.28, 4.0, 12), woodMat, { pos: [px, 2.1, 0] });
    }
    addToonMesh(arch, new THREE.BoxGeometry(6.6, 0.38, 0.48), woodMat, { pos: [0, 3.95, 0] });
    arch.add(createBuntingLine([-2.7, 3.8, 0.25], [2.7, 3.8, 0.25]));
    const board = createTextSprite(unit.title || "English World", "#fef3c7", "#78350f", 32);
    board.position.set(0, 4.85, 0);
    board.scale.set(6.0, 1.38, 1);
    arch.add(board);
    this.worldGroup.add(arch);

    // 4. Build NPCs & Upgrade EVERY NPC to Studio-Sculpted Rigged GLB Models!
    for (const npcData of unit.npcs || []) {
      const npcObj = buildCartoonNpc(npcData);
      const [nx, , nz] = npcData.position || [0, 0, -4];
      npcObj.root.position.y = Math.max(0, getTerrainHeight(nx, nz, isSpace));
      npcObj.glbRig = null;
      this.npcs.push(npcObj);
      this.worldGroup.add(npcObj.root);
      this._upgradeNpcToGlb(npcObj, npcData, myLoad);
    }

    // 5. Mario "?" Blocks & Power Stars cleanly positioned around the scenic play area (NEVER blocking camera lens!)
    const words = (unit.targetWords || []).slice(0, 8);
    const wordCoords = [
      [-9.2, -1.8], [-10.5, 4.2], [9.4, 3.6], [15.4, 1.2],
      [14.8, -9.2], [7.8, -10.2], [-9.4, -7.8], [-6.8, -10.5],
    ];
    const qTex = getQuestionBlockTexture();
    words.forEach((word, idx) => {
      const isBlock = idx % 2 === 0;
      const [sx, sz] = wordCoords[idx % wordCoords.length];
      const baseTerrainY = Math.max(0, getTerrainHeight(sx, sz, isSpace));
      if (isBlock) {
        const blockGroup = new THREE.Group();
        blockGroup.position.set(sx, baseTerrainY + 2.45, sz);
        const cube = addToonMesh(blockGroup, new THREE.BoxGeometry(0.92, 0.92, 0.92), new THREE.MeshStandardMaterial({ map: qTex, roughness: 0.35, metalness: 0.15 }));
        const label = createTextSprite(word, "#fef08a", "#854d0e", 44);
        label.position.set(0, 0.95, 0);
        label.scale.set(1.25, 0.35, 1);
        blockGroup.add(label);
        this.worldGroup.add(blockGroup);
        this.questionBlocks.push({ word, group: blockGroup, mesh: cube, hit: false, bounce: 0, baseY: baseTerrainY + 2.45 });
      } else {
        const starGroup = new THREE.Group();
        starGroup.position.set(sx, baseTerrainY + 1.85, sz);
        const starMesh = createStarMesh(0xfacc15);
        starGroup.add(starMesh);
        const label = createTextSprite(word, "#fef9c3", "#854d0e", 44);
        label.position.set(0, 0.85, 0);
        label.scale.set(1.25, 0.35, 1);
        starGroup.add(label);
        this.worldGroup.add(starGroup);
        this.stars.push({ word, group: starGroup, mesh: starMesh, collected: false, baseY: baseTerrainY + 1.85 });
      }
    });

    this.player.root.position.set(-2.6, 0, 4.2);
    this.playerState.y = Math.max(0, getTerrainHeight(-2.6, 4.2, isSpace));
    this.playerState.vy = 0;
    this.playerState.facing = Math.PI;
    if (!isSpace) this.setTimeOfDay(this.timeOfDay);
  }

  async _upgradeNpcToGlb(npcObj, npcData, loadId) {
    const species = npcData.species || "bear";
    const isFox = species === "fox";

    // Map each NPC role to a distinct, sculpted CC0 KayKit Storybook Adventurer!
    const roleUrlMap = {
      bear: ASSET_URLS.npcBarbarian,
      bunny: ASSET_URLS.npcMage,
      panda: ASSET_URLS.npcRogue,
      cat: ASSET_URLS.npcMage,
      robot: ASSET_URLS.npcKnight,
      knight: ASSET_URLS.npcKnight,
      dino: ASSET_URLS.npcKnight,
      fox: ASSET_URLS.fox,
    };
    const primaryUrl = roleUrlMap[species] || ASSET_URLS.npcRogue;
    const urls = [npcData.glbUrl, primaryUrl, ASSET_URLS.robotExpressive].filter(Boolean);

    const rig = await loadRiggedModel(urls, {
      targetHeight: isFox ? 1.45 : 2.25,
      hideHat: species === "bear", // Hide viking horns so Chef Coco wears a fluffy white Chef Toque!
      tintColor: isFox ? null : npcData.shirtColor || null,
    });
    if (!rig || loadId !== this.loadToken) return;

    npcObj.body.children.forEach((ch) => {
      if (!ch.isSprite) ch.visible = false;
    });

    // Attach Chef Toque Hat snugly onto Chef Coco's head bone (or snug head height) so it bobs naturally!
    if (species === "bear" && rig.isKayKit) {
      const hatGroup = new THREE.Group();
      const white = toonMat(0xffffff, { roughness: 0.45 });
      addToonMesh(hatGroup, new THREE.CylinderGeometry(0.28, 0.25, 0.2, 16), white, { pos: [0, 0.08, 0] });
      for (const [cx, cz] of [[0, 0], [0.16, 0.08], [-0.16, 0.08], [0, -0.14]]) {
        addToonMesh(hatGroup, new THREE.SphereGeometry(0.185, 12, 10), white, { pos: [cx, 0.26, cz] });
      }
      let headBone = null;
      rig.model.traverse((n) => {
        if (!headBone && n.isBone && /^head$/i.test(n.name)) headBone = n;
      });
      if (headBone) {
        hatGroup.position.set(0, 0.64, 0.02);
        headBone.add(hatGroup);
      } else {
        hatGroup.position.set(0, 1.72, 0.02);
        rig.group.add(hatGroup);
      }
    }
    npcObj.body.add(rig.group);
    npcObj.glbRig = rig;
  }

  async _spawnSculptedForestAndRuins(loadId) {
    // 1. REAL Local CC0 KayKit Sculpted Forest Groves & Single Trees across the Rolling Zelda Hills!
    const treeSpecs = [
      [-17.5, -11.5, ASSET_URLS.envTreeALarge, 6.2, 0.3],
      [-20.5, -1.5, ASSET_URLS.envTreeBLarge, 5.8, 1.2],
      [-17.5, 9.0, ASSET_URLS.envTreeALarge, 6.0, 2.1],
      [-14.5, 20.5, ASSET_URLS.envTreeBLarge, 5.5, 0.8],
      [-1.5, 23.0, ASSET_URLS.envTreeALarge, 6.1, 1.9],
      [13.5, 19.5, ASSET_URLS.envTreeBLarge, 5.8, 2.7],
      [18.5, 9.5, ASSET_URLS.envTreeALarge, 6.4, 0.5],
      [20.5, -1.5, ASSET_URLS.envTreeBLarge, 5.7, 1.6],
      [19.5, -12.5, ASSET_URLS.envTreeALarge, 6.3, 2.4],
      [10.5, -18.5, ASSET_URLS.envTreeBLarge, 5.9, 0.9],
      [-1.5, -19.5, ASSET_URLS.envTreeALarge, 6.2, 1.5],
      [-11.0, -18.5, ASSET_URLS.envTreeBLarge, 5.6, 2.9],
      [-13.5, 5.2, ASSET_URLS.envTreeSingleA, 4.6, 0.4],
      [16.2, 6.2, ASSET_URLS.envTreeSingleB, 4.8, 1.8],
      [15.5, -13.5, ASSET_URLS.envTreeSingleA, 4.5, 2.2],
      [-13.8, -5.8, ASSET_URLS.envTreeSingleB, 4.7, 0.7],
    ];

    const placeProp = async (url, x, z, targetHeight, rotY = 0, yOffset = -0.08, fallbackFn = null) => {
      const prop = await loadStaticProp(url, { targetHeight });
      if (loadId !== this.loadToken) return null;
      const y = getTerrainHeight(x, z, false);
      if (prop) {
        prop.position.set(x, y + yOffset, z);
        prop.rotation.y = rotY;
        this.worldGroup.add(prop);
        return prop;
      } else if (fallbackFn) {
        const fb = fallbackFn(x, z);
        fb.position.y = y + yOffset;
        this.worldGroup.add(fb);
        return fb;
      }
      return null;
    };

    const jobs = [];
    for (const [tx, tz, url, h, rotY] of treeSpecs) {
      jobs.push(placeProp(url, tx, tz, h, rotY, -0.15, (x, z) => createStylizedTree(x, z, 1.25, 0x2e9e44, true)));
    }

    // 2. Sculpted Grassy KayKit Mountain Ridges framing the North Waterfall & Valley Horizon!
    const mountainSpecs = [
      [riverCenterX(-23) - 9.5, -24.5, ASSET_URLS.envMountainA, 9.5, 0.4],
      [riverCenterX(-23) + 9.5, -24.0, ASSET_URLS.envMountainB, 10.2, -0.6],
      [-23.5, -20.5, ASSET_URLS.envHillTreesA, 7.6, 0.9],
      [23.0, -21.0, ASSET_URLS.envHillTreesA, 8.0, -0.8],
    ];
    for (const [mx, mz, url, h, rotY] of mountainSpecs) {
      jobs.push(placeProp(url, mx, mz, h, rotY, -0.4));
    }

    // 3. Authentic Storybook Medieval Village Props & Clutter (Stone Well, Cottages, Barrels, Wheelbarrow, Food Crates)
    jobs.push(placeProp(ASSET_URLS.envWellRed, 16.5, -1.5, 2.8, -0.5, 0.0));
    jobs.push(placeProp(ASSET_URLS.envTavernRed, 18.8, -8.5, 5.4, -0.85, -0.15));
    jobs.push(placeProp(ASSET_URLS.envHomeRed, -16.2, -3.5, 4.6, 0.9, -0.12));
    jobs.push(placeProp(ASSET_URLS.envBarrel, -7.8, -6.8, 1.05, 0.3, 0.0));
    jobs.push(placeProp(ASSET_URLS.envCrateBig, -1.6, -7.3, 1.15, -0.25, 0.0));
    jobs.push(placeProp(ASSET_URLS.envWheelbarrow, -8.8, -5.2, 1.15, 0.75, 0.0));
    jobs.push(placeProp(ASSET_URLS.safariStump, -10.8, 2.8, 0.9, 0.2, -0.04));
    jobs.push(placeProp(ASSET_URLS.safariFlower, -8.5, 1.2, 0.85, 0.5, 0.0));
    jobs.push(placeProp(ASSET_URLS.safariFlower, 10.4, 1.4, 0.85, 1.7, 0.0));

    if (this.currentUnit?.theme === "market") {
      jobs.push(placeProp(ASSET_URLS.safariBanana, -5.6, -6.2, 0.42, 0.4, 1.22));
      jobs.push(placeProp(ASSET_URLS.mktTomatoes, -2.5, -6.1, 0.65, 0.2, 0.02));
      jobs.push(placeProp(ASSET_URLS.mktCarrots, -7.1, -5.9, 0.65, -0.35, 0.02));
      jobs.push(placeProp(ASSET_URLS.mktBuns, 8.6, -8.8, 0.65, 0.4, 0.02));
      jobs.push(placeProp(ASSET_URLS.mktCheese, 12.0, -8.8, 0.65, -0.25, 0.02));
      jobs.push(placeProp(ASSET_URLS.mktPie, 10.9, -9.6, 0.36, 0.0, 1.14));
    }

    // 4. Sculpted Creek Bank Rocks & Water Lilies (cleanly outside plaza rims)
    for (const [rx, rz, url, h, rotY] of [
      [riverCenterX(-14) - 3.1, -14, ASSET_URLS.envRockA, 1.15, 0.4],
      [riverCenterX(-10) + 3.0, -10, ASSET_URLS.envRockB, 1.05, 1.6],
      [riverCenterX(2.8) - 2.3, 2.8, ASSET_URLS.envRockB, 0.72, 2.3],
      [riverCenterX(9) + 2.9, 9, ASSET_URLS.envRockA, 1.05, 0.9],
    ]) {
      jobs.push(placeProp(url, rx, rz, h, rotY, -0.15));
    }

    // 5. Clay Safari Full Cast of 6 Sculpted Animated Zoo Animals when playing the Zoo Safari World!
    if (this.currentUnit?.theme === "zoo") {
      const zooModels = [
        { url: ASSET_URLS.safariElephant, x: -9.6, z: -2.2, h: 3.1, rotY: 0.72 },
        { url: ASSET_URLS.safariGiraffe, x: 11.4, z: -9.5, h: 4.4, rotY: -0.58 },
        { url: ASSET_URLS.safariLion, x: -1.8, z: -9.2, h: 2.15, rotY: 0.15 },
        { url: ASSET_URLS.safariMonkey, x: 14.5, z: 0.8, h: 1.75, rotY: -0.9 },
        { url: ASSET_URLS.safariHippo, x: riverCenterX(-1.5) + 3.4, z: -1.5, h: 2.1, rotY: -1.2 },
        { url: ASSET_URLS.safariZebra, x: -9.8, z: 4.8, h: 2.35, rotY: 0.45 },
      ];
      for (const zm of zooModels) {
        jobs.push(
          placeProp(zm.url, zm.x, zm.z, zm.h, zm.rotY, 0.0).then((grp) => {
            if (grp && loadId === this.loadToken) {
              const baseY = grp.position.y;
              const phase = Math.random() * 6.28;
              this.glbWildlife.push({
                rig: { anim: { update() {} } },
                update: (t) => {
                  grp.position.y = baseY + Math.abs(Math.sin(t * 2.2 + phase)) * 0.12;
                  grp.rotation.y = zm.rotY + Math.sin(t * 0.9 + phase) * 0.15;
                },
              });
            }
          })
        );
      }
    }

    await Promise.allSettled(jobs);
  }

  async _spawnSpaceBaseProps(loadId) {
    const specs = [
      [ASSET_URLS.spaceLander, -10.5, -5.5, 4.4, 0.55],
      [ASSET_URLS.spaceModuleA, 11.8, -5.8, 3.8, -0.45],
      [ASSET_URLS.spaceModuleB, 16.5, -1.5, 3.6, -1.1],
      [ASSET_URLS.spaceSolar, -11.5, 2.5, 2.6, 0.7],
      [ASSET_URLS.spaceSolar, 10.5, 2.2, 2.6, -0.6],
      [ASSET_URLS.spaceCargo, -1.4, -7.2, 1.35, 0.3],
      [ASSET_URLS.spaceCargo, 8.2, -7.5, 1.35, -0.4],
      [ASSET_URLS.spaceRockA, -15.5, -11.0, 3.4, 0.2],
      [ASSET_URLS.spaceRockB, 16.5, -12.0, 3.8, 1.3],
      [ASSET_URLS.spaceRockA, -14.5, 8.5, 2.8, 2.1],
      [ASSET_URLS.spaceRockB, 14.2, 9.2, 3.1, 0.8],
    ];
    await Promise.allSettled(
      specs.map(async ([url, x, z, h, rotY]) => {
        const prop = await loadStaticProp(url, { targetHeight: h });
        if (!prop || loadId !== this.loadToken) return;
        prop.position.set(x, getTerrainHeight(x, z, true), z);
        prop.rotation.y = rotY;
        this.worldGroup.add(prop);
      })
    );
  }

  async _spawnAnimatedGlbWildlife(loadId) {
    // Real animated flapping Parrots & Flamingos soaring across the sky!
    const birdSpecs = [
      { url: ASSET_URLS.parrot, radius: 14, y: 10.5, speed: 0.42, height: 1.15 },
      { url: ASSET_URLS.flamingo, radius: 18, y: 12.2, speed: 0.34, height: 1.4 },
      { url: ASSET_URLS.stork, radius: 21, y: 13.5, speed: 0.28, height: 1.45 },
    ];
    for (const spec of birdSpecs) {
      const rig = await loadRiggedModel([spec.url], { targetHeight: spec.height });
      if (!rig || loadId !== this.loadToken) continue;
      this.worldGroup.add(rig.group);
      const phase = Math.random() * 6.28;
      this.glbWildlife.push({
        rig,
        update: (t) => {
          const a = t * spec.speed + phase;
          rig.group.position.set(Math.cos(a) * spec.radius, spec.y + Math.sin(a * 2) * 0.75, Math.sin(a) * spec.radius);
          rig.group.rotation.y = -a;
        },
      });
    }

    // Real animated Horse trotting peacefully along the sunlit eastern hillside!
    const horse = await loadRiggedModel([ASSET_URLS.horse], { targetHeight: 1.95 });
    if (horse && loadId === this.loadToken) {
      this.worldGroup.add(horse.group);
      this.glbWildlife.push({
        rig: horse,
        update: (t) => {
          const a = t * 0.22;
          const hx = 14.5 + Math.cos(a) * 5.2;
          const hz = 10.5 + Math.sin(a) * 4.5;
          const hy = getTerrainHeight(hx, hz, false);
          horse.group.position.set(hx, hy, hz);
          horse.group.rotation.y = -a;
        },
      });
    }
  }

  applyMotionPose(pose) {
    this.motionInput.leanX = THREE.MathUtils.clamp(Number(pose.leanX) || 0, -1, 1);
    this.motionInput.moveZ = THREE.MathUtils.clamp(Number(pose.moveZ) || 0, -1, 1);
    if (typeof pose.leftArmAngle === "number") this.motionInput.leftArmAngle = pose.leftArmAngle;
    if (typeof pose.rightArmAngle === "number") this.motionInput.rightArmAngle = pose.rightArmAngle;
    if (typeof pose.headYaw === "number") this.motionInput.headYaw = pose.headYaw;
    this.motionInput.lastUpdate = performance.now();
    if (pose.isJumping) this.triggerJump();
    if (pose.gesture === "wave") this.triggerWave();
    if (pose.gesture === "celebrate") this.triggerCelebrate();
  }

  triggerJump() {
    const isSpace = this.currentUnit?.theme === "space";
    const gy = getTerrainHeight(this.player.root.position.x, this.player.root.position.z, isSpace);
    if (this.playerState.y <= gy + 0.65) {
      this.playerState.vy = 8.4;
      this.playerState.squash = 1.2;
      if (this.player.glbRig) this.player.glbRig.anim.play("jump", true);
      this._spawnDust(this.player.root.position.x, this.playerState.y, this.player.root.position.z, 6);
      if (this.callbacks.onJump) this.callbacks.onJump();
    }
  }

  triggerWave() {
    this.playerState.waveTimer = 1.6;
    if (this.player.glbRig) this.player.glbRig.anim.play("wave", true);
    if (this.callbacks.onWave) this.callbacks.onWave(this.nearestNpcId);
  }

  triggerCelebrate() {
    this.playerState.celebrateTimer = 2.0;
    if (this.player.glbRig) this.player.glbRig.anim.play("cheer", true);
    this.spawnConfetti(this.player.root.position.x, this.playerState.y + 2.3, this.player.root.position.z);
  }

  setNpcEmotion(npcId, emotion = "happy") {
    const target = this.npcs.find((n) => n.data.id === npcId);
    if (target) {
      target.emotion = emotion;
      target.emotionTimer = 2.6;
      if (target.glbRig) {
        target.glbRig.anim.play(emotion === "cheer" ? "cheer" : "wave", true);
      }
      if (emotion === "cheer") {
        this.spawnConfetti(target.root.position.x, target.root.position.y + 2.5, target.root.position.z);
        this.spawnJoyParticles(target.root.position.x, target.root.position.y + 2.5, target.root.position.z, "⭐");
      } else if (emotion === "happy") {
        this.spawnJoyParticles(target.root.position.x, target.root.position.y + 2.4, target.root.position.z, "💖");
      }
    }
  }

  clearWordMonster() {
    if (this.wordMonster) {
      this.scene.remove(this.wordMonster.root);
      this.wordMonster = null;
    }
    for (const sp of this.magicSpells) this.scene.remove(sp.group);
    this.magicSpells = [];
  }

  _createMonsterShieldSprite(hp, maxHp, word, icon) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 172;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "rgba(88, 28, 135, 0.92)";
    ctx.beginPath();
    ctx.roundRect(14, 14, 484, 144, 34);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#facc15";
    ctx.stroke();

    const hearts = "❤️".repeat(Math.max(0, hp)) + "🖤".repeat(Math.max(0, maxHp - hp));
    ctx.font = "900 34px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fde047";
    ctx.fillText(hearts, 256, 56);

    ctx.font = '900 46px "Nunito", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`⚡ ${icon || "✨"} ${word}`, 256, 118);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
    sp.scale.set(2.9, 0.96, 1);
    return sp;
  }

  spawnWordMonster({ hp = 3, maxHp = 3, word = "apple", icon = "🍎" } = {}) {
    this.clearWordMonster();
    const isSpace = this.currentUnit?.theme === "space";
    const mx = -2.6;
    const mz = -1.3;
    const baseY = Math.max(0, getTerrainHeight(mx, mz, isSpace));

    const root = new THREE.Group();
    root.position.set(mx, baseY, mz);

    const body = new THREE.Group();
    root.add(body);

    // Goofy, adorable, bright Nintendo purple Word-Gobbler Boss (100% kid-friendly!)
    const purpleMat = toonMat(0x9333ea, { roughness: 0.36 });
    const bellyMat = toonMat(0xfef08a, { roughness: 0.45 });
    const hornMat = toonMat(0xf59e0b, { roughness: 0.32 });
    const cheekMat = toonMat(0xf472b6, { roughness: 0.45 });

    const torso = addToonMesh(body, new THREE.SphereGeometry(1.18, 22, 18), purpleMat, {
      pos: [0, 1.38, 0],
      scale: [1.14, 1.06, 1.04],
    });
    // Cheerful yellow belly patch
    addToonMesh(body, new THREE.SphereGeometry(0.76, 16, 14), bellyMat, {
      pos: [0, 1.15, 0.62],
      scale: [1.0, 0.95, 0.55],
    });
    // Cute golden bouncy horns
    for (const sx of [-0.58, 0.58]) {
      addToonMesh(body, new THREE.ConeGeometry(0.24, 0.72, 10), hornMat, {
        pos: [sx, 2.52, 0.05],
        rot: [0.1, 0, sx > 0 ? -0.38 : 0.38],
      });
    }
    // Giant expressive googly eyes
    const pupils = [];
    for (const ex of [-0.42, 0.42]) {
      addToonMesh(body, new THREE.SphereGeometry(0.32, 14, 12), toonMat(0xffffff, { roughness: 0.2 }), {
        pos: [ex, 1.72, 0.92],
      });
      const pup = addToonMesh(body, new THREE.SphereGeometry(0.14, 10, 10), toonMat(0x111827, { roughness: 0.2 }), {
        pos: [ex, 1.72, 1.18],
      });
      pupils.push(pup);
      // Rosy cartoon cheeks
      addToonMesh(body, new THREE.SphereGeometry(0.17, 10, 8), cheekMat, {
        pos: [ex * 1.55, 1.38, 0.96],
        scale: [1.2, 0.7, 0.5],
        castShadow: false,
      });
    }
    // Silly wide smiling mouth + two cute cartoon teeth
    addToonMesh(body, new THREE.TorusGeometry(0.36, 0.08, 8, 16, Math.PI), toonMat(0x4c1d95), {
      pos: [0, 1.24, 1.06],
      rot: [0, 0, Math.PI],
      castShadow: false,
    });
    for (const tx of [-0.18, 0.18]) {
      addToonMesh(body, new THREE.ConeGeometry(0.09, 0.2, 6), toonMat(0xffffff), {
        pos: [tx, 1.24, 1.14],
        rot: [Math.PI, 0, 0],
        castShadow: false,
      });
    }
    // Waving stubby arms & bouncy feet
    const leftArm = addToonMesh(body, new THREE.CapsuleGeometry(0.22, 0.48, 6, 10), purpleMat, {
      pos: [-1.28, 1.48, 0.12],
      rot: [0, 0, 0.75],
    });
    const rightArm = addToonMesh(body, new THREE.CapsuleGeometry(0.22, 0.48, 6, 10), purpleMat, {
      pos: [1.28, 1.48, 0.12],
      rot: [0, 0, -0.75],
    });
    for (const fx of [-0.52, 0.52]) {
      addToonMesh(body, new THREE.SphereGeometry(0.34, 12, 10), hornMat, {
        pos: [fx, 0.26, 0.22],
        scale: [1.0, 0.72, 1.35],
      });
    }

    // Glowing Magic Arena Ring on the ground
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.92, 32),
      new THREE.MeshBasicMaterial({ color: 0xf472b6, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.08;
    root.add(aura);

    const shieldSprite = this._createMonsterShieldSprite(hp, maxHp, word, icon);
    shieldSprite.position.set(0, 3.65, 0);
    root.add(shieldSprite);

    this.scene.add(root);
    this.wordMonster = {
      root,
      body,
      torso,
      torsoMat: purpleMat,
      leftArm,
      rightArm,
      pupils,
      aura,
      shieldSprite,
      baseY,
      hp,
      maxHp,
      hitTimer: 0,
      defeated: false,
      defeatTimer: 0,
    };

    // Position Hero cleanly across the plaza facing the Monster!
    this.player.root.position.set(-2.6, 0, 4.2);
    this.playerState.y = Math.max(0, getTerrainHeight(-2.6, 4.2, isSpace));
    this.playerState.facing = Math.PI;
    this.spawnConfetti(mx, baseY + 2.4, mz);
  }

  updateMonsterShield(hp, maxHp, word, icon) {
    if (!this.wordMonster) return;
    this.wordMonster.hp = hp;
    this.wordMonster.maxHp = maxHp;
    if (this.wordMonster.shieldSprite) this.wordMonster.root.remove(this.wordMonster.shieldSprite);
    const sp = this._createMonsterShieldSprite(hp, maxHp, word, icon);
    sp.position.set(0, 3.65, 0);
    this.wordMonster.root.add(sp);
    this.wordMonster.shieldSprite = sp;
  }

  fireMagicSpellAtMonster(isFinalHit = false, onImpact = null) {
    if (!this.wordMonster || this.wordMonster.defeated) return;
    this.triggerWave();
    const start = new THREE.Vector3(this.player.root.position.x, this.playerState.y + 1.55, this.player.root.position.z - 0.4);
    const target = new THREE.Vector3(this.wordMonster.root.position.x, this.wordMonster.baseY + 1.5, this.wordMonster.root.position.z);

    const g = new THREE.Group();
    g.position.copy(start);
    const star = createStarMesh(0xfef08a);
    star.scale.setScalar(0.95);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
    );
    g.add(star, halo);
    this.scene.add(g);

    this.magicSpells.push({
      group: g,
      start,
      target,
      progress: 0,
      isFinalHit,
      onImpact,
    });
  }

  spawnJoyParticles(x, y, z, emoji = "⭐") {
    for (let i = 0; i < 4; i++) {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext("2d");
      ctx.font = "44px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(emoji, 32, 34);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 1 }));
      sp.position.set(x + (Math.random() - 0.5) * 1.1, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.8);
      sp.scale.setScalar(0.55);
      this.scene.add(sp);
      this.joySprites.push({ sprite: sp, vy: 1.1 + Math.random() * 0.5, life: 1.35, phase: Math.random() * 6.28 });
    }
  }

  _spawnDust(x, y, z, count = 3) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.7 }));
      m.position.set(x + (Math.random() - 0.5) * 0.5, y + 0.16, z + (Math.random() - 0.5) * 0.5);
      this.scene.add(m);
      this.dustPuffs.push({ mesh: m, vy: 0.7 + Math.random() * 0.6, life: 0.45 });
    }
  }

  spawnConfetti(x, y, z) {
    const colors = [0xff595e, 0xfacc15, 0x22c55e, 0x38bdf8, 0xc084fc];
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
      m.position.set(x, y, z);
      this.scene.add(m);
      this.confetti.push({ mesh: m, vx: (Math.random() - 0.5) * 6.5, vy: 3.2 + Math.random() * 4.8, vz: (Math.random() - 0.5) * 6.5, life: 1.4 });
    }
  }

  _detectZone(px, pz) {
    if (this.currentUnit?.theme === "space") return px > 5 ? "🪐 银河星际观测区" : "🚀 火箭发射基地";
    if (pz < -15 && Math.abs(px - riverCenterX(pz)) < 6) return "🌊 北崖清泉瀑布";
    if (px < -10 && pz < -8) return "🌾 风车山丘牧场";
    if (Math.abs(px - riverCenterX(pz)) < 2.8) return "🌉 潺潺小溪木桥";
    if (px > 7.4) return "⛲ 东区喷泉广场";
    return "🏡 西区阳光主题村落";
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const isSpace = this.currentUnit?.theme === "space";

    // 1. Player Movement across sculpted undulating terrain!
    let inputX = 0;
    let inputZ = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) inputX -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) inputX += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) inputZ -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) inputZ += 1;

    const motionFresh = performance.now() - this.motionInput.lastUpdate < 1500;
    if (motionFresh) {
      if (Math.abs(this.motionInput.leanX) > 0.14) inputX += this.motionInput.leanX;
      if (Math.abs(this.motionInput.moveZ) > 0.14) inputZ -= this.motionInput.moveZ;
    }

    const cosY = Math.cos(this.cameraRig.yaw);
    const sinY = Math.sin(this.cameraRig.yaw);
    const moveX = inputX * cosY + inputZ * sinY;
    const moveZ = -inputX * sinY + inputZ * cosY;

    const speed = 7.2;
    const mag = Math.hypot(moveX, moveZ);
    const moving = mag > 0.05;
    if (moving) {
      const nx = moveX / Math.max(mag, 1);
      const nz = moveZ / Math.max(mag, 1);
      this.player.root.position.x = THREE.MathUtils.clamp(this.player.root.position.x + nx * speed * dt, -26, 26);
      this.player.root.position.z = THREE.MathUtils.clamp(this.player.root.position.z + nz * speed * dt, -26, 26);
      this.playerState.facing = THREE.MathUtils.lerp(this.playerState.facing, Math.atan2(nx, nz), 0.18);
      this.playerState.walkCycle += dt * 13;
      this.playerState.stepDustCooldown -= dt;
      if (this.playerState.stepDustCooldown <= 0) {
        this._spawnDust(this.player.root.position.x, this.playerState.y, this.player.root.position.z, 1);
        this.playerState.stepDustCooldown = 0.28;
        if (this.callbacks.onStep) this.callbacks.onStep();
      }
    } else {
      this.playerState.walkCycle = 0;
    }

    const px = this.player.root.position.x;
    const pz = this.player.root.position.z;

    const zName = this._detectZone(px, pz);
    if (zName !== this.currentZone) {
      this.currentZone = zName;
      if (this.callbacks.onZoneChange) this.callbacks.onZoneChange(zName);
    }

    // Exact terrain height + bridge deck height!
    let groundY = Math.max(-0.25, getTerrainHeight(px, pz, isSpace));
    for (const br of this.terrainAnim?.bridges || []) {
      if (Math.abs(px - br.x) < 2.8 && Math.abs(pz - br.z) < 1.7) {
        groundY = Math.max(groundY, 0.56 * Math.cos(((px - br.x) / 2.8) * (Math.PI / 2)));
      }
    }

    const wasAir = this.playerState.y > groundY + 0.12;
    this.playerState.vy -= 19.5 * dt;
    this.playerState.y = Math.max(groundY, this.playerState.y + this.playerState.vy * dt);
    if (wasAir && this.playerState.y <= groundY + 0.04) {
      this.playerState.squash = 0.84;
      this.playerState.vy = 0;
      this._spawnDust(px, groundY, pz, 5);
    }
    this.playerState.squash = THREE.MathUtils.lerp(this.playerState.squash, 1.0, 0.18);

    this.player.bodyGroup.position.y = this.playerState.y;
    this.player.bodyGroup.rotation.y = this.playerState.facing;

    // Drive Rigged GLB Hero Skeletal Animations (`Idle` / `Running` / `Wave` / `Dance`)!
    if (this.playerState.waveTimer > 0) this.playerState.waveTimer -= dt;
    if (this.playerState.celebrateTimer > 0) this.playerState.celebrateTimer -= dt;

    if (this.player.glbRig) {
      this.player.glbRig.anim.update(dt);
      if (this.playerState.waveTimer <= 0 && this.playerState.celebrateTimer <= 0 && this.playerState.y <= groundY + 0.15) {
        this.player.glbRig.anim.play(moving ? "run" : "idle");
      }
      // Real-time Phone Pose Upper-Body Bone Mirroring (raises Hero's arms & turns head live!)
      if (motionFresh && this.player.glbRig.bones) {
        const b = this.player.glbRig.bones;
        const lRaise = Math.max(0, this.motionInput.leftArmAngle - 0.35);
        const rRaise = Math.max(0, this.motionInput.rightArmAngle - 0.35);
        if (b.leftArm && lRaise > 0.1) b.leftArm.rotation.z -= lRaise * 0.72;
        if (b.rightArm && rRaise > 0.1) b.rightArm.rotation.z += rRaise * 0.72;
        if (b.head) b.head.rotation.y += this.motionInput.headYaw * 0.65;
      }
    } else {
      // Placeholder animation while GLB streams in
      const legSwing = Math.sin(this.playerState.walkCycle) * 0.58;
      this.player.leftLeg.rotation.x = legSwing;
      this.player.rightLeg.rotation.x = -legSwing;
    }

    // Orbiting Glowing Fairy Companion gently hovering above right shoulder
    this.fairy.group.position.lerp(new THREE.Vector3(px + 0.95 + Math.cos(t * 2.1) * 0.35, this.playerState.y + 2.35 + Math.sin(t * 3.8) * 0.18, pz + Math.sin(t * 2.1) * 0.35), 0.12);
    this.fairy.lw.rotation.y = Math.sin(t * 26) * 0.75;
    this.fairy.rw.rotation.y = -Math.sin(t * 26) * 0.75;

    // 2. Cinematic Over-the-Shoulder Nintendo Follow Camera OR Demo Framing
    if (this.cameraRig.demoTarget && this.cameraRig.demoLookAt) {
      this.camera.position.lerp(this.cameraRig.demoTarget, 0.08);
      this.camera.lookAt(this.cameraRig.demoLookAt);
    } else {
      const dist = this.cameraRig.zoomMode === "wide" ? 13.6 : 9.1;
      const camH = this.cameraRig.zoomMode === "wide" ? 7.8 : 5.15;
      this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, px + Math.sin(this.cameraRig.yaw) * dist, 0.08);
      this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, pz + Math.cos(this.cameraRig.yaw) * dist, 0.08);
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.playerState.y + camH, 0.08);
      this.camera.lookAt(px, this.playerState.y + 0.52, pz - 2.1 * Math.cos(this.cameraRig.yaw));
    }

    // 3. Terrain & Wildlife Skeletal Animations
    if (this.terrainAnim) {
      if (this.terrainAnim.waterTex) this.terrainAnim.waterTex.offset.y -= dt * 0.3;
      if (this.terrainAnim.fallTex) this.terrainAnim.fallTex.offset.y -= dt * 1.25;
      for (const f of this.terrainAnim.splashFoam) f.mesh.scale.setScalar(0.85 + Math.sin(t * 6 + f.phase) * 0.22);
      for (const koi of this.terrainAnim.koiFish) {
        const kz = koi.zCenter + Math.sin(t * 0.65 + koi.phase) * 3.8;
        const kx = riverCenterX(kz) + Math.cos(t * 1.2 + koi.phase) * 0.9;
        koi.group.position.set(kx, -0.32, kz);
        koi.group.rotation.y = Math.cos(t * 0.65 + koi.phase) > 0 ? 0 : Math.PI;
        koi.tail.rotation.y = Math.sin(t * 12 + koi.phase) * 0.45;
      }
      if (this.terrainAnim.grass && Math.floor(t * 30) % 2 === 0) {
        const { mesh, placements, dummy } = this.terrainAnim.grass;
        for (let i = 0; i < placements.length; i++) {
          const pl = placements[i];
          dummy.position.set(pl.x, pl.y, pl.z);
          dummy.rotation.set(Math.sin(t * 2.2 + pl.x * 0.25 + pl.z * 0.2) * 0.14, pl.rotY, 0);
          dummy.scale.setScalar(pl.sc);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      if (this.terrainAnim.motes) this.terrainAnim.motes.rotation.y = t * 0.03;
    }

    for (const w of this.glbWildlife) {
      w.rig.anim.update(dt);
      w.update(t, dt);
    }

    if (this.windmill) this.windmill.hub.rotation.z -= dt * 0.85;
    if (this.fountain) {
      for (const d of this.fountain.drops) {
        const cyc = (t * 1.45 + d.offset) % 1;
        const r = 0.25 + cyc * 1.55;
        d.mesh.position.set(Math.cos(d.angle) * r, 2.45 + Math.sin(cyc * Math.PI) * 0.95 - cyc * 1.8, Math.sin(d.angle) * r);
      }
    }
    if (this.balloon) {
      this.balloon.group.position.y = this.balloon.baseY + Math.sin(t * 0.6) * 1.2;
      this.balloon.group.position.x = this.balloon.baseX + Math.sin(t * 0.22) * 3.5;
    }
    if (this.themeAnim) {
      for (const c of this.themeAnim.creatures) c.update(t, dt);
      for (const sm of this.themeAnim.smokePuffs) {
        const cyc = (t * 0.35 + sm.offset) % 1;
        sm.mesh.position.set(sm.baseX + Math.sin(cyc * 4) * 0.35, sm.baseY + cyc * 3.2, sm.baseZ);
        sm.mesh.scale.setScalar(0.6 + cyc * 1.15);
        sm.mesh.material.opacity = (1 - cyc) * 0.65;
      }
      if (this.themeAnim.campfireFlame) this.themeAnim.campfireFlame.scale.set(1 + Math.sin(t * 14) * 0.1, 1 + Math.cos(t * 18) * 0.2, 1 + Math.sin(t * 14) * 0.1);
      if (this.themeAnim.rocketFlame) this.themeAnim.rocketFlame.scale.y = 0.85 + Math.sin(t * 25) * 0.25;
      for (const orb of this.themeAnim.orbiters) orb.group.rotation.y = t * 0.4;
    }
    for (const c of this.clouds) {
      c.position.x += dt * 0.32;
      if (c.position.x > 38) c.position.x = -38;
    }
    for (const bf of this.butterflies) {
      const a = t * 1.4 + bf.phase;
      bf.group.position.set(bf.baseX + Math.sin(a) * 1.6, bf.baseY + Math.sin(a * 2.3) * 0.35, bf.baseZ + Math.cos(a) * 1.3);
      bf.lw.rotation.y = Math.sin(t * 22 + bf.phase) * 0.85;
      bf.rw.rotation.y = -Math.sin(t * 22 + bf.phase) * 0.85;
    }

    // 4. Rigged GLB NPCs
    let closest = null;
    let closestDist = Infinity;
    for (const npc of this.npcs) {
      const dist = npc.root.position.distanceTo(this.player.root.position);
      if (dist < closestDist) {
        closestDist = dist;
        closest = npc;
      }
      if (npc.lookTarget) {
        npc.body.rotation.y = THREE.MathUtils.lerp(npc.body.rotation.y, Math.atan2(npc.lookTarget.x - npc.root.position.x, npc.lookTarget.z - npc.root.position.z), 0.14);
      } else if (dist < 7.5) {
        npc.body.rotation.y = THREE.MathUtils.lerp(npc.body.rotation.y, Math.atan2(px - npc.root.position.x, pz - npc.root.position.z), 0.1);
      }

      if (npc.glbRig) {
        npc.glbRig.anim.update(dt);
        // Expressive talking head nod & friendly cadence on KayKit rigged NPCs!
        if (npc.isTalking && npc.glbRig.bones?.head) {
          npc.glbRig.bones.head.rotation.x += Math.sin(t * 14) * 0.14;
          npc.glbRig.bones.head.rotation.y += Math.cos(t * 7) * 0.1;
        }
        if (npc.emotionTimer > 0) {
          npc.emotionTimer -= dt;
          if (npc.emotionTimer <= 0 && !npc.isTalking) npc.glbRig.anim.play("idle");
        }
      } else {
        if (npc.isTalking) npc.mouth.scale.y = 0.35 + Math.abs(Math.sin(t * 17)) * 1.15;
      }

      const active = dist < 4.9;
      npc.ring.material.color.setHex(active ? 0xfacc15 : 0x38bdf8);
      npc.ring.scale.setScalar(active ? 1.12 + Math.sin(t * 5) * 0.06 : 1.0);
      npc.talkIndicator.visible = active && !npc.speechBubble;
      if (npc.talkIndicator.visible) npc.talkIndicator.position.y = 3.6 + Math.sin(t * 6) * 0.14;
    }

    const nearId = closest && closestDist < 5.0 ? closest.data.id : null;
    if (nearId !== this.nearestNpcId) {
      this.nearestNpcId = nearId;
      if (this.callbacks.onNearNpcChange) this.callbacks.onNearNpcChange(closest && nearId ? closest.data : null);
    }

    // 5b. Animate 3D Word Monster Boss & Flying Rainbow Magic Star-Beams!
    if (this.wordMonster) {
      const m = this.wordMonster;
      if (m.defeated) {
        m.defeatTimer += dt;
        m.body.rotation.y += dt * 14;
        const sc = Math.max(0.01, 1 - m.defeatTimer * 1.45);
        m.body.scale.setScalar(sc);
        m.body.position.y = m.defeatTimer * 2.2;
        if (m.defeatTimer > 0.72) {
          this.clearWordMonster();
        }
      } else {
        m.aura.rotation.z = t * 1.6;
        m.leftArm.rotation.z = 0.75 + Math.sin(t * 6.5) * 0.35;
        m.rightArm.rotation.z = -0.75 - Math.sin(t * 6.5) * 0.35;
        if (m.hitTimer > 0) {
          m.hitTimer -= dt;
          const wobble = Math.sin(m.hitTimer * 36);
          m.body.scale.set(1.22 + wobble * 0.14, 0.74 - wobble * 0.12, 1.22);
          m.body.rotation.y = wobble * 0.45;
          m.torsoMat.color.setHex(Math.floor(m.hitTimer * 18) % 2 === 0 ? 0xfacc15 : 0xec4899);
        } else {
          m.body.position.y = Math.abs(Math.sin(t * 3.4)) * 0.42;
          m.body.scale.set(1 + Math.sin(t * 6.8) * 0.05, 1 - Math.sin(t * 6.8) * 0.05, 1);
          m.body.rotation.y = Math.sin(t * 1.6) * 0.22;
          m.torsoMat.color.setHex(0x9333ea);
        }
      }
    }

    for (let i = this.magicSpells.length - 1; i >= 0; i--) {
      const sp = this.magicSpells[i];
      sp.progress += dt * 2.4;
      const u = Math.min(1, sp.progress);
      sp.group.position.lerpVectors(sp.start, sp.target, u);
      sp.group.position.y += Math.sin(u * Math.PI) * 1.4;
      sp.group.rotation.z += dt * 14;
      sp.group.rotation.y += dt * 10;
      if (Math.random() < 0.65) {
        this._spawnDust(sp.group.position.x, sp.group.position.y, sp.group.position.z, 1);
      }
      if (u >= 1) {
        this.scene.remove(sp.group);
        this.magicSpells.splice(i, 1);
        if (this.wordMonster && !this.wordMonster.defeated) {
          this.wordMonster.hitTimer = 0.65;
          this.spawnConfetti(sp.target.x, sp.target.y + 0.8, sp.target.z);
          this.spawnJoyParticles(sp.target.x, sp.target.y + 1.0, sp.target.z, sp.isFinalHit ? "🏆" : "⭐");
          if (sp.isFinalHit) {
            this.wordMonster.defeated = true;
            this.wordMonster.defeatTimer = 0;
            this.spawnConfetti(sp.target.x, sp.target.y + 1.4, sp.target.z);
            this.triggerCelebrate();
          }
        }
        if (sp.onImpact) sp.onImpact();
      }
    }

    // 5. Collectibles & Particles
    for (const blk of this.questionBlocks) {
      blk.mesh.rotation.y = Math.sin(t * 1.4 + blk.group.position.x) * 0.18;
      if (blk.bounce > 0) {
        blk.bounce = Math.max(0, blk.bounce - dt * 4);
        blk.group.position.y = blk.baseY + Math.sin(blk.bounce * Math.PI) * 0.65;
      } else {
        blk.group.position.y = blk.baseY + Math.sin(t * 2.5 + blk.group.position.x) * 0.1;
      }
      if (!blk.hit && Math.hypot(blk.group.position.x - px, blk.group.position.z - pz) < 1.55) {
        blk.hit = true;
        blk.bounce = 1;
        blk.mesh.material = toonMat(0x94a3b8);
        this.spawnConfetti(blk.group.position.x, blk.group.position.y + 0.8, blk.group.position.z);
        if (this.callbacks.onCollectBlock) this.callbacks.onCollectBlock(blk.word);
      }
    }
    for (const c of this.coins) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 3.5;
      if (Math.hypot(c.mesh.position.x - px, c.mesh.position.z - pz) < 1.35) {
        c.collected = true;
        c.mesh.visible = false;
        this.spawnConfetti(c.mesh.position.x, c.mesh.position.y + 0.4, c.mesh.position.z);
        if (this.callbacks.onCollectCoin) this.callbacks.onCollectCoin();
      }
    }
    for (const s of this.stars) {
      if (s.collected) continue;
      s.mesh.rotation.y += dt * 2.4;
      s.group.position.y = s.baseY + Math.sin(t * 3 + s.group.position.x) * 0.22;
      if (Math.hypot(s.group.position.x - px, s.group.position.z - pz) < 1.55) {
        s.collected = true;
        s.group.visible = false;
        this.spawnConfetti(s.group.position.x, s.group.position.y, s.group.position.z);
        if (this.callbacks.onCollectWordStar) this.callbacks.onCollectWordStar(s.word);
      }
    }
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const p = this.confetti[i];
      p.life -= dt;
      p.vy -= 9.5 * dt;
      p.mesh.position.set(p.mesh.position.x + p.vx * dt, p.mesh.position.y + p.vy * dt, p.mesh.position.z + p.vz * dt);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.confetti.splice(i, 1);
      }
    }
    for (let i = this.joySprites.length - 1; i >= 0; i--) {
      const j = this.joySprites[i];
      j.life -= dt;
      j.sprite.position.y += j.vy * dt;
      j.sprite.position.x += Math.sin(t * 5 + j.phase) * dt * 0.35;
      j.sprite.material.opacity = Math.max(0, Math.min(1, j.life));
      if (j.life <= 0) {
        this.scene.remove(j.sprite);
        this.joySprites.splice(i, 1);
      }
    }
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const d = this.dustPuffs[i];
      d.life -= dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.scale.addScalar(dt * 1.4);
      d.mesh.material.opacity = Math.max(0, d.life * 1.5);
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.dustPuffs.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
