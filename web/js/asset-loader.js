/**
 * Studio-Grade Local + CDN Rigged GLB & Environment GLTF Asset Loader
 * - Local KayKit CC0 Adventurer Characters (76 skeletal animations each, weapon-stripped for kid-friendly world!)
 * - Local KayKit CC0 Medieval Hexagon Buildings, Trees, Mountains, Rocks, Windmill, Well & Market Props
 * - Local MIT Clay Safari Animals & Nature Props
 * - Official Three.js & Khronos Animated Wildlife (Fox, Parrot, Flamingo, Stork, Horse)
 */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const loader = new GLTFLoader();
loader.setCrossOrigin("anonymous");

const THREE_CDN = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf";
const KHRONOS_CDN = "https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models";

export const ASSET_URLS = {
  // Local CC0 KayKit Adventurers (76 skeletal animations, zero CDN latency!)
  heroAdventurer: "/models/kaykit_rogue_hooded.glb",
  npcMage: "/models/kaykit_mage.glb",
  npcKnight: "/models/kaykit_knight.glb",
  npcRogue: "/models/kaykit_rogue.glb",
  npcBarbarian: "/models/kaykit_barbarian.glb",

  // Local CC0 KayKit Trickster Skeletons (95 skeletal animations, 100% same Nintendo art style, zero weapons!)
  tricksterMinion: "/models/kaykit_skeleton_minion.glb",
  tricksterMage: "/models/kaykit_skeleton_mage.glb",
  tricksterRogue: "/models/kaykit_skeleton_rogue.glb",

  // Local CC0 KayKit Medieval Hexagon Environment (single shared texture atlas)
  envHomeRed: "/models/kaykit_env/home_red.gltf",
  envTavernRed: "/models/kaykit_env/tavern_red.gltf",
  envMarketRed: "/models/kaykit_env/market_red.gltf",
  envMarketBlue: "/models/kaykit_env/market_blue.gltf",
  envWindmillRed: "/models/kaykit_env/windmill_red.gltf",
  envWellRed: "/models/kaykit_env/well_red.gltf",
  envMountainA: "/models/kaykit_env/mountain_a.gltf",
  envMountainB: "/models/kaykit_env/mountain_b.gltf",
  envHillTreesA: "/models/kaykit_env/hill_trees_a.gltf",
  envTreeALarge: "/models/kaykit_env/tree_a_large.gltf",
  envTreeBLarge: "/models/kaykit_env/tree_b_large.gltf",
  envTreeSingleA: "/models/kaykit_env/tree_single_a.gltf",
  envTreeSingleB: "/models/kaykit_env/tree_single_b.gltf",
  envRockA: "/models/kaykit_env/rock_a.gltf",
  envRockB: "/models/kaykit_env/rock_b.gltf",
  envCloudBig: "/models/kaykit_env/cloud_big.gltf",
  envWaterlily: "/models/kaykit_env/waterlily.gltf",
  envBarrel: "/models/kaykit_env/barrel.gltf",
  envWheelbarrow: "/models/kaykit_env/wheelbarrow.gltf",
  envCrateBig: "/models/kaykit_env/crate_big.gltf",

  // Local MIT Clay Safari Animals & Cute Props
  safariElephant: "/models/safari_elephant.glb",
  safariGiraffe: "/models/safari_giraffe.glb",
  safariLion: "/models/safari_lion.glb",
  safariMonkey: "/models/safari_monkey.glb",
  safariHippo: "/models/safari_hippo.glb",
  safariZebra: "/models/safari_zebra.glb",
  safariBird: "/models/safari_bird.glb",
  safariFlower: "/models/safari_flower.glb",
  safariStump: "/models/safari_stump.glb",
  safariBanana: "/models/safari_banana.glb",

  // Local CC0 KayKit Space Base Bits
  spaceLander: "/models/kaykit_space/lander_base.gltf",
  spaceModuleA: "/models/kaykit_space/basemodule_a.gltf",
  spaceModuleB: "/models/kaykit_space/basemodule_b.gltf",
  spaceSolar: "/models/kaykit_space/solarpanel.gltf",
  spaceRockA: "/models/kaykit_space/rock_a.gltf",
  spaceRockB: "/models/kaykit_space/rock_b.gltf",
  spaceCargo: "/models/kaykit_space/cargo_a.gltf",

  // Local CC0 KayKit Market & Bakery Food Props
  mktTomatoes: "/models/kaykit_market/crate_tomatoes.gltf",
  mktCarrots: "/models/kaykit_market/crate_carrots.gltf",
  mktBuns: "/models/kaykit_market/crate_buns.gltf",
  mktCheese: "/models/kaykit_market/crate_cheese.gltf",
  mktTable: "/models/kaykit_market/table_round_a.gltf",
  mktChair: "/models/kaykit_market/chair_a.gltf",
  mktPie: "/models/kaykit_market/pie.gltf",

  // Local CC0 KayKit Zelda Adventure Landmarks (Shrine, Chests, Pillars, Torches, Cooking Pot, Tent)
  zeldaShrineTower: "/models/kaykit_zelda/shrine_tower.gltf",
  zeldaShrineBase: "/models/kaykit_zelda/shrine_base.gltf",
  zeldaTent: "/models/kaykit_zelda/tent_camp.gltf",
  zeldaChestGold: "/models/kaykit_zelda/chest_gold.glb",
  zeldaChest: "/models/kaykit_zelda/chest.glb",
  zeldaPillar: "/models/kaykit_zelda/pillar.glb",
  zeldaTorch: "/models/kaykit_zelda/torch_mounted.glb",
  zeldaCookingPot: "/models/kaykit_zelda/cooking_pot.gltf",

  // Verified Animated Wildlife & Fallback
  robotExpressive: `${THREE_CDN}/RobotExpressive/RobotExpressive.glb`,
  fox: `${KHRONOS_CDN}/Fox/glTF-Binary/Fox.glb`,
  parrot: `${THREE_CDN}/Parrot.glb`,
  flamingo: `${THREE_CDN}/Flamingo.glb`,
  stork: `${THREE_CDN}/Stork.glb`,
  horse: `${THREE_CDN}/Horse.glb`,
};

// Known native heights of rigged GLBs (feet strictly at y=0, avoids bind-pose Box3 offset issues!)
const KNOWN_NATIVE_HEIGHT = {
  [ASSET_URLS.heroAdventurer]: 2.55,
  [ASSET_URLS.npcMage]: 2.65,
  [ASSET_URLS.npcKnight]: 2.55,
  [ASSET_URLS.npcRogue]: 2.5,
  [ASSET_URLS.npcBarbarian]: 2.55,
  [ASSET_URLS.tricksterMinion]: 2.55,
  [ASSET_URLS.tricksterMage]: 2.65,
  [ASSET_URLS.tricksterRogue]: 2.55,
  [ASSET_URLS.robotExpressive]: 4.7,
  [ASSET_URLS.fox]: 88.0,
  [ASSET_URLS.parrot]: 65.0,
  [ASSET_URLS.flamingo]: 90.0,
  [ASSET_URLS.stork]: 85.0,
  [ASSET_URLS.horse]: 165.0,
};

// Strip all combat weapons/shields from KayKit characters so every NPC is 100% peaceful & kid-friendly!
const KID_SAFE_HIDE_REGEX =
  /(knife|crossbow|throwable|sword|axe|shield|staff|spellbook_open|mug)/i;

const rawGltfCache = new Map();

function loadRawGltf(url) {
  if (!url) return Promise.reject(new Error("Empty URL"));
  if (rawGltfCache.has(url)) return rawGltfCache.get(url);

  const p = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout loading ${url}`)), 15000);
    loader.load(
      url,
      (gltf) => {
        clearTimeout(timer);
        resolve(gltf);
      },
      undefined,
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
  rawGltfCache.set(url, p);
  return p;
}

/** Load a static stylized 3D prop/building/tree/rock/animal GLTF/GLB with automatic bottom grounding. */
export async function loadStaticProp(url, opts = {}) {
  if (!url) return null;
  try {
    const gltf = await loadRawGltf(url);
    const clone = gltf.scene.clone(true);

    clone.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = opts.castShadow !== false;
        node.receiveShadow = opts.receiveShadow !== false;
        if (node.material) {
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach((m) => {
            if ("roughness" in m && m.roughness < 0.35) m.roughness = 0.65;
            if ("metalness" in m && m.metalness > 0.35) m.metalness = 0.12;
          });
        }
      }
    });

    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    let sc = opts.scale || 1;
    if (opts.targetHeight && size.y > 0.001) {
      sc = opts.targetHeight / size.y;
    } else if (opts.targetWidth && Math.max(size.x, size.z) > 0.001) {
      sc = opts.targetWidth / Math.max(size.x, size.z);
    }
    clone.scale.setScalar(sc);

    clone.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    if (opts.centerXZ !== false) {
      clone.position.x -= scaledCenter.x;
      clone.position.z -= scaledCenter.z;
    }
    if (opts.groundY !== false && Number.isFinite(scaledBox.min.y)) {
      clone.position.y -= scaledBox.min.y;
    }

    const wrapper = new THREE.Group();
    wrapper.add(clone);
    return wrapper;
  } catch {
    return null;
  }
}

/** Load a rigged skeletal animated character/animal GLB with kid-safe prop filtering & semantic animation control. */
export async function loadRiggedModel(urls, opts = {}) {
  const list = Array.isArray(urls) ? urls.filter(Boolean) : [urls].filter(Boolean);
  const targetHeight = opts.targetHeight || 2.15;

  for (const url of list) {
    try {
      const gltf = await loadRawGltf(url);
      const clone = SkeletonUtils.clone(gltf.scene);
      const isKayKit = url.includes("kaykit_");

      clone.traverse((node) => {
        // Hide weapons & optional extra headgear on KayKit characters
        if (isKayKit && node.name) {
          if (KID_SAFE_HIDE_REGEX.test(node.name)) {
            node.visible = false;
            return;
          }
          if (opts.hideHat && /hat|helmet/i.test(node.name)) {
            node.visible = false;
            return;
          }
        }

        if (node.isMesh || node.isSkinnedMesh) {
          // CRITICAL: Disable frustumCulled on every SkinnedMesh so characters NEVER vanish!
          node.frustumCulled = false;
          node.castShadow = true;
          node.receiveShadow = true;

          if (node.material) {
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            const clonedMats = mats.map((m) => {
              const cm = m.clone();
              if (isKayKit) {
                // Keep KayKit's crisp hand-painted texture atlas vivid and storybook-matte!
                if ("roughness" in cm) cm.roughness = 0.68;
                if ("metalness" in cm) cm.metalness = 0.06;
                if (opts.tintColor && cm.color && opts.tintKayKit) {
                  cm.color.lerp(new THREE.Color(opts.tintColor), 0.35);
                }
              } else if (opts.tintColor && cm.color) {
                const isMain = /main/i.test(cm.name || "");
                const hsl = {};
                cm.color.getHSL(hsl);
                if (isMain || (hsl.s > 0.35 && hsl.l > 0.25 && hsl.l < 0.8)) {
                  cm.color.set(opts.tintColor);
                }
              }
              return cm;
            });
            node.material = Array.isArray(node.material) ? clonedMats : clonedMats[0];
          }
        }
      });

      const knownH = KNOWN_NATIVE_HEIGHT[url];
      if (knownH) {
        const sc = targetHeight / knownH;
        clone.scale.setScalar(sc);
        clone.position.set(0, 0, 0);
      } else {
        clone.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        box.getSize(size);
        const sc = THREE.MathUtils.clamp(targetHeight / Math.max(size.y, 0.1), 0.005, 50);
        clone.scale.setScalar(sc);
        clone.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(clone);
        if (Number.isFinite(scaledBox.min.y) && Math.abs(scaledBox.min.y) < 10) {
          clone.position.y -= scaledBox.min.y;
        }
      }

      const wrapper = new THREE.Group();
      wrapper.add(clone);

      let mixer = null;
      const actions = {};
      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(clone);
        for (const clip of gltf.animations) {
          actions[clip.name] = mixer.clipAction(clip);
        }
      }

      const animCtrl = createAnimController(mixer, actions);
      animCtrl.play(opts.initialAnim || "idle");

      // Expose key upper-body bones for live phone-camera pose mirroring!
      const bones = {};
      clone.traverse((n) => {
        if (!n.isBone) return;
        const ln = (n.name || "").toLowerCase();
        if (ln === "head") bones.head = n;
        else if (ln === "upperarm.l") bones.leftArm = n;
        else if (ln === "upperarm.r") bones.rightArm = n;
        else if (ln === "chest" || ln === "spine") bones.chest = bones.chest || n;
      });

      return { group: wrapper, model: clone, mixer, actions, anim: animCtrl, bones, url, isKayKit };
    } catch {
      // Fallback to next URL
    }
  }
  return null;
}

function createAnimController(mixer, actions) {
  const names = Object.keys(actions);
  let currentName = null;

  function findClip(semantic) {
    if (!names.length) return null;
    const patterns = {
      idle: [/^unarmed_idle$/i, /^idle$/i, /idle/i, /survey/i, /waiting/i],
      walk: [/^walking_a$/i, /^walking$/i, /^walk$/i, /walking/i, /walk/i],
      run: [/^running_a$/i, /^running$/i, /^run$/i, /running/i, /walk/i],
      jump: [/^jump_full_short$/i, /^jump$/i, /^jump_start$/i, /jump/i],
      wave: [/^cheer$/i, /^interact$/i, /^wave$/i, /wave/i, /yes/i, /thumbsup/i],
      cheer: [/^cheer$/i, /^dance$/i, /thumbsup/i, /yes/i, /wave/i],
      talk: [/^interact$/i, /^use_item$/i, /^spellcast_raise$/i, /^yes$/i, /wave/i, /idle/i],
      taunt: [/^taunt$/i, /^taunt_longer$/i, /taunt/i, /^interact$/i],
      throw: [/^throw$/i, /^interact$/i, /^cheer$/i],
      hit: [/^hit_a$/i, /^hit_b$/i, /hit/i, /^jump_full_short$/i],
    };
    const regs = patterns[semantic] || [new RegExp(semantic, "i")];
    for (const r of regs) {
      const hit = names.find((n) => r.test(n));
      if (hit) return hit;
    }
    return names[0];
  }

  return {
    hasClips: names.length > 0,
    play(semantic, once = false) {
      if (!mixer || !names.length) return;
      const clipName = findClip(semantic);
      if (!clipName || (clipName === currentName && !once)) return;
      const next = actions[clipName];
      if (!next) return;

      if (once) {
        next.setLoop(THREE.LoopOnce, 1);
        next.clampWhenFinished = false;
      } else {
        next.setLoop(THREE.LoopRepeat, Infinity);
      }
      next.reset();
      if (currentName && actions[currentName] && currentName !== clipName) {
        actions[currentName].fadeOut(0.22);
        next.fadeIn(0.22).play();
      } else {
        next.play();
      }
      currentName = clipName;
    },
    update(dt) {
      if (mixer) mixer.update(dt);
    },
  };
}
