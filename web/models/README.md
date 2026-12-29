# WonderEnglish 3D — Local 3D Asset Pack (`web/models/`)

This directory hosts **100% locally bundled, zero-latency CC0 & MIT 3D models** served directly by `server/app.py`:

## 1. KayKit Character Pack: Adventurers & Skeletons (CC0 — 76–95 Skeletal Animations Each)
- `kaykit_rogue_hooded.glb` — Hooded Zelda-style Child Hero Avatar
- `kaykit_barbarian.glb` — Village Market Host / Chef Coco (weapons & horns auto-stripped, Chef Toque attached)
- `kaykit_mage.glb` — Storybook Mage Peer / Momo Bunny
- `kaykit_rogue.glb` — Friendly Village Neighbor / Baker Pip
- `kaykit_knight.glb` — Friendly Storybook Knight Explorer
- `kaykit_skeleton_minion.glb` — Cheeky Fruit-Thief Skelly (Market/Home North Clearing Trickster, 95 animations, zero weapons)
- `kaykit_skeleton_rogue.glb` — Mischievous Zoo/Dino Trickster (95 animations, zero weapons)
- `kaykit_skeleton_mage.glb` — Silly Space Star Mage Trickster (95 animations, zero weapons)

## 2. KayKit Medieval Hexagon Environment (`web/models/kaykit_env/`, CC0)
- Buildings: `home_red.gltf`, `tavern_red.gltf`, `market_red.gltf`, `market_blue.gltf`, `windmill_red.gltf`, `well_red.gltf`
- Nature: `mountain_a.gltf`, `mountain_b.gltf`, `hill_trees_a.gltf`, `tree_a_large.gltf`, `tree_b_large.gltf`, `tree_single_a.gltf`, `tree_single_b.gltf`, `rock_a.gltf`, `rock_b.gltf`, `cloud_big.gltf`, `waterlily.gltf`
- Village Props: `barrel.gltf`, `crate_big.gltf`, `wheelbarrow.gltf`
- Shared Texture Atlas: `hexagons_medieval.png`

## 3. Clay Safari Animals & Nature Props (MIT)
- `safari_elephant.glb`, `safari_giraffe.glb`, `safari_lion.glb`, `safari_monkey.glb`, `safari_bird.glb`, `safari_flower.glb`, `safari_stump.glb`, `safari_banana.glb`

## Customizing Characters per Child (1v1 Monthly Service)
Drop any rigged `.glb` into `web/models/` and set `heroGlbUrl` or `npcs[].glbUrl` in `data/textbooks.json` (e.g. `"/models/custom_hero.glb"`).
