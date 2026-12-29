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
  buildCompanionPet,
  buildFairyCompanion,
  buildHeroAccessoryGroup,
  createSpeechBubbleSprite,
} from "./world-characters.js";

const HERO_CLASS_MODELS = {
  ranger: ASSET_URLS.heroAdventurer,
  mage: ASSET_URLS.npcMage,
  knight: ASSET_URLS.npcKnight,
  explorer: ASSET_URLS.npcRogue,
  guardian: ASSET_URLS.npcBarbarian,
};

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

function createGoldCoin(x, y, z, value = 1) {
  // Multi-color Zelda Rupee Gem (Green=1, Blue=5, Red=10)!
  const g = new THREE.Group();
  g.position.set(x, y + 1.05, z);
  const col = value >= 10 ? 0xef4444 : value >= 5 ? 0x38bdf8 : 0x22c55e;
  const em = value >= 10 ? 0xb91c1c : value >= 5 ? 0x0284c7 : 0x15803d;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.45 })
  );
  gem.scale.set(0.75, 1.38, 0.52);
  gem.castShadow = true;
  g.add(gem);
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
    this.trickster = null;
    this.tricksterEnabled = true;
    this.tricksterBubble = null;
    this.nearTrickster = false;
    // Zelda Hyrule Open-World Interactive Systems
    this.zeldaChests = [];
    this.koroks = [];
    this.windGeysers = [];
    this.skyRings = [];
    this.cookingStation = null;
    this.sheikahShrine = null;
    this.stamina = 1.0;
    this.gliding = false;
    this.lastStaminaUi = 1.0;
    this.ridingHorse = false;
    this.mountHorse = null;
    this.windmill = null;
    this.fountain = null;
    this.balloon = null;
    this.currentUnit = null;
    this.timeOfDay = "day";
    this.currentZone = "";
    this.heroTint = "#10b981";
    this.avatarStyle = { heroClass: "ranger", tunicColor: "#10b981", hat: "none", backProp: "none", petType: "floppy", petName: "Floppy" };
    this.heroAccessory = null;
    this.pet = null;
    this.weatherMode = "sunny";
    this.weatherParticles = null;

    // Build Hero container (starts with lightweight placeholder, instantly upgrades to rigged GLB!)
    this.player = buildAdventureHero();
    this.player.glbRig = null;
    this.player.root.position.set(-2.6, 0, 4.2);
    this.scene.add(this.player.root);
    this.paraglider = this._createZeldaParaglider();
    this.paraglider.userData.keepVisible = true;
    this.paraglider.visible = false;
    this.player.bodyGroup.add(this.paraglider);
    this._upgradeHeroToGlb();
    this.setCompanionPet(this.avatarStyle.petType, this.avatarStyle.petName);

    this.fairy = buildFairyCompanion();
    this.scene.add(this.fairy.group);

    this.playerState = { vy: 0, y: 0, facing: Math.PI, waveTimer: 0, celebrateTimer: 0, walkCycle: 0, squash: 1, blinkTimer: 3.0, stepDustCooldown: 0, isMoving: false };
    this.motionInput = {
      leanX: 0,
      moveZ: 0,
      leftArmAngle: 0.15,
      rightArmAngle: 0.15,
      headYaw: 0,
      isGliding: false,
      isSprinting: false,
      lastUpdate: 0,
    };
    this.cameraRig = { yaw: 0, zoomMode: "normal", demoTarget: null, demoLookAt: null };
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.keys = new Set();
    this.nearestNpcId = null;
    this.clock = new THREE.Clock();

    this._bindEvents();
    this._animate();
  }

  _createZeldaParaglider() {
    const g = new THREE.Group();
    g.position.set(0, 2.38, -0.05);
    const wood = toonMat(0x92400e, { roughness: 0.78 });
    const sail = toonMat(0xfef3c7, { roughness: 0.55, side: THREE.DoubleSide });
    const trim = toonMat(0x16a34a, { roughness: 0.55 });
    // Center handle + spreader bars
    addToonMesh(g, new THREE.CylinderGeometry(0.04, 0.04, 1.35, 8), wood, { pos: [0, -0.32, 0], rot: [0, 0, Math.PI / 2], castShadow: false });
    addToonMesh(g, new THREE.CylinderGeometry(0.04, 0.04, 2.65, 8), wood, { pos: [0, 0.14, 0], rot: [0, 0, Math.PI / 2] });
    for (const sx of [-0.55, 0.55]) {
      addToonMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.56, 6), wood, { pos: [sx, -0.1, 0], rot: [0, 0, sx > 0 ? -0.35 : 0.35], castShadow: false });
    }
    // Arched cloth glider canopy
    addToonMesh(g, new THREE.BoxGeometry(2.75, 0.06, 1.15), sail, { pos: [0, 0.22, 0.05], rot: [0.08, 0, 0] });
    addToonMesh(g, new THREE.BoxGeometry(2.8, 0.07, 0.16), trim, { pos: [0, 0.25, -0.48], rot: [0.08, 0, 0], castShadow: false });
    addToonMesh(g, new THREE.BoxGeometry(2.8, 0.07, 0.16), trim, { pos: [0, 0.18, 0.58], rot: [0.08, 0, 0], castShadow: false });
    return g;
  }

  async _upgradeHeroToGlb(customUrl = "") {
    const classModel = HERO_CLASS_MODELS[this.avatarStyle?.heroClass] || ASSET_URLS.heroAdventurer;
    const urls = [customUrl, classModel, ASSET_URLS.heroAdventurer, ASSET_URLS.robotExpressive].filter(Boolean);
    const rig = await loadRiggedModel(urls, { targetHeight: 2.15, tintColor: this.heroTint });
    if (!rig) return;
    // Remove older GLB if switching
    if (this.player.glbRig) {
      this.player.bodyGroup.remove(this.player.glbRig.group);
    }
    // Hide primitive spheres/cylinders while keeping sprite tags, paraglider & wearable wardrobe accessories!
    this.player.bodyGroup.children.forEach((ch) => {
      if (!ch.isSprite && !ch.userData?.keepVisible) ch.visible = false;
    });
    this.player.bodyGroup.add(rig.group);
    this.player.glbRig = rig;
    if (this.ridingHorse) rig.group.position.y = 0.88;
  }

  applyAvatarStyle(style = {}) {
    const merged = { ...this.avatarStyle, ...(style || {}) };
    const needModelReload =
      merged.heroClass !== this.avatarStyle.heroClass ||
      merged.tunicColor !== this.avatarStyle.tunicColor;
    this.avatarStyle = merged;
    if (merged.tunicColor) {
      this.heroTint = merged.tunicColor;
      if (this.player.tunicMat) this.player.tunicMat.color.set(merged.tunicColor);
    }
    // Rebuild 3D Wearable Wardrobe Accessories (Hat + Back Prop)
    if (this.heroAccessory?.group) {
      this.player.bodyGroup.remove(this.heroAccessory.group);
      this.heroAccessory = null;
    }
    this.heroAccessory = buildHeroAccessoryGroup(merged);
    this.player.bodyGroup.add(this.heroAccessory.group);

    // Rebuild 3D Companion Pet
    this.setCompanionPet(merged.petType || "none", merged.petName || "Floppy");
    if (needModelReload) {
      this._upgradeHeroToGlb(this.currentUnit?.heroGlbUrl || "");
    }
  }

  setCompanionPet(petType = "floppy", petName = "Floppy") {
    if (this.pet?.root) {
      this.scene.remove(this.pet.root);
      this.pet = null;
    }
    if (!petType || petType === "none") return;
    const petObj = buildCompanionPet(petType, petName);
    if (!petObj) return;
    const px = this.player?.root?.position?.x || -2.6;
    const pz = this.player?.root?.position?.z || 4.2;
    petObj.root.position.set(px - 1.45, this.playerState?.y || 0, pz + 0.9);
    this.scene.add(petObj.root);
    this.pet = petObj;
  }

  triggerPetCheer() {
    if (!this.pet) return;
    this.pet.cheerTimer = 1.6;
    const p = this.pet.root.position;
    this.spawnJoyParticles(p.x, p.y + 1.4, p.z, this.pet.petType === "floppy" ? "🐾" : "💖");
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
      if (e.code === "KeyF") this.toggleHorseMount();
      if (e.code === "KeyH") this.triggerFairyHint();
      if (e.code === "KeyW" && e.altKey) this.cycleWeather();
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

    // 0. Check click on Companion Pet -> pet cheers joyfully!
    if (this.pet && this.raycaster.intersectObject(this.pet.root, true).length > 0) {
      this.triggerPetCheer();
      if (this.callbacks.onClickPet) this.callbacks.onClickPet(this.pet);
      return;
    }

    // 0b. Check click on the North Clearing KayKit Trickster!
    if (this.trickster && this.tricksterEnabled) {
      if (this.raycaster.intersectObject(this.trickster.root, true).length > 0) {
        if (this.callbacks.onClickTrickster) this.callbacks.onClickTrickster();
        return;
      }
    }

    // 0b. Check click on Zelda Treasure Chests, Korok Leaf Rings, Cooking Pot, or Ancient Sheikah Shrine!
    for (const ch of this.zeldaChests) {
      if (!ch.opened && this.raycaster.intersectObject(ch.group, true).length > 0) {
        this.openZeldaChest(ch);
        return;
      }
    }
    for (const kr of this.koroks) {
      if (!kr.found && this.raycaster.intersectObject(kr.group, true).length > 0) {
        this.discoverKorok(kr);
        return;
      }
    }
    if (this.cookingStation && this.raycaster.intersectObject(this.cookingStation.group, true).length > 0) {
      if (this.callbacks.onInteractCookingPot) this.callbacks.onInteractCookingPot();
      return;
    }
    if (this.sheikahShrine && this.raycaster.intersectObject(this.sheikahShrine.group, true).length > 0) {
      this.startShrineFocus();
      if (this.callbacks.onApproachShrine) this.callbacks.onApproachShrine();
      return;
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

  setWeather(mode = "sunny") {
    this.weatherMode = mode;
    if (this.weatherParticles) {
      this.scene.remove(this.weatherParticles.points);
      this.weatherParticles = null;
    }
    if (mode === "sunny") return;

    const count = mode === "rain" ? 320 : 220;
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 44;
      arr[i * 3 + 1] = Math.random() * 18;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const color = mode === "rain" ? 0x7dd3fc : mode === "snow" ? 0xffffff : 0xf9a8d4;
    const size = mode === "rain" ? 0.16 : mode === "snow" ? 0.26 : 0.28;
    const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.88 });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.weatherParticles = { points, mode, count };
  }

  cycleWeather() {
    const order = ["sunny", "rain", "sakura", "snow"];
    const next = order[(order.indexOf(this.weatherMode) + 1) % order.length];
    this.setWeather(next);
    if (this.callbacks.onWeatherChange) this.callbacks.onWeatherChange(next);
    return next;
  }

  triggerFairyHint() {
    const px = this.player.root.position.x;
    const pz = this.player.root.position.z;
    const targets = [
      ...this.koroks.filter((k) => !k.found).map((k) => ({ x: k.x, z: k.z, label: `🌰 呀哈哈精灵（${k.hint} · ${k.word}）`, en: `Hey! Listen! Look near the glowing leaf ring for ${k.word}!` })),
      ...this.zeldaChests.filter((c) => !c.opened).map((c) => ({ x: c.x, z: c.z, label: `🎁 黄金宝箱（${c.word}）`, en: `Hey! Listen! Open the glowing treasure chest!` })),
      ...(this.sheikahShrine && !this.sheikahShrine.unlocked ? [{ x: this.sheikahShrine.x, z: this.sheikahShrine.z, label: "🔮 东侧高地古代英语神庙", en: "Hey! Listen! Visit the glowing blue Shrine!" }] : []),
    ];
    if (!targets.length) {
      if (this.callbacks.onFairyHint) this.callbacks.onFairyHint({ label: "🏆 全部海拉鲁秘宝已探索完毕！", en: "Amazing! You found every secret in Hyrule!" });
      return;
    }
    targets.sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz));
    const best = targets[0];
    this.playerState.facing = Math.atan2(best.x - px, best.z - pz);
    this.spawnJoyParticles(this.fairy.group.position.x, this.fairy.group.position.y + 0.3, this.fairy.group.position.z, "🧚");
    if (this.callbacks.onFairyHint) this.callbacks.onFairyHint(best);
  }

  setTimeOfDay(mode = "day") {
    this.timeOfDay = mode;
    if (this.currentUnit?.theme === "space" || this.currentUnit?.theme === "ocean") return;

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
    const isSpace = this.currentUnit?.theme === "space";
    const spots = {
      village: [-2.8, 3.6],
      plaza: [10.4, -2.5],
      windmill: [-12.5, -9.5],
      cook: [-5.6, 1.4],
      shrine: [12.4, -9.8],
      waterfall: isSpace ? [10.5, -11.5] : [-1.2, -13.8],
    };
    const pt = spots[zoneKey];
    if (!pt) return;
    const ty = getTerrainHeight(pt[0], pt[1], isSpace);
    this.player.root.position.set(pt[0], 0, pt[1]);
    this.playerState.y = Math.max(0, ty);
    this.playerState.vy = 0;
    this.gliding = false;
    if (zoneKey === "waterfall" || zoneKey === "shrine") this.playerState.facing = Math.PI;
    if (zoneKey === "cook") this.playerState.facing = -Math.PI * 0.65;
    this.spawnConfetti(pt[0], this.playerState.y + 2.0, pt[1]);
  }

  async toggleHorseMount() {
    this.ridingHorse = !this.ridingHorse;
    if (this.ridingHorse) {
      this.gliding = false;
      if (!this.mountHorse) {
        const rig = await loadRiggedModel([ASSET_URLS.horse], { targetHeight: 1.92 });
        if (rig) {
          rig.group.position.set(0, 0, 0);
          this.player.bodyGroup.add(rig.group);
          this.mountHorse = rig;
        }
      }
      if (this.mountHorse) this.mountHorse.group.visible = true;
      if (this.player.glbRig) this.player.glbRig.group.position.y = 0.96;
      this.spawnConfetti(this.player.root.position.x, this.playerState.y + 1.8, this.player.root.position.z);
    } else {
      if (this.mountHorse) this.mountHorse.group.visible = false;
      if (this.player.glbRig) this.player.glbRig.group.position.y = 0;
    }
    if (this.callbacks.onHorseMountChange) this.callbacks.onHorseMountChange(this.ridingHorse);
    return this.ridingHorse;
  }

  startShrineFocus() {
    if (!this.sheikahShrine) return;
    const sx = this.sheikahShrine.x;
    const sy = this.sheikahShrine.y;
    const sz = this.sheikahShrine.z;
    const isSpace = this.currentUnit?.theme === "space";
    const hx = sx - 1.2;
    const hz = sz + 3.8;
    this.player.root.position.set(hx, 0, hz);
    this.playerState.y = Math.max(0, getTerrainHeight(hx, hz, isSpace));
    this.playerState.vy = 0;
    this.playerState.facing = Math.atan2(sx - hx, sz - hz);
    this.cameraRig.demoTarget = new THREE.Vector3(sx - 2.4, sy + 3.4, sz + 6.2);
    this.cameraRig.demoLookAt = new THREE.Vector3(sx, sy + 1.75, sz);
  }

  unlockShrine() {
    if (!this.sheikahShrine || this.sheikahShrine.unlocked) return;
    this.sheikahShrine.unlocked = true;
    const s = this.sheikahShrine;
    s.runeRing.material.color.setHex(0xfacc15);
    s.beamMat.color.setHex(0xfde047);
    s.beamMat.opacity = 0.36;
    s.orbMat.color.setHex(0xfacc15);
    s.orbMat.emissive.setHex(0xf59e0b);
    this.spawnConfetti(s.x, s.y + 3.2, s.z);
    this.spawnJoyParticles(s.x, s.y + 3.4, s.z, "🔮");
    this.triggerCelebrate();
  }

  playCookingPotBounce() {
    if (!this.cookingStation) return;
    this.cookingStation.cookTimer = 1.6;
    this.spawnConfetti(this.cookingStation.x, this.cookingStation.y + 1.5, this.cookingStation.z);
    this.spawnJoyParticles(this.cookingStation.x, this.cookingStation.y + 1.7, this.cookingStation.z, "💖");
    this.triggerCelebrate();
  }

  openZeldaChest(chest) {
    if (!chest || chest.opened) return;
    chest.opened = true;
    chest.ring.material.color.setHex(0x94a3b8);
    chest.ring.material.opacity = 0.22;
    chest.gem.visible = true;
    chest.popTimer = 1.4;
    this.spawnConfetti(chest.x, chest.y + 1.4, chest.z);
    this.spawnJoyParticles(chest.x, chest.y + 1.6, chest.z, "💎");
    this.triggerCelebrate();
    if (this.callbacks.onOpenChest) this.callbacks.onOpenChest(chest);
  }

  discoverKorok(kr) {
    if (!kr || kr.found) return;
    kr.found = true;
    kr.spirit.visible = true;
    kr.popTimer = 1.2;
    kr.ring.material.color.setHex(0x4ade80);
    this.spawnConfetti(kr.x, kr.y + 1.2, kr.z);
    this.spawnJoyParticles(kr.x, kr.y + 1.5, kr.z, "🌰");
    if (this.callbacks.onFindKorok) this.callbacks.onFindKorok(kr);
  }

  async _spawnZeldaAdventureLandmarks(unit, loadId) {
    const isSpace = unit.theme === "space";
    const words = [...new Set((unit.targetWords || ["apple", "banana", "orange", "strawberry"]).filter(Boolean))];

    // 1. Hyrule Village Campfire & Sculpted Cooking Pot Station ([-7.2, 0.2])
    const cx = -7.2;
    const cz = 0.2;
    const cy = Math.max(0, getTerrainHeight(cx, cz, isSpace));
    const cookGroup = new THREE.Group();
    cookGroup.position.set(cx, cy, cz);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      addToonMesh(cookGroup, new THREE.DodecahedronGeometry(0.24, 0), toonMat(0x78716c, { flatShading: true }), {
        pos: [Math.cos(a) * 0.85, 0.14, Math.sin(a) * 0.85],
      });
    }
    const flame = addToonMesh(
      cookGroup,
      new THREE.ConeGeometry(0.45, 0.9, 8),
      toonMat(0xf97316, { emissive: 0xf59e0b, emissiveIntensity: 0.95 }),
      { pos: [0, 0.45, 0], castShadow: false }
    );
    const potHolder = new THREE.Group();
    potHolder.position.set(0, 0.55, 0);
    cookGroup.add(potHolder);
    const potModel = await loadStaticProp(ASSET_URLS.zeldaCookingPot, { targetHeight: 0.95 });
    if (loadId !== this.loadToken) return;
    if (potModel) {
      potHolder.add(potModel);
    } else {
      addToonMesh(potHolder, new THREE.SphereGeometry(0.55, 14, 12), toonMat(0x334155), { pos: [0, 0.38, 0], scale: [1.1, 0.85, 1.1] });
    }
    const cookLabel = createTextSprite("🍲 英语烹饪锅", "#fef3c7", "#9a3412", 38);
    cookLabel.position.set(0, 2.25, 0);
    cookLabel.scale.set(1.75, 0.48, 1);
    cookGroup.add(cookLabel);
    this.worldGroup.add(cookGroup);
    this.cookingStation = { group: cookGroup, potHolder, flame, x: cx, y: cy, z: cz, cookTimer: 0 };

    // 2. Ancient Sheikah English Shrine on East Highland ([14.2, -13.4])
    const sx = 14.2;
    const sz = -13.4;
    const sy = Math.max(0, getTerrainHeight(sx, sz, isSpace));
    const shrineGroup = new THREE.Group();
    shrineGroup.position.set(sx, sy, sz);

    const tower = await loadStaticProp(ASSET_URLS.zeldaShrineTower, { targetHeight: 6.4 });
    if (loadId !== this.loadToken) return;
    if (tower) shrineGroup.add(tower);
    else addToonMesh(shrineGroup, new THREE.ConeGeometry(2.1, 5.8, 6), toonMat(0x334155), { pos: [0, 2.9, 0] });

    // Flanking Ancient Stone Pillars
    for (const px of [-2.4, 2.4]) {
      const pil = await loadStaticProp(ASSET_URLS.zeldaPillar, { targetHeight: 2.8 });
      if (pil && loadId === this.loadToken) {
        pil.position.set(px, 0, 1.8);
        shrineGroup.add(pil);
      }
    }
    // Glowing Sheikah Cyan Rune Ring + Tall Skyward Beacon Beam + Floating Spirit Orb
    const runeRing = new THREE.Mesh(
      new THREE.RingGeometry(2.3, 2.75, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.1;
    shrineGroup.add(runeRing);

    const beamMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.35, 22, 16, 1, true), beamMat);
    beam.position.set(0, 11.2, 0);
    shrineGroup.add(beam);

    const orbMat = toonMat(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.9, roughness: 0.15 });
    const orb = addToonMesh(shrineGroup, new THREE.OctahedronGeometry(0.55, 1), orbMat, { pos: [0, 2.6, 2.05], castShadow: false });
    const shrineLabel = createTextSprite("🔮 古代英语神庙", "#e0f2fe", "#0369a1", 36);
    shrineLabel.position.set(0, 7.2, 0);
    shrineLabel.scale.set(2.35, 0.62, 1);
    shrineGroup.add(shrineLabel);
    this.worldGroup.add(shrineGroup);
    this.sheikahShrine = { group: shrineGroup, runeRing, beamMat, orb, orbMat, x: sx, y: sy, z: sz, unlocked: false };

    // 3. Three Sculpted KayKit Gold Treasure Chests across Hyrule!
    const chestSpots = [
      { x: -9.4, z: -5.8, rotY: 0.65, url: ASSET_URLS.zeldaChestGold, word: words[0] || "apple" },
      { x: 15.6, z: -3.8, rotY: -0.9, url: ASSET_URLS.zeldaChest, word: words[1] || "banana" },
      { x: 1.0, z: 7.4, rotY: 2.6, url: ASSET_URLS.zeldaChestGold, word: words[2] || "orange" },
    ];
    for (let i = 0; i < chestSpots.length; i++) {
      const sp = chestSpots[i];
      const gy = Math.max(0, getTerrainHeight(sp.x, sp.z, isSpace));
      const cg = new THREE.Group();
      cg.position.set(sp.x, gy, sp.z);
      const model = await loadStaticProp(sp.url, { targetHeight: 1.05 });
      if (loadId !== this.loadToken) return;
      if (model) {
        model.rotation.y = sp.rotY;
        cg.add(model);
      } else {
        addToonMesh(cg, new THREE.BoxGeometry(1.1, 0.78, 0.8), toonMat(0xd97706), { pos: [0, 0.39, 0] });
      }
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.88, 1.08, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.07;
      cg.add(ring);

      const gem = addToonMesh(cg, new THREE.OctahedronGeometry(0.35, 0), toonMat(0x22c55e, { emissive: 0x16a34a, emissiveIntensity: 0.65 }), {
        pos: [0, 1.5, 0],
        scale: [0.75, 1.35, 0.55],
      });
      gem.visible = false;
      this.worldGroup.add(cg);
      this.zeldaChests.push({ id: `chest-${i}`, word: sp.word, group: cg, ring, gem, x: sp.x, y: gy, z: sp.z, opened: false, popTimer: 0 });
    }

    // 4. Three Hidden Korok Leaf Spirits (呀哈哈！隐藏单词小精灵!)
    const korokSpots = [
      { x: -6.4, z: 3.6, hint: "花环旁边", word: words[0] || "apple" },
      { x: 9.2, z: 3.6, hint: "东桥草地", word: words[1] || "banana" },
      { x: -12.0, z: -9.8, hint: "风车山坡", word: words[3] || words[2] || "strawberry" },
    ];
    for (let i = 0; i < korokSpots.length; i++) {
      const ks = korokSpots[i];
      const gy = Math.max(0, getTerrainHeight(ks.x, ks.z, isSpace));
      const kg = new THREE.Group();
      kg.position.set(ks.x, gy, ks.z);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 0.96, 20),
        new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.07;
      kg.add(ring);

      // Cute 3D Korok Leaf Spirit (pops up with "Ya-ha-ha!" when discovered!)
      const spirit = new THREE.Group();
      addToonMesh(spirit, new THREE.CapsuleGeometry(0.28, 0.42, 6, 10), toonMat(0xa16207), { pos: [0, 0.52, 0] });
      addToonMesh(spirit, new THREE.SphereGeometry(0.4, 12, 10), toonMat(0x22c55e), { pos: [0, 0.72, 0.22], scale: [1.1, 1.25, 0.25] });
      for (const ex of [-0.12, 0.12]) {
        addToonMesh(spirit, new THREE.SphereGeometry(0.055, 6, 6), toonMat(0x111827), { pos: [ex, 0.76, 0.34], castShadow: false });
      }
      const propLeaf = new THREE.Group();
      propLeaf.position.set(0, 1.15, 0);
      addToonMesh(propLeaf, new THREE.BoxGeometry(0.68, 0.05, 0.18), toonMat(0x4ade80), { castShadow: false });
      spirit.add(propLeaf);
      const tag = createTextSprite(`🌰 Ya-ha-ha! ${ks.word}`, "#fef9c3", "#15803d", 36);
      tag.position.set(0, 1.85, 0);
      tag.scale.set(2.0, 0.5, 1);
      spirit.add(tag);
      spirit.visible = false;
      kg.add(spirit);

      this.worldGroup.add(kg);
      this.koroks.push({ id: `korok-${i}`, word: ks.word, hint: ks.hint, group: kg, ring, spirit, propLeaf, x: ks.x, y: gy, z: ks.z, found: false, popTimer: 0 });
    }

    // 5. Zelda Updraft Wind Geysers & Floating Sky-Word Paraglider Rings (cleanly separated from Koroks!)
    const isSky = unit.theme === "sky";
    const geyserCoords = isSky
      ? [[-10.4, 5.2], [8.5, 2.5], [1.5, -6.5]]
      : [[-10.2, 5.4], [10.4, 5.2]];
    for (const [gx, gz] of geyserCoords) {
      const gy = Math.max(0, getTerrainHeight(gx, gz, isSpace));
      const gg = new THREE.Group();
      gg.position.set(gx, gy, gz);
      addToonMesh(gg, new THREE.CylinderGeometry(1.05, 1.32, 0.34, 12), toonMat(0x94a3b8, { flatShading: true }), { pos: [0, 0.17, 0] });
      const swirlRings = [];
      for (let k = 0; k < 4; k++) {
        const sr = new THREE.Mesh(
          new THREE.TorusGeometry(0.65 + k * 0.14, 0.06, 6, 20),
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 })
        );
        sr.rotation.x = Math.PI / 2;
        sr.position.y = 0.6 + k * 1.3;
        gg.add(sr);
        swirlRings.push({ mesh: sr, phase: k * 0.25 });
      }
      const gLabel = createTextSprite("🌬️ 上升气流", "#e0f2fe", "#0369a1", 34);
      gLabel.position.set(0, 2.2, 0);
      gLabel.scale.set(1.5, 0.4, 1);
      gg.add(gLabel);
      this.worldGroup.add(gg);
      this.windGeysers.push({ group: gg, swirlRings, x: gx, y: gy, z: gz, cooldown: 0 });
    }

    const skyRingCoords = isSky
      ? [[-3.5, 6.2, 1.5], [4.5, 6.8, -1.5], [9.5, 6.4, -3.5]]
      : [[-4.5, 5.6, 2.2], [5.5, 5.8, 1.8]];
    skyRingCoords.forEach(([rx, ry, rz], idx) => {
      const w = words[idx % words.length] || "fly";
      const rg = new THREE.Group();
      rg.position.set(rx, ry, rz);
      const torus = addToonMesh(
        rg,
        new THREE.TorusGeometry(1.45, 0.12, 8, 28),
        toonMat(0xfacc15, { emissive: 0xf59e0b, emissiveIntensity: 0.55 }),
        { castShadow: false }
      );
      const lbl = createTextSprite(`🪽 ${w}`, "#fef9c3", "#854d0e", 42);
      lbl.position.set(0, 1.9, 0);
      lbl.scale.set(1.6, 0.44, 1);
      rg.add(lbl);
      this.worldGroup.add(rg);
      this.skyRings.push({ word: w, group: rg, torus, x: rx, y: ry, z: rz, collected: false });
    });
  }

  setTricksterEnabled(enabled) {
    this.tricksterEnabled = !!enabled;
    if (this.trickster) {
      this.trickster.root.visible = this.tricksterEnabled;
    }
    if (!this.tricksterEnabled) {
      this.endTricksterFocus();
      this.clearTricksterBubble();
      this.nearTrickster = false;
    }
  }

  startTricksterFocus() {
    if (!this.trickster) return;
    const tx = this.trickster.root.position.x;
    const ty = this.trickster.root.position.y;
    const tz = this.trickster.root.position.z;
    const isSpace = this.currentUnit?.theme === "space";
    // Wide-open sunlit North Waterfall Arena (strictly north of z=-12 village archway, zero trees blocking!)
    const hx = tx - 2.6;
    const hz = tz + 2.8;
    this.player.root.position.set(hx, 0, hz);
    this.playerState.y = Math.max(0, getTerrainHeight(hx, hz, isSpace));
    this.playerState.vy = 0;
    this.playerState.facing = Math.atan2(tx - hx, tz - hz);
    // Camera strictly at z=-13.4 (< -12 archway!), framing Hero (left), Bubble (center), FULL Skelly + Basket (right) & Waterfall!
    this.cameraRig.demoTarget = new THREE.Vector3(tx - 4.4, ty + 3.15, tz + 5.1);
    this.cameraRig.demoLookAt = new THREE.Vector3(tx - 0.5, ty + 0.45, tz + 0.6);
  }

  endTricksterFocus() {
    this.cameraRig.demoTarget = null;
    this.cameraRig.demoLookAt = null;
  }

  clearTricksterBubble() {
    if (this.tricksterBubble) {
      this.scene.remove(this.tricksterBubble.group);
      this.tricksterBubble = null;
    }
  }

  _createTricksterStatusSprite(mood, maxMood, word, icon, befriended = false) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 172;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = befriended ? "rgba(21, 128, 61, 0.92)" : "rgba(88, 28, 135, 0.9)";
    ctx.beginPath();
    ctx.roundRect(14, 14, 484, 144, 34);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = befriended ? "#86efac" : "#fde047";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (befriended) {
      ctx.font = '900 40px "Nunito", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = "#fef08a";
      ctx.fillText("🥰 好朋友！", 256, 62);
      ctx.font = '800 32px "Nunito", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = "#ffffff";
      ctx.fillText("✨ Thank you, friend!", 256, 118);
    } else {
      const smiles = "😊".repeat(Math.max(0, mood)) + "🫧".repeat(Math.max(0, maxMood - mood));
      ctx.font = "900 34px sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.fillText(smiles, 256, 56);
      ctx.font = '900 44px "Nunito", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`🫧 ${icon || "✨"} ${word}`, 256, 118);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
    sp.scale.set(2.8, 0.94, 1);
    return sp;
  }

  updateTricksterStatus(mood, maxMood, word, icon, befriended = false) {
    if (!this.trickster) return;
    this.trickster.befriended = befriended;
    if (this.trickster.statusSprite) this.trickster.root.remove(this.trickster.statusSprite);
    const sp = this._createTricksterStatusSprite(mood, maxMood, word, icon, befriended);
    sp.position.set(0, 3.3, 0);
    this.trickster.root.add(sp);
    this.trickster.statusSprite = sp;
    if (this.trickster.ring) {
      this.trickster.ring.material.color.setHex(befriended ? 0x4ade80 : 0xc084fc);
    }
    if (befriended && this.trickster.glbRig) {
      this.trickster.glbRig.anim.play("cheer");
    }
  }

  tossTricksterBubble(word, icon) {
    if (!this.trickster) return;
    this.clearTricksterBubble();
    if (this.trickster.glbRig) this.trickster.glbRig.anim.play("throw", true);

    const start = new THREE.Vector3(
      this.trickster.root.position.x,
      this.trickster.root.position.y + 1.6,
      this.trickster.root.position.z + 0.5
    );
    const midHover = new THREE.Vector3(
      this.trickster.root.position.x - 1.25,
      this.trickster.root.position.y + 1.45,
      this.trickster.root.position.z + 1.75
    );

    const g = new THREE.Group();
    g.position.copy(start);
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 20, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.25,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.58,
        clearcoat: 1.0,
      })
    );
    const label = createTextSprite(`${icon || "✨"} ${word}`, "#ffffff", "#4c1d95", 46);
    label.scale.set(1.75, 0.48, 1);
    label.position.set(0, 0.95, 0);
    const innerStar = createStarMesh(0xfef08a);
    innerStar.scale.setScalar(0.58);
    g.add(shell, innerStar, label);
    this.scene.add(g);

    this.tricksterBubble = {
      group: g,
      shell,
      innerStar,
      start,
      hoverPos: midHover,
      targetPos: start.clone(),
      state: "floating_in", // floating_in -> hovering -> bouncing_back
      progress: 0,
      onImpact: null,
      isFinal: false,
    };
  }

  bounceBubbleToTrickster(isFinal = false, onImpact = null) {
    if (!this.trickster) return;
    this.triggerWave();
    if (!this.tricksterBubble) {
      this.tossTricksterBubble("star", "⭐");
    }
    const b = this.tricksterBubble;
    b.state = "bouncing_back";
    b.start = b.group.position.clone();
    b.targetPos = new THREE.Vector3(
      this.trickster.root.position.x,
      this.trickster.root.position.y + 1.55,
      this.trickster.root.position.z
    );
    b.progress = 0;
    b.isFinal = isFinal;
    b.onImpact = onImpact;
    b.shell.material.color.setHex(0xfde047);
    b.shell.material.emissive.setHex(0xf59e0b);
    b.shell.material.emissiveIntensity = 0.55;
  }

  async _spawnNorthClearingTrickster(unit, loadId) {
    const isSpace = unit.theme === "space";
    const tx = isSpace ? 10.5 : 0.4;
    const tz = isSpace ? -15.8 : -18.5;
    const ty = Math.max(0, getTerrainHeight(tx, tz, isSpace));

    const root = new THREE.Group();
    root.position.set(tx, ty, tz);
    root.rotation.y = -0.68; // Turn directly toward Hero & 3/4 waterfall cutscene camera!
    root.visible = this.tricksterEnabled;

    // Scenic Stone Clearing Ring & Glowing Stolen Golden Treasure Basket
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.1, 32),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(ring);

    const basket = new THREE.Group();
    basket.position.set(1.35, 0, 0.35);
    addToonMesh(basket, new THREE.CylinderGeometry(0.48, 0.36, 0.45, 12), toonMat(0xb45309), { pos: [0, 0.24, 0] });
    for (const [fx, fz, col] of [[-0.14, 0.08, 0xef4444], [0.15, 0.06, 0xfacc15], [0, -0.12, 0xf97316]]) {
      addToonMesh(basket, new THREE.SphereGeometry(0.17, 10, 8), toonMat(col), { pos: [fx, 0.5, fz] });
    }
    const basketStar = createStarMesh(0xfacc15);
    basketStar.scale.setScalar(0.5);
    basketStar.position.set(0, 0.92, 0);
    basket.add(basketStar);
    root.add(basket);

    const themeModelMap = {
      market: ASSET_URLS.tricksterMinion,
      zoo: ASSET_URLS.tricksterRogue,
      space: ASSET_URLS.tricksterMage,
      dino: ASSET_URLS.tricksterRogue,
      castle: ASSET_URLS.tricksterMage,
      ocean: ASSET_URLS.tricksterRogue,
      school: ASSET_URLS.tricksterMinion,
      home: ASSET_URLS.tricksterMinion,
    };
    const modelUrl = themeModelMap[unit.theme] || ASSET_URLS.tricksterMinion;
    const rig = await loadRiggedModel([modelUrl, ASSET_URLS.tricksterMinion], {
      targetHeight: 2.35,
      initialAnim: "taunt",
    });
    if (loadId !== this.loadToken) return;

    if (rig) {
      root.add(rig.group);
    }

    const firstWord = (unit.targetWords || ["apple"])[0] || "apple";
    const statusSprite = this._createTricksterStatusSprite(0, 3, firstWord, "✨", false);
    statusSprite.position.set(0, 3.3, 0);
    root.add(statusSprite);

    this.worldGroup.add(root);
    this.trickster = {
      root,
      ring,
      basket,
      basketStar,
      glbRig: rig,
      statusSprite,
      befriended: false,
      reactTimer: 0,
    };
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
      trickster:
        this.trickster && this.tricksterEnabled
          ? { x: this.trickster.root.position.x, z: this.trickster.root.position.z, befriended: this.trickster.befriended }
          : null,
      shrine: this.sheikahShrine
        ? { x: this.sheikahShrine.x, z: this.sheikahShrine.z, unlocked: this.sheikahShrine.unlocked }
        : null,
      cookingPot: this.cookingStation ? { x: this.cookingStation.x, z: this.cookingStation.z } : null,
      chests: this.zeldaChests.filter((c) => !c.opened).map((c) => ({ x: c.x, z: c.z })),
      koroks: this.koroks.filter((k) => !k.found).map((k) => ({ x: k.x, z: k.z })),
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
    this.trickster = null;
    this.nearTrickster = false;
    this.zeldaChests = [];
    this.koroks = [];
    this.windGeysers = [];
    this.skyRings = [];
    this.cookingStation = null;
    this.sheikahShrine = null;
    this.gliding = false;
    this.stamina = 1.0;
    this.ridingHorse = false;
    if (this.mountHorse) this.mountHorse.group.visible = false;
    if (this.player?.glbRig) this.player.glbRig.group.position.y = 0;
    this.clearTricksterBubble();
    this.endDemoFocus();

    const isSpace = unit.theme === "space";
    const isOcean = unit.theme === "ocean";
    this.scene.fog = new THREE.FogExp2(
      isSpace ? "#151538" : isOcean ? "#0ea5e9" : "#a7ddf7",
      isSpace ? 0.011 : isOcean ? 0.013 : 0.0088
    );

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

    // Interactive 3D Hyrule Crossroads Signpost ([0.4, 1.4])
    if (!isSpace) {
      const sign = new THREE.Group();
      sign.position.set(0.4, Math.max(0, getTerrainHeight(0.4, 1.4, false)), 1.4);
      const swood = new THREE.MeshStandardMaterial({ map: getWoodPlankTexture("#8b5a2b", 1, 2), roughness: 0.85 });
      addToonMesh(sign, new THREE.CylinderGeometry(0.11, 0.14, 1.9, 8), swood, { pos: [0, 0.95, 0] });
      addToonMesh(sign, new THREE.BoxGeometry(1.35, 0.36, 0.1), swood, { pos: [0.25, 1.65, 0], rot: [0, 0.15, 0] });
      addToonMesh(sign, new THREE.BoxGeometry(1.25, 0.34, 0.1), swood, { pos: [-0.2, 1.25, 0], rot: [0, -0.25, 0] });
      const sLbl = createTextSprite("🧭 神庙→ 瀑布↑", "#fef3c7", "#78350f", 32);
      sLbl.position.set(0, 2.25, 0);
      sLbl.scale.set(1.6, 0.42, 1);
      sign.add(sLbl);
      this.worldGroup.add(sign);
    }

    const coinSpots = [
      [-4.0, 2.5, 1], [-1.2, 2.5, 1], [riverCenterX(5.5) - 2.2, 5.5, 5], [riverCenterX(5.5), 5.5, 1],
      [riverCenterX(5.5) + 2.2, 5.5, 5], [9.5, 2.0, 1], [9.5, -1.2, 10], [riverCenterX(-5.0), -5.0, 5],
    ];
    for (const [cx, cz, val] of coinSpots) {
      const cy = Math.max(0, getTerrainHeight(cx, cz, isSpace));
      const coin = createGoldCoin(cx, cy, cz, val);
      this.worldGroup.add(coin);
      this.coins.push({ mesh: coin, value: val, collected: false });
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

    // 4b. Spawn the theme-matched KayKit Skeleton Trickster in the independent North Waterfall Clearing!
    this._spawnNorthClearingTrickster(unit, myLoad);
    // 4c. Spawn Zelda Hyrule Adventure Landmarks: Sheikah English Shrine, Cooking Pot, Gold Chests & Korok Spirits!
    this._spawnZeldaAdventureLandmarks(unit, myLoad);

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
      [-9.5, -22.0, ASSET_URLS.envTreeALarge, 6.2, 1.5],
      [-14.5, -18.5, ASSET_URLS.envTreeBLarge, 5.6, 2.9],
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
    this.motionInput.isGliding = !!pose.isGliding;
    this.motionInput.isSprinting = !!pose.isSprinting;
    this.motionInput.lastUpdate = performance.now();

    if (pose.isJumping) this.triggerJump();
    if (pose.isGliding && !this.gliding && this.stamina > 0.14) {
      // T-Pose Spread Arms launches Hero smoothly into Zelda Paraglider!
      if (this.ridingHorse) this.toggleHorseMount();
      this.playerState.vy = 6.2;
      this.gliding = true;
      if (this.callbacks.onParagliderOpen) this.callbacks.onParagliderOpen();
    } else if (pose.isGliding === false && this.gliding && !this.keys.has("Space")) {
      this.gliding = false;
    }
    if (pose.gesture === "wave" || pose.gesture === "squat") this.triggerWave();
    if (pose.gesture === "celebrate") this.triggerCelebrate();
    if (pose.gesture === "glide") {
      if (this.ridingHorse) this.toggleHorseMount();
      this.playerState.vy = 7.4;
      this.gliding = true;
      if (this.callbacks.onParagliderOpen) this.callbacks.onParagliderOpen();
    }
    if (pose.gesture === "horse") this.toggleHorseMount();
    if (pose.actionLabel && this.callbacks.onMotionAction) {
      this.callbacks.onMotionAction(pose.actionLabel);
    }
  }

  triggerJump() {
    const isSpace = this.currentUnit?.theme === "space";
    const gy = Math.max(-0.25, getTerrainHeight(this.player.root.position.x, this.player.root.position.z, isSpace));
    if (this.playerState.y <= gy + 0.65) {
      this.playerState.vy = 8.8;
      this.playerState.squash = 1.2;
      this.gliding = false;
      if (this.player.glbRig) this.player.glbRig.anim.play("jump", true);
      this._spawnDust(this.player.root.position.x, this.playerState.y, this.player.root.position.z, 6);
      if (this.callbacks.onJump) this.callbacks.onJump();
    } else if (!this.gliding && this.stamina > 0.12) {
      // Mid-air 2nd Space press opens the iconic 3D Zelda Paraglider!
      this.gliding = true;
      this.playerState.vy = Math.max(this.playerState.vy, 1.4);
      if (this.callbacks.onParagliderOpen) this.callbacks.onParagliderOpen();
    } else if (this.gliding) {
      this.gliding = false;
    }
  }

  triggerWave() {
    this.playerState.waveTimer = 1.6;
    if (this.player.glbRig) this.player.glbRig.anim.play("wave", true);
    // Pressing E / Waving near a Zelda Chest or Cooking Pot interacts with it!
    const px = this.player.root.position.x;
    const pz = this.player.root.position.z;
    for (const ch of this.zeldaChests) {
      if (!ch.opened && Math.hypot(ch.x - px, ch.z - pz) < 2.6) {
        this.openZeldaChest(ch);
        return;
      }
    }
    if (this.cookingStation && Math.hypot(this.cookingStation.x - px, this.cookingStation.z - pz) < 2.8) {
      if (this.callbacks.onInteractCookingPot) this.callbacks.onInteractCookingPot();
      return;
    }
    if (this.sheikahShrine && Math.hypot(this.sheikahShrine.x - px, this.sheikahShrine.z - pz) < 4.5) {
      this.startShrineFocus();
      if (this.callbacks.onApproachShrine) this.callbacks.onApproachShrine();
      return;
    }
    if (this.callbacks.onWave) this.callbacks.onWave(this.nearestNpcId);
  }

  triggerCelebrate() {
    this.playerState.celebrateTimer = 2.0;
    if (this.player.glbRig) this.player.glbRig.anim.play("cheer", true);
    this.spawnConfetti(this.player.root.position.x, this.playerState.y + 2.3, this.player.root.position.z);
    this.triggerPetCheer();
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

    const sprinting =
      (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || (motionFresh && this.motionInput.isSprinting)) &&
      this.stamina > 0.04;
    const speed = this.ridingHorse ? 13.0 : this.gliding ? 8.6 : sprinting ? 11.4 : 7.2;
    const mag = Math.hypot(moveX, moveZ);
    const moving = mag > 0.05;
    if (moving && sprinting && !this.gliding) {
      this.stamina = Math.max(0, this.stamina - dt * 0.32);
    } else if (this.gliding) {
      this.stamina = Math.max(0, this.stamina - dt * 0.22);
      if (this.stamina <= 0.02) this.gliding = false;
    } else {
      this.stamina = Math.min(1, this.stamina + dt * 0.38);
    }
    if (this.callbacks.onStaminaChange && (Math.abs(this.stamina - this.lastStaminaUi) > 0.02 || this.gliding)) {
      this.lastStaminaUi = this.stamina;
      this.callbacks.onStaminaChange(this.stamina, this.gliding ? "glide" : sprinting && moving ? "sprint" : "");
    }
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
    this.playerState.vy -= (this.gliding ? 5.2 : 19.5) * dt;
    if (this.gliding) this.playerState.vy = Math.max(this.playerState.vy, -2.1);
    this.playerState.y = Math.max(groundY, this.playerState.y + this.playerState.vy * dt);
    if (this.playerState.y <= groundY + 0.06) {
      this.gliding = false;
    }
    if (this.paraglider) {
      this.paraglider.visible = this.gliding;
      if (this.gliding) this.paraglider.rotation.z = Math.sin(t * 4) * 0.08;
    }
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

    if (this.mountHorse && this.ridingHorse) {
      this.mountHorse.anim.update(moving ? dt * 1.45 : dt * 0.2);
    }
    if (this.player.glbRig) {
      this.player.glbRig.anim.update(dt);
      if (this.playerState.waveTimer <= 0 && this.playerState.celebrateTimer <= 0 && this.playerState.y <= groundY + 0.15) {
        this.player.glbRig.anim.play(this.ridingHorse ? "idle" : moving ? "run" : "idle");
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

    // Animate 3D Wearable Wardrobe Accessories (Fairy Wings, Glowing Magic Key, Cape, Halo)
    if (this.heroAccessory) {
      const acc = this.heroAccessory;
      if (acc.wings) {
        acc.wings.lw.rotation.y = Math.sin(t * 14) * 0.45;
        acc.wings.rw.rotation.y = -Math.sin(t * 14) * 0.45;
      }
      if (acc.magicKey) {
        acc.magicKey.position.y = 1.48 + Math.sin(t * 3.2) * 0.09;
        acc.magicKey.rotation.y = Math.sin(t * 1.8) * 0.25;
      }
      if (acc.cape) {
        acc.cape.rotation.x = moving ? 0.24 + Math.sin(t * 10) * 0.1 : Math.sin(t * 2.4) * 0.04;
      }
      if (acc.halo) {
        acc.halo.rotation.z = t * 1.4;
      }
    }

    // Animate Living 3D Companion Pet (Floppy Dog / Cat / Baby Dragon / Snowy Owl) following Hero!
    if (this.pet) {
      const pet = this.pet;
      const sideX = px - Math.cos(this.playerState.facing) * 1.45 - Math.sin(this.playerState.facing) * 0.85;
      const sideZ = pz + Math.sin(this.playerState.facing) * 1.45 - Math.cos(this.playerState.facing) * 0.85;
      const petGroundY = Math.max(0, getTerrainHeight(sideX, sideZ, isSpace));
      const targetY = pet.isFlying ? Math.max(petGroundY, this.playerState.y) + 1.05 + Math.sin(t * 3.6) * 0.22 : petGroundY;
      const curPos = pet.root.position;
      const dx = sideX - curPos.x;
      const dz = sideZ - curPos.z;
      const pDist = Math.hypot(dx, dz);
      curPos.x = THREE.MathUtils.lerp(curPos.x, sideX, pDist > 4 ? 0.14 : 0.08);
      curPos.z = THREE.MathUtils.lerp(curPos.z, sideZ, pDist > 4 ? 0.14 : 0.08);
      curPos.y = THREE.MathUtils.lerp(curPos.y, targetY, 0.14);

      if (pet.cheerTimer > 0) {
        pet.cheerTimer -= dt;
        pet.body.position.y = Math.abs(Math.sin(t * 14)) * 0.55;
        pet.body.rotation.y += dt * 7.5;
      } else {
        pet.body.position.y = !pet.isFlying && pDist > 0.28 ? Math.abs(Math.sin(t * 13)) * 0.18 : 0;
        const desiredYaw = pDist > 0.35 ? Math.atan2(dx, dz) : this.playerState.facing;
        pet.body.rotation.y = THREE.MathUtils.lerp(pet.body.rotation.y, desiredYaw, 0.12);
      }
      if (pet.tail) pet.tail.rotation.y = Math.sin(t * (pet.cheerTimer > 0 ? 22 : 9)) * 0.45;
      if (pet.leftWing && pet.rightWing) {
        pet.leftWing.rotation.z = Math.sin(t * 14) * 0.55;
        pet.rightWing.rotation.z = -Math.sin(t * 14) * 0.55;
      }
      if (pet.legs?.length) {
        const swing = pDist > 0.28 ? Math.sin(t * 14) * 0.55 : 0;
        pet.legs.forEach((lg, idx) => {
          lg.rotation.x = idx % 2 === 0 ? swing : -swing;
        });
      }
    }

    // 2. Cinematic Over-the-Shoulder Nintendo Follow Camera OR Demo Framing
    if (this.cameraRig.demoTarget && this.cameraRig.demoLookAt) {
      this.camera.position.lerp(this.cameraRig.demoTarget, 0.08);
      this.camera.lookAt(this.cameraRig.demoLookAt);
    } else {
      const dist = this.cameraRig.zoomMode === "wide" ? 13.6 : this.ridingHorse ? 10.4 : 9.1;
      const camH = this.cameraRig.zoomMode === "wide" ? 7.8 : this.ridingHorse ? 5.6 : 5.15;
      this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, px + Math.sin(this.cameraRig.yaw) * dist, 0.08);
      this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, pz + Math.cos(this.cameraRig.yaw) * dist, 0.08);
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, this.playerState.y + camH, 0.08);
      this.camera.lookAt(px, this.playerState.y + (this.ridingHorse ? 0.95 : 0.52), pz - 2.1 * Math.cos(this.cameraRig.yaw));
    }

    // 2b. Animate Live 3D Dynamic Weather (Rain / Snow / Sakura Petals)!
    if (this.weatherParticles) {
      const { points, mode, count } = this.weatherParticles;
      const posAttr = points.geometry.attributes.position;
      const fallSpeed = mode === "rain" ? 18.0 : mode === "snow" ? 2.6 : 2.1;
      for (let i = 0; i < count; i++) {
        let wy = posAttr.getY(i) - fallSpeed * dt;
        let wx = posAttr.getX(i) + (mode === "rain" ? -1.2 : Math.sin(t * 2 + i) * 1.4) * dt;
        if (wy < 0) {
          wy = 16 + Math.random() * 4;
          wx = px + (Math.random() - 0.5) * 38;
          posAttr.setZ(i, pz + (Math.random() - 0.5) * 38);
        }
        posAttr.setX(i, wx);
        posAttr.setY(i, wy);
      }
      posAttr.needsUpdate = true;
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

    // 4b. Animate the North Clearing KayKit Trickster & Floating 3D Word Bubble!
    if (this.trickster && this.tricksterEnabled) {
      const tr = this.trickster;
      tr.ring.rotation.z = t * 1.1;
      tr.basketStar.rotation.y = t * 2.6;
      if (tr.glbRig) {
        tr.glbRig.anim.update(dt);
        if (tr.reactTimer > 0) {
          tr.reactTimer -= dt;
          if (tr.reactTimer <= 0) {
            tr.glbRig.anim.play(tr.befriended ? "cheer" : "idle");
          }
        }
      }
      const trDist = tr.root.position.distanceTo(this.player.root.position);
      const isNear = trDist < 7.2;
      if (isNear && !this.nearTrickster) {
        this.nearTrickster = true;
        if (this.callbacks.onApproachTrickster) this.callbacks.onApproachTrickster();
      } else if (!isNear && this.nearTrickster && trDist > 9.2) {
        this.nearTrickster = false;
      }
    }

    if (this.tricksterBubble) {
      const b = this.tricksterBubble;
      b.innerStar.rotation.y += dt * 4;
      if (b.state === "floating_in") {
        b.progress = Math.min(1, b.progress + dt * 1.35);
        b.group.position.lerpVectors(b.start, b.hoverPos, b.progress);
        b.group.position.y += Math.sin(b.progress * Math.PI) * 0.9;
        if (b.progress >= 1) b.state = "hovering";
      } else if (b.state === "hovering") {
        b.group.position.x = b.hoverPos.x + Math.sin(t * 2.2) * 0.55;
        b.group.position.y = b.hoverPos.y + Math.sin(t * 3.4) * 0.22;
      } else if (b.state === "bouncing_back") {
        b.progress = Math.min(1, b.progress + dt * 2.5);
        b.group.position.lerpVectors(b.start, b.targetPos, b.progress);
        b.group.position.y += Math.sin(b.progress * Math.PI) * 1.35;
        if (Math.random() < 0.65) {
          this._spawnDust(b.group.position.x, b.group.position.y, b.group.position.z, 1);
        }
        if (b.progress >= 1) {
          const onImpact = b.onImpact;
          const isFinal = b.isFinal;
          const hitPos = b.targetPos.clone();
          this.clearTricksterBubble();
          if (this.trickster) {
            this.trickster.reactTimer = 1.1;
            if (this.trickster.glbRig) {
              this.trickster.glbRig.anim.play(isFinal ? "cheer" : "hit", !isFinal);
            }
            this.spawnConfetti(hitPos.x, hitPos.y + 0.6, hitPos.z);
            this.spawnJoyParticles(hitPos.x, hitPos.y + 0.8, hitPos.z, isFinal ? "🥰" : "💖");
            if (isFinal) this.triggerCelebrate();
          }
          if (onImpact) onImpact();
        }
      }
    }

    // 4c. Animate Hyrule Cooking Pot, Ancient Sheikah Shrine, Gold Chests & Hidden Korok Leaf Spirits!
    if (this.cookingStation) {
      const cs = this.cookingStation;
      cs.flame.scale.set(1 + Math.sin(t * 15) * 0.12, 1 + Math.cos(t * 19) * 0.22, 1 + Math.sin(t * 15) * 0.12);
      if (cs.cookTimer > 0) {
        cs.cookTimer -= dt;
        cs.potHolder.position.y = 0.55 + Math.abs(Math.sin(t * 16)) * 0.38;
        cs.potHolder.rotation.z = Math.sin(t * 18) * 0.16;
      } else {
        cs.potHolder.position.y = 0.55;
        cs.potHolder.rotation.z = 0;
      }
    }
    if (this.sheikahShrine) {
      const sh = this.sheikahShrine;
      sh.runeRing.rotation.z = t * (sh.unlocked ? 1.6 : 0.7);
      sh.orb.rotation.y = t * 1.8;
      sh.orb.position.y = 2.6 + Math.sin(t * 2.5) * 0.24;
    }
    for (const ch of this.zeldaChests) {
      ch.ring.rotation.z = t * 1.1;
      if (ch.opened && ch.popTimer > 0) {
        ch.popTimer -= dt;
        ch.gem.rotation.y += dt * 5;
        ch.gem.position.y = 1.5 + (1.4 - ch.popTimer) * 0.7;
      } else if (ch.opened) {
        ch.gem.rotation.y += dt * 2.5;
      }
    }
    for (const kr of this.koroks) {
      kr.ring.rotation.z = t * 1.9;
      if (!kr.found && Math.hypot(kr.x - px, kr.z - pz) < 1.65) {
        this.discoverKorok(kr);
      }
      if (kr.found) {
        kr.propLeaf.rotation.y += dt * 12;
        kr.spirit.position.y = Math.abs(Math.sin(t * 4.5)) * 0.18;
      }
    }

    // 4d. Zelda Updraft Wind Geysers (Auto-Launch + Paraglider!) & Floating Sky-Word Rings!
    for (const wg of this.windGeysers) {
      if (wg.cooldown > 0) wg.cooldown -= dt;
      for (const sr of wg.swirlRings) {
        const cyc = (t * 0.9 + sr.phase) % 1;
        sr.mesh.position.y = 0.4 + cyc * 5.2;
        sr.mesh.rotation.z = t * 3.5;
        sr.mesh.material.opacity = (1 - cyc) * 0.78;
      }
      if (wg.cooldown <= 0 && Math.hypot(wg.x - px, wg.z - pz) < 1.55) {
        wg.cooldown = 1.6;
        if (this.ridingHorse) this.toggleHorseMount();
        this.stamina = 1.0;
        this.playerState.vy = 11.8;
        this.gliding = true;
        this._spawnDust(px, this.playerState.y + 0.5, pz, 8);
        if (this.callbacks.onUpdraftBoost) this.callbacks.onUpdraftBoost();
      }
    }
    for (const sr of this.skyRings) {
      if (sr.collected) continue;
      sr.torus.rotation.y = t * 1.4;
      sr.group.position.y = sr.y + Math.sin(t * 2.2 + sr.x) * 0.25;
      if (Math.hypot(sr.x - px, sr.z - pz) < 1.9 && Math.abs(sr.y - (this.playerState.y + 1.2)) < 2.2) {
        sr.collected = true;
        sr.group.visible = false;
        this.spawnConfetti(sr.x, sr.y, sr.z);
        this.spawnJoyParticles(sr.x, sr.y + 0.6, sr.z, "🪽");
        if (this.callbacks.onPassSkyRing) this.callbacks.onPassSkyRing(sr.word);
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
        if (this.callbacks.onCollectCoin) this.callbacks.onCollectCoin(c.value || 1);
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
