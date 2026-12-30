"""Multi-tenant JSON persistence for children/families, monthly 1v1 requests, textbooks, config, and session reports."""

from __future__ import annotations

import copy
import json
import os
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional


DEFAULT_TEXTBOOKS: List[Dict[str, Any]] = [
    {
        "id": "unit-fruit-market",
        "title": "Unit 1: At the Fruit Market",
        "subtitle": "快乐水果超市 · 购物与礼貌用语",
        "grade": "小学低年级 / 启蒙通用",
        "month": "2026-12",
        "ownerChildId": "",
        "theme": "market",
        "skyColor": "#64C8FF",
        "groundColor": "#5FD36B",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": [
            "apple",
            "banana",
            "orange",
            "strawberry",
            "two",
            "please",
            "thank you",
            "yummy",
        ],
        "targetSentences": [
            "Hello! I want an apple, please.",
            "I like bananas.",
            "Two oranges, please.",
            "Thank you!",
        ],
        "missions": [
            "挥手或走近店长 Coco，用英语打招呼 (Hello / Hi)",
            "用课本里的水果词点单 (apple / banana / orange / strawberry)",
            "对小伙伴说出礼貌用语 (please / thank you)",
        ],
        "npcs": [
            {
                "id": "npc-coco",
                "name": "Chef Coco",
                "cnRole": "水果摊熊熊店长",
                "species": "bear",
                "glbUrl": "",
                "shirtColor": "#FF6B6B",
                "accentColor": "#FFE66D",
                "position": [-4.4, 0, -4.6],
                "greeting": {
                    "L1": "Hi, I am Coco! Apple or banana?",
                    "L2": "Hello friend! Welcome to my fruit market. What fruit do you want?",
                    "L3": "Hello there! Welcome to Sunny Fruit Market. Which fresh fruit would you like to buy today?",
                },
                "persona": "You are Chef Coco, a warm, cheerful bear running a colorful fruit market stall. Encourage the child to name fruits, count them, and say please and thank you.",
            },
            {
                "id": "npc-momo",
                "name": "Momo Bunny",
                "cnRole": "爱示范跟读的小兔伙伴",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#FF9F1C",
                "accentColor": "#FFFFFF",
                "position": [-1.8, 0, -4.2],
                "greeting": {
                    "L1": "Hi, I am Momo! Do you like apples?",
                    "L2": "Hello! I am Momo. My favorite fruit is banana. What fruit do you like?",
                    "L3": "Hi! I am Momo the bunny! I love sweet strawberries and yellow bananas. What is your favorite fruit and why?",
                },
                "persona": "You are Momo, a playful little bunny shopping at the market and showing the child how to talk politely to Chef Coco.",
            },
            {
                "id": "npc-pip-baker",
                "name": "Baker Pip",
                "cnRole": "喷泉广场面包师机器人",
                "species": "robot",
                "glbUrl": "",
                "shirtColor": "#3A86FF",
                "accentColor": "#FFE66D",
                "position": [9.5, 0, -6.8],
                "greeting": {
                    "L1": "Beep! Yummy cake! Sweet or yummy?",
                    "L2": "Beep boop! Welcome to the plaza bakery! Do you want fruit cake?",
                    "L3": "Beep boop, adventurer! I bake fresh strawberry pies by the fountain. What sweet treat should we bake together?",
                },
                "persona": "You are Baker Pip, a cheerful retro robot running the sunny fountain plaza bakery across the river.",
            },
        ],
    },
    {
        "id": "unit-happy-zoo",
        "title": "Unit 2: Happy Zoo Adventure",
        "subtitle": "快乐动物园 · 动物与形容词描述",
        "grade": "小学 1–4 年级",
        "month": "2026-12",
        "ownerChildId": "",
        "theme": "zoo",
        "skyColor": "#7DD3FC",
        "groundColor": "#63D471",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": [
            "panda",
            "lion",
            "elephant",
            "monkey",
            "big",
            "cute",
            "jump",
            "hello",
        ],
        "targetSentences": [
            "Look at the panda!",
            "The elephant is big.",
            "The monkey can jump.",
            "It is very cute!",
        ],
        "missions": [
            "向动物园向导 Leo 挥手问好",
            "说出至少 2 种你看到的动物 (panda / elephant / monkey / lion)",
            "用形容词或动作词夸夸动物 (big / cute / jump)",
        ],
        "npcs": [
            {
                "id": "npc-leo",
                "name": "Ranger Leo",
                "cnRole": "动物园探险向导",
                "species": "fox",
                "glbUrl": "",
                "shirtColor": "#2EC4B6",
                "accentColor": "#FFBF69",
                "position": [-4.2, 0, -4.5],
                "greeting": {
                    "L1": "Hello, welcome! Panda or monkey?",
                    "L2": "Hi explorer! Look around our happy zoo. Which animal do you see?",
                    "L3": "Welcome to Happy Zoo! I am Ranger Leo. Tell me which animal you want to visit first and what it looks like.",
                },
                "persona": "You are Ranger Leo, an enthusiastic zoo guide who helps kids spot pandas, elephants, lions, and monkeys and describe them using simple adjectives.",
            },
            {
                "id": "npc-poko",
                "name": "Poko Panda",
                "cnRole": "爱打滚的示范大熊猫",
                "species": "panda",
                "glbUrl": "",
                "shirtColor": "#3A86FF",
                "accentColor": "#222222",
                "position": [-1.7, 0, -4.1],
                "greeting": {
                    "L1": "Hi, I am Poko! Can you jump?",
                    "L2": "Hello friend! I am a cute panda. Can you jump like a monkey?",
                    "L3": "Hey friend! I am Poko the panda. I love bamboo and playing with kids. What animal can jump really high?",
                },
                "persona": "You are Poko, a friendly panda mascot at the zoo who demonstrates animal English with Ranger Leo.",
            },
            {
                "id": "npc-mimi-zoo",
                "name": "Mimi Explorer",
                "cnRole": "观景桥摄影小猫",
                "species": "cat",
                "glbUrl": "",
                "shirtColor": "#F72585",
                "accentColor": "#FDE047",
                "position": [9.2, 0, -6.4],
                "greeting": {
                    "L1": "Meow! Big elephant! Cute panda!",
                    "L2": "Meow! I take photos by the river bridge! Which animal is big?",
                    "L3": "Meow, explorer! I am photographing the elephants and giraffes near the bridge. Which animal should I snap next?",
                },
                "persona": "You are Mimi, a curious wildlife photographer cat exploring the zoo bridge.",
            },
        ],
    },
    {
        "id": "unit-cozy-home",
        "title": "Unit 3: My Cozy Home",
        "subtitle": "温馨小家 · 居家物品与日常活动",
        "grade": "小学 2–5 年级",
        "month": "2026-12",
        "ownerChildId": "",
        "theme": "home",
        "skyColor": "#FDBA74",
        "groundColor": "#86EFAC",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": [
            "book",
            "bed",
            "chair",
            "lamp",
            "read",
            "sleep",
            "happy",
            "family",
        ],
        "targetSentences": [
            "This is my room.",
            "I read a book.",
            "Good morning!",
            "I am happy today.",
        ],
        "missions": [
            "和智能小管家 Pip 打招呼并分享今天的心情",
            "说出房间里的物品 (book / bed / chair / lamp)",
            "说说你在家喜欢做什么 (read / sleep / play)",
        ],
        "npcs": [
            {
                "id": "npc-pip",
                "name": "Robo Pip",
                "cnRole": "智能居家小管家",
                "species": "robot",
                "glbUrl": "",
                "shirtColor": "#6C63FF",
                "accentColor": "#4CC9F0",
                "position": [-4.0, 0, -4.4],
                "greeting": {
                    "L1": "Hi, I am Pip! Are you happy?",
                    "L2": "Good morning! Welcome home. Do you want to read a book?",
                    "L3": "Hello! I am Robo Pip, your home helper. Tell me about your favorite thing in your room today!",
                },
                "persona": "You are Robo Pip, a gentle and cheerful home assistant robot who talks with the child about room items, reading books, and family moments.",
            },
            {
                "id": "npc-mimi",
                "name": "Mimi Cat",
                "cnRole": "爱听故事的示范小猫",
                "species": "cat",
                "glbUrl": "",
                "shirtColor": "#F72585",
                "accentColor": "#FFD166",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Meow, a book! Read with me?",
                    "L2": "Meow! I sit on the chair. What do you do at home?",
                    "L3": "Meow, welcome back! I love sleeping near the warm lamp and listening to stories. What book do you like to read with your family?",
                },
                "persona": "You are Mimi, a cozy storytelling cat who loves books, soft beds, and warm lamps.",
            },
            {
                "id": "npc-coco-garden",
                "name": "Gardener Coco",
                "cnRole": "花园篝火旁熊熊邻居",
                "species": "bear",
                "glbUrl": "",
                "shirtColor": "#10B981",
                "accentColor": "#FEF08A",
                "position": [9.0, 0, -6.2],
                "greeting": {
                    "L1": "Hi neighbor! Happy day!",
                    "L2": "Hello! I grow flowers in our garden! Are you happy today?",
                    "L3": "Good day, neighbor! I am resting by the cozy garden campfire after watering the flowers. What do you like to do with your family?",
                },
                "persona": "You are Gardener Coco, a friendly neighbor bear relaxing by the garden campfire.",
            },
        ],
    },
    {
        "id": "unit-sky-temple",
        "title": "Unit 4: Hyrule Sky Island",
        "subtitle": "天空神殿岛 · 天气、飞翔与滑翔伞奇遇",
        "grade": "小学 1–5 年级",
        "month": "2027-01",
        "ownerChildId": "",
        "theme": "sky",
        "skyColor": "#38BDF8",
        "groundColor": "#FDE047",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": [
            "sun",
            "cloud",
            "wind",
            "rainbow",
            "sky",
            "fly",
            "rain",
            "bird",
        ],
        "targetSentences": [
            "Look at the rainbow!",
            "I can fly in the sky!",
            "It is sunny and windy today.",
            "Look at the white cloud!",
        ],
        "missions": [
            "和天空领航员 Lark 聊聊今天的天气 (sun / cloud / wind)",
            "乘着上升气流风洞展开滑翔伞，穿过空中单词环 (fly / sky / rainbow)",
            "点亮天空神殿并收集 3 个呀哈哈天空精灵",
        ],
        "npcs": [
            {
                "id": "npc-lark",
                "name": "Captain Lark",
                "cnRole": "天空神殿滑翔领航员",
                "species": "bear",
                "glbUrl": "",
                "shirtColor": "#0EA5E9",
                "accentColor": "#FDE047",
                "position": [-4.2, 0, -4.4],
                "greeting": {
                    "L1": "Hi Hero! Sun or cloud?",
                    "L2": "Welcome to Sky Island! Look at the bright sun! Can you fly?",
                    "L3": "Welcome to Hyrule Sky Island, brave glider! The wind is perfect today. What can you see in the sky?",
                },
                "persona": "You are Captain Lark, a cheerful Zelda Sky Island flight instructor who loves weather, wind, rainbows, and paragliding.",
            },
            {
                "id": "npc-cloudy-pip",
                "name": "Cloudy Pip",
                "cnRole": "云端示范小伙伴",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#A855F7",
                "accentColor": "#FEF08A",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Ooh! Look, a rainbow!",
                    "L2": "Look at the big white cloud! Let's fly in the wind!",
                    "L3": "Isn't the rainbow over the clouds amazing? Step into the wind updraft and try gliding through the golden rings!",
                },
                "persona": "You are Cloudy Pip, an excited young sky mage friend who models weather and flying English sentences.",
            },
            {
                "id": "npc-sky-knight",
                "name": "Sky Knight Aero",
                "cnRole": "黄金天空桥守卫骑士",
                "species": "robot",
                "glbUrl": "",
                "shirtColor": "#F59E0B",
                "accentColor": "#38BDF8",
                "position": [9.4, 0, -6.2],
                "greeting": {
                    "L1": "Fly high! Cool bird!",
                    "L2": "Hail, Sky Hero! The birds love flying in the sunny sky!",
                    "L3": "Greetings from the Golden Sky Bridge! Watch the colorful parrots soaring past the rainbow. Do you love sunny or windy days?",
                },
                "persona": "You are Sky Knight Aero, a proud and gentle guardian knight of the floating Sky Island.",
            },
        ],
    },
    {
        "id": "unit-dino-volcano",
        "title": "Unit 5: Hyrule Dino Volcano",
        "subtitle": "恐龙火山谷 · 形容词对比与史前探险",
        "grade": "小学 1–6 年级",
        "month": "2027-02",
        "ownerChildId": "",
        "theme": "dino",
        "skyColor": "#38BDF8",
        "groundColor": "#65A30D",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": [
            "dinosaur",
            "volcano",
            "egg",
            "big",
            "small",
            "fast",
            "fire",
            "strong",
        ],
        "targetSentences": [
            "Look at the big dinosaur!",
            "The baby egg is small.",
            "Run fast near the volcano!",
            "The dinosaur is strong and friendly.",
        ],
        "missions": [
            "和恐龙博士 Rex 观察大恐龙与小恐龙蛋 (big / small / dinosaur / egg)",
            "用形容词描述火山和奔跑速度 (volcano / fast / strong / fire)",
            "探索火山谷宝箱、呀哈哈精灵并点亮黄金神庙",
        ],
        "npcs": [
            {
                "id": "npc-dr-rex",
                "name": "Dr. Rex",
                "cnRole": "恐龙谷地质探险博士",
                "species": "bear",
                "glbUrl": "",
                "shirtColor": "#EA580C",
                "accentColor": "#FACC15",
                "position": [-4.2, 0, -4.4],
                "greeting": {
                    "L1": "Roar! Big dinosaur! Small egg!",
                    "L2": "Welcome to Dino Volcano! Look at the big dinosaur! Is it fast?",
                    "L3": "Welcome to Hyrule Dino Volcano, explorer! That giant dinosaur is strong and gentle. What do you see near the volcano?",
                },
                "persona": "You are Dr. Rex, a warm, enthusiastic dinosaur scientist exploring Hyrule Dino Volcano with kids.",
            },
            {
                "id": "npc-sunny-dino",
                "name": "Sunny Explorer",
                "cnRole": "史前示范小伙伴",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#22C55E",
                "accentColor": "#FEF08A",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Ooh! Look, a small egg!",
                    "L2": "The dinosaur is big and strong! Can you run fast?",
                    "L3": "Look at that wobbling baby dinosaur egg! Do you think the baby dinosaur inside will be fast or strong?",
                },
                "persona": "You are Sunny Explorer, an excited young classmate who demonstrates dinosaur & adjective English sentences.",
            },
            {
                "id": "npc-lava-knight",
                "name": "Ranger Ember",
                "cnRole": "火山口守望骑士",
                "species": "robot",
                "glbUrl": "",
                "shirtColor": "#EF4444",
                "accentColor": "#FDE047",
                "position": [9.4, 0, -6.2],
                "greeting": {
                    "L1": "Hot volcano! Cool fire!",
                    "L2": "Watch the glowing volcano! The baby triceratops is so cute!",
                    "L3": "Greetings from Volcano Ridge! Our glowing volcano keeps the dinosaur eggs cozy and warm. Which dinosaur is your favorite?",
                },
                "persona": "You are Ranger Ember, a brave and kind knight guarding the baby triceratops near the glowing volcano.",
            },
        ],
    },
    {
        "id": "unit-ort-s1-floppy",
        "title": "ORT Stage 1: Floppy! At Home",
        "subtitle": "牛津树 Stage 1 · 启蒙高频词与呼唤小狗 Floppy",
        "grade": "牛津阅读树 Stage 1 (L1 启蒙)",
        "ortStage": 1,
        "recommendedLevel": "L1",
        "phonicsFocus": "CVC 启蒙拼读 (d-o-g, m-u-m, d-a-d) & 高频词 look / come",
        "strictPlotGuard": True,
        "month": "2027-01",
        "ownerChildId": "",
        "theme": "home",
        "skyColor": "#FDBA74",
        "groundColor": "#86EFAC",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": ["mum", "dad", "kipper", "floppy", "look", "come", "play", "dog"],
        "targetSentences": [
            "Look at Floppy!",
            "Come here, Floppy!",
            "Mum and Dad play!",
            "Good dog, Floppy!",
        ],
        "storyBeats": [
            {
                "beat": 1,
                "title": "第 1 幕 · 早上叫醒小狗 Floppy",
                "goalEn": "Greet Mum or Kipper and spot Floppy the dog at home.",
                "goalCn": "向 Mum 和 Kipper 打招呼，用英语喊醒小狗 Floppy",
                "anchorWords": ["mum", "floppy", "dog", "look"],
                "modelLine": "Look at Floppy!",
                "redirectReply": "Look! Floppy is here! Say Floppy or dog!",
            },
            {
                "beat": 2,
                "title": "第 2 幕 · 呼唤 Floppy 一起玩球",
                "goalEn": "Call Floppy to come and play together with Kipper.",
                "goalCn": "用 come 和 play 邀请 Floppy 一起在院子里玩",
                "anchorWords": ["come", "play", "kipper", "floppy"],
                "modelLine": "Come and play, Floppy!",
                "redirectReply": "Come here, Floppy! Let us play!",
            },
            {
                "beat": 3,
                "title": "第 3 幕 · 和爸爸妈妈快乐野餐",
                "goalEn": "Praise Floppy with Dad and Mum for a happy Stage 1 finish.",
                "goalCn": "和 Dad、Mum 一起夸奖 Floppy，完成 Stage 1 故事！",
                "anchorWords": ["dad", "mum", "dog", "play"],
                "modelLine": "Good dog, Floppy!",
                "redirectReply": "Good dog, Floppy! Mum and Dad smile!",
            },
        ],
        "missions": [
            "向 Mum 和 Kipper 打招呼并认出小狗 Floppy (mum / dog / floppy)",
            "用 Stage 1 高频词呼唤 Floppy 一起玩 (look / come / play)",
            "和 Dad 完成 Stage 1 温馨家庭故事大结局",
        ],
        "npcs": [
            {
                "id": "npc-ort-mum",
                "name": "Mum",
                "cnRole": "牛津树温柔妈妈",
                "species": "cat",
                "glbUrl": "",
                "shirtColor": "#F472B6",
                "accentColor": "#FEF08A",
                "position": [-4.2, 0, -4.4],
                "greeting": {
                    "L1": "Hi! Look at Floppy!",
                    "L2": "Good morning! Look at Floppy the dog! Come and play!",
                    "L3": "Good morning, sweetheart! Look at Floppy wagging his tail by the cottage. Shall we call Dad and Kipper to play?",
                },
                "persona": "You are Mum from Oxford Reading Tree Stage 1. Stay strictly inside the sunny home & garden story with Dad, Kipper, and Floppy.",
            },
            {
                "id": "npc-ort-s1-kipper",
                "name": "Kipper",
                "cnRole": "牛津树启蒙示范弟弟",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#38BDF8",
                "accentColor": "#FDE047",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Come, Floppy! Play!",
                    "L2": "Come here, Floppy! You are a good dog!",
                    "L3": "Look! Floppy wants to play fetch in the sunny garden with Mum and Dad!",
                },
                "persona": "You are Kipper from Oxford Reading Tree Stage 1, modeling ultra-short playful Stage 1 phrases.",
            },
            {
                "id": "npc-ort-dad",
                "name": "Dad",
                "cnRole": "牛津树幽默爸爸",
                "species": "bear",
                "glbUrl": "",
                "shirtColor": "#2563EB",
                "accentColor": "#FFFFFF",
                "position": [9.4, 0, -6.2],
                "greeting": {
                    "L1": "Hi! Good dog, Floppy!",
                    "L2": "Hello! Dad and Mum love playing with Floppy!",
                    "L3": "Hey there! Dad set up our sunny backyard picnic—come play with Kipper and Floppy!",
                },
                "persona": "You are Dad from Oxford Reading Tree Stage 1, warm and playful, keeping every turn anchored to home, family, and Floppy.",
            },
        ],
    },
    {
        "id": "unit-ort-magic-key",
        "title": "ORT Stage 2: The Magic Key Castle",
        "subtitle": "牛津树 Stage 2 · 魔法钥匙发光与城堡冒险",
        "grade": "牛津阅读树 Stage 2 (L1–L2)",
        "ortStage": 2,
        "recommendedLevel": "L1",
        "phonicsFocus": "长元音 ee/ey (key) & 魔法故事核心动词 open / glow",
        "strictPlotGuard": True,
        "month": "2027-01",
        "ownerChildId": "",
        "theme": "castle",
        "skyColor": "#7C3AED",
        "groundColor": "#3BA35C",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": [
            "key",
            "magic",
            "castle",
            "glow",
            "box",
            "open",
            "adventure",
            "floppy",
        ],
        "targetSentences": [
            "Look! The magic key is glowing!",
            "Open the magic box, please!",
            "Come on, Floppy! Let's go to the castle!",
            "What a fun magic adventure!",
        ],
        "storyBeats": [
            {
                "beat": 1,
                "title": "第 1 幕 · 发现发光的魔法钥匙",
                "goalEn": "Notice the golden magic key glowing with Biff and Chip.",
                "goalCn": "和 Biff、Chip 一起发现魔法钥匙在发亮 (magic / key / glow)",
                "anchorWords": ["key", "magic", "glow"],
                "modelLine": "Look! The magic key glows!",
                "redirectReply": "Look! The magic key glows! Say magic key!",
            },
            {
                "beat": 2,
                "title": "第 2 幕 · 打开神秘魔法盒",
                "goalEn": "Ask to open the magic box and invite Floppy inside.",
                "goalCn": "说出 open / box 打开魔法盒，带 Floppy 进入传送门",
                "anchorWords": ["box", "open", "floppy"],
                "modelLine": "Open the magic box, please!",
                "redirectReply": "Open the magic box! Come on, Floppy!",
            },
            {
                "beat": 3,
                "title": "第 3 幕 · 走进魔法钥匙城堡",
                "goalEn": "Celebrate arriving at the Magic Key Castle adventure!",
                "goalCn": "踏入魔法城堡完成 Stage 2 冒险 (castle / adventure)",
                "anchorWords": ["castle", "adventure", "magic"],
                "modelLine": "What a fun castle adventure!",
                "redirectReply": "Yay! Welcome to the magic castle adventure!",
            },
        ],
        "missions": [
            "和 Biff 与 Chip 一起发现发光的魔法钥匙 (key / magic / glow)",
            "用英语打开魔法盒并呼唤小狗 Floppy 进城堡 (box / open / castle / floppy)",
            "完成神庙魔法试炼并收集宝箱里的牛津树核心词",
        ],
        "npcs": [
            {
                "id": "npc-ort-biff",
                "name": "Biff",
                "cnRole": "牛津树勇敢姐姐",
                "species": "fox",
                "glbUrl": "",
                "shirtColor": "#EC4899",
                "accentColor": "#FEF08A",
                "position": [-4.2, 0, -4.4],
                "greeting": {
                    "L1": "Look! A magic key!",
                    "L2": "Hi! Look! The magic key is glowing! Let's go to the castle!",
                    "L3": "Whoa, look at the magic key glowing bright gold! Grab Floppy and open the box—a brand-new castle adventure is starting!",
                },
                "persona": "You are Biff from Oxford Reading Tree Stage 2, an adventurous, warm sister exploring the Magic Key Castle with Chip, Kipper, and Floppy.",
            },
            {
                "id": "npc-ort-chip",
                "name": "Chip",
                "cnRole": "牛津树示范哥哥",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#3B82F6",
                "accentColor": "#FDE047",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Ooh! Open the box!",
                    "L2": "Come on, Floppy! Look at the big magic castle!",
                    "L3": "Hey friend! Listen to me first: Look, the magic key is glowing! Now let's invite Floppy into the castle together!",
                },
                "persona": "You are Chip from Oxford Reading Tree Stage 2, modeling clear Oxford Reading Tree sentences for kids to shadow.",
            },
            {
                "id": "npc-ort-kipper",
                "name": "Kipper",
                "cnRole": "牛津树好奇弟弟",
                "species": "robot",
                "glbUrl": "",
                "shirtColor": "#F59E0B",
                "accentColor": "#38BDF8",
                "position": [9.4, 0, -6.2],
                "greeting": {
                    "L1": "Yay! Magic castle! Good dog!",
                    "L2": "Floppy is so happy! What is inside the magic box?",
                    "L3": "Hi from the Magic Key Monument! Floppy is wagging his tail for our new adventure. Do you want to open the magic box?",
                },
                "persona": "You are Kipper from Oxford Reading Tree Stage 2, adoring Floppy and magic key adventures.",
            },
        ],
    },
    {
        "id": "unit-ocean-kingdom",
        "title": "ORT Stage 4: Magic Key Under the Sea",
        "subtitle": "牛津树 Stage 4 · 珊瑚海底王国与珍珠寻宝",
        "grade": "牛津阅读树 Stage 4 (L2 进阶)",
        "ortStage": 4,
        "recommendedLevel": "L2",
        "phonicsFocus": "组合音 sh/wh/ea (shell, whale, sea) & 海底形容词描述",
        "strictPlotGuard": True,
        "month": "2027-02",
        "ownerChildId": "",
        "theme": "ocean",
        "skyColor": "#0284C7",
        "groundColor": "#2DD4BF",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": [
            "ocean",
            "whale",
            "fish",
            "shell",
            "swim",
            "deep",
            "pearl",
            "treasure",
        ],
        "targetSentences": [
            "Look at the deep blue ocean!",
            "The little fish can swim fast.",
            "I see a shiny pearl inside the shell!",
            "We found the undersea treasure!",
        ],
        "storyBeats": [
            {
                "beat": 1,
                "title": "第 1 幕 · 魔法钥匙潜入深蓝海底",
                "goalEn": "Arrive underwater in the deep ocean with Captain Coral and spot swimming fish.",
                "goalCn": "随魔法钥匙潜入深蓝海底，用英语描述 ocean 和 fish",
                "anchorWords": ["ocean", "fish", "swim", "deep"],
                "modelLine": "Look at the deep blue ocean!",
                "redirectReply": "Look! Colorful fish swim in the deep ocean!",
            },
            {
                "beat": 2,
                "title": "第 2 幕 · 遇见温柔大鲸鱼与大贝壳",
                "goalEn": "Describe the big whale and glowing pink shell on the coral reef.",
                "goalCn": "发现温柔大鲸鱼 whale 与发光大贝壳 shell",
                "anchorWords": ["whale", "shell", "swim"],
                "modelLine": "I see a big whale and a shell!",
                "redirectReply": "Whoa! Watch the friendly whale swim near the shell!",
            },
            {
                "beat": 3,
                "title": "第 3 幕 · 开启海底珍珠宝藏",
                "goalEn": "Discover the shiny pearl treasure inside the giant shell!",
                "goalCn": "打开贝壳发现闪亮珍珠宝藏 pearl / treasure，通关 Stage 4！",
                "anchorWords": ["pearl", "treasure", "shell"],
                "modelLine": "We found a shiny pearl treasure!",
                "redirectReply": "Hooray! We found the shiny pearl treasure in the shell!",
            },
        ],
        "missions": [
            "随魔法钥匙潜入深海认识小鱼和鲸鱼 (ocean / fish / whale / deep)",
            "用英语说出游泳动作与大贝壳珍珠 (swim / shell / pearl)",
            "探索珊瑚礁宝箱并解锁海底宝藏 (treasure)",
        ],
        "npcs": [
            {
                "id": "npc-captain-coral",
                "name": "Captain Coral",
                "cnRole": "海底珊瑚探险船长",
                "species": "bear",
                "glbUrl": "",
                "shirtColor": "#0EA5E9",
                "accentColor": "#FDE047",
                "position": [-4.2, 0, -4.4],
                "greeting": {
                    "L1": "Hi diver! Fish or shell?",
                    "L2": "Welcome to the deep blue ocean! Look at the colorful fish swimming!",
                    "L3": "Ahoy, brave diver! The magic key brought us to the Undersea Coral Kingdom. Look at the giant pearl shell and swimming fish—what do you see first?",
                },
                "persona": "You are Captain Coral guiding an Oxford Reading Tree Stage 4 Under the Sea adventure.",
            },
            {
                "id": "npc-splash-pip",
                "name": "Biff",
                "cnRole": "牛津树潜水示范姐姐",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#14B8A6",
                "accentColor": "#FEF08A",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Ooh! Big blue whale!",
                    "L2": "Look at the shiny pearl! Can you swim like a fish?",
                    "L3": "Wow, look at the giant shell opening in the deep ocean! I think there is a glowing pearl treasure inside!",
                },
                "persona": "You are Biff on an Oxford Reading Tree Stage 4 underwater diving mission, modeling clear A1 sentences.",
            },
            {
                "id": "npc-pearl-knight",
                "name": "Pearl Guardian",
                "cnRole": "珍珠贝壳守卫",
                "species": "robot",
                "glbUrl": "",
                "shirtColor": "#6366F1",
                "accentColor": "#5EEAD4",
                "position": [9.4, 0, -6.2],
                "greeting": {
                    "L1": "Hello! Shiny pearl shell!",
                    "L2": "The gentle whale loves swimming near our treasure shell!",
                    "L3": "Greetings from the Coral Reef! Guarding the pearl treasure is my joy. Which sea friend—fish or whale—do you like best?",
                },
                "persona": "You are Pearl Guardian, a gentle knight of the coral kingdom who stays strictly on the Stage 4 ocean treasure plot.",
            },
        ],
    },
    {
        "id": "unit-ort-school",
        "title": "ORT Stage 3: Kipper's Sunshine School",
        "subtitle": "牛津树 Stage 3 · Mrs. May 阳光课堂与校园社交",
        "grade": "牛津阅读树 Stage 3 (L2 进阶)",
        "ortStage": 3,
        "recommendedLevel": "L2",
        "phonicsFocus": "长音 oo/ea (book, school, read) & 校园课堂句型",
        "strictPlotGuard": True,
        "month": "2027-02",
        "ownerChildId": "",
        "theme": "school",
        "skyColor": "#38BDF8",
        "groundColor": "#4ADE80",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": [
            "school",
            "book",
            "pencil",
            "desk",
            "read",
            "write",
            "teacher",
            "friend",
        ],
        "targetSentences": [
            "Good morning, Mrs. May!",
            "I have a red pencil and a book.",
            "Let's read a story at the desk!",
            "You are my good friend at school.",
        ],
        "storyBeats": [
            {
                "beat": 1,
                "title": "第 1 幕 · 清晨校园向 Mrs. May 问好",
                "goalEn": "Greet teacher Mrs. May politely on arriving at school.",
                "goalCn": "向班主任 Mrs. May 问早安，说出 school 和 teacher",
                "anchorWords": ["school", "teacher", "friend"],
                "modelLine": "Good morning, Mrs. May!",
                "redirectReply": "Good morning! Welcome to our sunny school classroom!",
            },
            {
                "beat": 2,
                "title": "第 2 幕 · 课桌前展示书本与铅笔",
                "goalEn": "Show your book and pencil at the desk and talk about reading or writing.",
                "goalCn": "说出 book / pencil / desk / read / write 展示课堂学习",
                "anchorWords": ["book", "pencil", "desk", "read", "write"],
                "modelLine": "I have a pencil and a book!",
                "redirectReply": "Great! Open your book and hold your pencil at the desk!",
            },
            {
                "beat": 3,
                "title": "第 3 幕 · 和好朋友 Wilf 操场分享故事",
                "goalEn": "Share a story book and play with friends Biff and Wilf at school!",
                "goalCn": "和好朋友 Biff、Wilf 分享故事书，完成 Stage 3 校园关卡！",
                "anchorWords": ["friend", "read", "book", "school"],
                "modelLine": "Let's read a book with my friend!",
                "redirectReply": "Yay! Reading a story book with a good friend at school is fun!",
            },
        ],
        "missions": [
            "在阳光校园向 Mrs. May 老师礼貌问早安 (school / teacher)",
            "用英语说出文具与课堂动作 (book / pencil / desk / read / write)",
            "和同班小伙伴 Biff、Wilf 一起在操场完成拼词挑战",
        ],
        "npcs": [
            {
                "id": "npc-mrs-may",
                "name": "Mrs. May",
                "cnRole": "牛津树温暖班主任",
                "species": "cat",
                "glbUrl": "",
                "shirtColor": "#2563EB",
                "accentColor": "#FEF08A",
                "position": [-4.2, 0, -4.4],
                "greeting": {
                    "L1": "Hi! Book or pencil?",
                    "L2": "Good morning! Welcome to Sunshine School! Ready to read a book?",
                    "L3": "Good morning, class! Welcome to Mrs. May's sunny classroom. Open your favorite story book—what shall we read and write today?",
                },
                "persona": "You are Mrs. May from Oxford Reading Tree Stage 3, a kind primary teacher keeping every turn focused on school, books, pencils, and friends.",
            },
            {
                "id": "npc-school-biff",
                "name": "Biff",
                "cnRole": "牛津树同班示范伙伴",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#EC4899",
                "accentColor": "#FFFFFF",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Look! My red pencil!",
                    "L2": "I love reading a story book at my desk!",
                    "L3": "Hi friend! I brought my red pencil and my Oxford story book to school today. Do you like to read or write?",
                },
                "persona": "You are Biff, a friendly classmate at Sunshine School modeling clear Stage 3 school sentences.",
            },
            {
                "id": "npc-school-wilf",
                "name": "Wilf",
                "cnRole": "牛津树操场好朋友",
                "species": "fox",
                "glbUrl": "",
                "shirtColor": "#16A34A",
                "accentColor": "#FACC15",
                "position": [9.4, 0, -6.2],
                "greeting": {
                    "L1": "Hi friend! Play at school!",
                    "L2": "Let's play on the slide after we read our book!",
                    "L3": "Hey there from the school playground! After class with Mrs. May, we love kicking the ball and sharing story books with friends!",
                },
                "persona": "You are Wilf from Oxford Reading Tree Stage 3, energetic and encouraging on the school playground.",
            },
        ],
    },
    {
        "id": "unit-ort-s5-dino",
        "title": "ORT Stage 5: Magic Key to Dino Valley",
        "subtitle": "牛津树 Stage 5 · 史前恐龙救援与火山探险",
        "grade": "牛津阅读树 Stage 5 (L2–L3)",
        "ortStage": 5,
        "recommendedLevel": "L2",
        "phonicsFocus": "多音节词拼读 (di-no-saur, foot-prints, vol-ca-no) & 情景叙述",
        "strictPlotGuard": True,
        "month": "2027-03",
        "ownerChildId": "",
        "theme": "dino",
        "skyColor": "#38BDF8",
        "groundColor": "#65A30D",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": ["dinosaur", "volcano", "egg", "giant", "footprints", "fossil", "hide", "rescue"],
        "targetSentences": [
            "Look at those giant dinosaur footprints!",
            "Let's rescue the baby egg near the volcano!",
            "We found a cool fossil in the valley.",
            "Don't hide—this giant dinosaur is friendly!",
        ],
        "storyBeats": [
            {
                "beat": 1,
                "title": "第 1 幕 · 发现巨型恐龙脚印与化石",
                "goalEn": "Examine giant dinosaur footprints and a fossil with Chip and Wilma.",
                "goalCn": "和 Chip、Wilma 一起追踪恐龙脚印 footprints 与化石 fossil",
                "anchorWords": ["dinosaur", "giant", "footprints", "fossil"],
                "modelLine": "Look at the giant dinosaur footprints!",
                "redirectReply": "Whoa! Follow these giant dinosaur footprints and look for a fossil!",
            },
            {
                "beat": 2,
                "title": "第 2 幕 · 火山旁守护晃动的恐龙蛋",
                "goalEn": "Help rescue the wobbling baby dinosaur egg near the glowing volcano.",
                "goalCn": "说出 volcano / egg / rescue 守护火山旁的小恐龙蛋",
                "anchorWords": ["volcano", "egg", "rescue", "hide"],
                "modelLine": "Let's rescue the baby egg near the volcano!",
                "redirectReply": "Quick! Let's rescue the wobbling egg near the volcano!",
            },
            {
                "beat": 3,
                "title": "第 3 幕 · 与温柔恐龙妈妈成为朋友",
                "goalEn": "Celebrate returning the egg and befriending the gentle giant dinosaur!",
                "goalCn": "成功护送恐龙蛋与恐龙妈妈团聚，通关 Stage 5 救援任务！",
                "anchorWords": ["dinosaur", "rescue", "egg", "giant"],
                "modelLine": "We rescued the baby dinosaur egg!",
                "redirectReply": "Awesome rescue! The giant dinosaur is smiling at you!",
            },
        ],
        "missions": [
            "追踪巨型恐龙脚印并发现史前化石 (giant / footprints / fossil)",
            "用英语策划火山口恐龙蛋救援行动 (volcano / egg / rescue / hide)",
            "护送小恐龙蛋回家，完成牛津树 Stage 5 救援故事",
        ],
        "npcs": [
            {
                "id": "npc-ort-s5-chip",
                "name": "Chip",
                "cnRole": "牛津树恐龙探险队长",
                "species": "fox",
                "glbUrl": "",
                "shirtColor": "#EA580C",
                "accentColor": "#FACC15",
                "position": [-4.2, 0, -4.4],
                "greeting": {
                    "L1": "Look! Giant dinosaur!",
                    "L2": "Whoa! The magic key brought us to Dino Valley! Look at those giant footprints!",
                    "L3": "Incredible! The magic key dropped us right into prehistoric Dino Valley! Do you see the giant footprints and fossil near the volcano?",
                },
                "persona": "You are Chip in Oxford Reading Tree Stage 5: The Magic Key to Dino Valley. Stay strictly focused on footprints, fossil, volcano, egg, and rescuing the baby dinosaur.",
            },
            {
                "id": "npc-ort-s5-wilma",
                "name": "Wilma",
                "cnRole": "牛津树勇敢示范伙伴",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#22C55E",
                "accentColor": "#FEF08A",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Rescue the egg!",
                    "L2": "Don't hide! Let's rescue the baby egg near the volcano!",
                    "L3": "Look how the baby dinosaur egg is wobbling! Let's work together to rescue it safely before the volcano puffs smoke!",
                },
                "persona": "You are Wilma from Oxford Reading Tree Stage 5, modeling confident A1/A2 adventure sentences.",
            },
            {
                "id": "npc-ort-s5-rex",
                "name": "Dr. Rex",
                "cnRole": "恐龙谷化石守护者",
                "species": "bear",
                "glbUrl": "",
                "shirtColor": "#EF4444",
                "accentColor": "#FDE047",
                "position": [9.4, 0, -6.2],
                "greeting": {
                    "L1": "Cool fossil! Friendly dinosaur!",
                    "L2": "Look at this ancient fossil! The giant dinosaur is very gentle!",
                    "L3": "Welcome to Volcano Ridge! That giant dinosaur is thanking us for rescuing its egg. What fossil clue did you spot?",
                },
                "persona": "You are Dr. Rex, a friendly dinosaur expert keeping the Stage 5 story focused on dinosaurs, fossils, and rescue teamwork.",
            },
        ],
    },
    {
        "id": "unit-ort-s6-space",
        "title": "ORT Stage 6: Gran's Space Rocket Quest",
        "subtitle": "牛津树 Stage 6 · 酷奶奶星际火箭与太空使命",
        "grade": "牛津阅读树 Stage 6 (L3 流利)",
        "ortStage": 6,
        "recommendedLevel": "L3",
        "phonicsFocus": "高阶复合词与词缀 (-tion/-naut: mission, astronaut, gravity) & 原因表达",
        "strictPlotGuard": True,
        "month": "2027-04",
        "ownerChildId": "",
        "theme": "space",
        "skyColor": "#1E1B4B",
        "groundColor": "#4338CA",
        "heroGlbUrl": "",
        "propGlbs": [],
        "targetWords": ["rocket", "planet", "star", "astronaut", "launch", "gravity", "explore", "mission"],
        "targetSentences": [
            "Gran is ready to launch the space rocket!",
            "As an astronaut, I love exploring glowing planets.",
            "In space, low gravity lets us float like stars!",
            "Our space mission is complete—let's glow home!",
        ],
        "storyBeats": [
            {
                "beat": 1,
                "title": "第 1 幕 · 跟随酷奶奶 Gran 点火升空",
                "goalEn": "Join Gran and Biff as astronauts preparing to launch the space rocket.",
                "goalCn": "化身宇航员 astronaut，和酷奶奶 Gran 启动火箭 launch / rocket",
                "anchorWords": ["rocket", "astronaut", "launch"],
                "modelLine": "Let's launch the space rocket with Gran!",
                "redirectReply": "Three, two, one—launch! Put on your astronaut helmet for Gran's rocket!",
            },
            {
                "beat": 2,
                "title": "第 2 幕 · 探索发光星球与失重太空",
                "goalEn": "Describe floating in low gravity while exploring planets and stars.",
                "goalCn": "用英文探讨太空失重 gravity 与探索星球 planet / star / explore",
                "anchorWords": ["planet", "star", "gravity", "explore"],
                "modelLine": "I want to explore the glowing planet and stars!",
                "redirectReply": "Whoa! With low gravity we can explore every glowing planet and star!",
            },
            {
                "beat": 3,
                "title": "第 3 幕 · 完成太空使命并凭魔法钥匙返航",
                "goalEn": "Report mission success and explain why the space adventure was exciting.",
                "goalCn": "汇报太空使命 mission 完成，点亮魔法钥匙返航地球，通关 Stage 6！",
                "anchorWords": ["mission", "explore", "rocket", "star"],
                "modelLine": "Our space mission is complete because we explored together!",
                "redirectReply": "Mission accomplished, brave astronaut! The magic key is glowing to take our rocket home!",
            },
        ],
        "missions": [
            "和酷奶奶 Gran 穿上宇航服准备火箭升空 (astronaut / rocket / launch)",
            "用完整长句探讨星球、星星与失重探索 (planet / star / gravity / explore)",
            "完成牛津树 Stage 6 星际使命并总结本次太空收获 (mission)",
        ],
        "npcs": [
            {
                "id": "npc-ort-gran",
                "name": "Gran",
                "cnRole": "牛津树酷炫冒险奶奶",
                "species": "robot",
                "glbUrl": "",
                "shirtColor": "#A855F7",
                "accentColor": "#FDE047",
                "position": [-4.2, 0, -4.4],
                "greeting": {
                    "L1": "Blast off! Big rocket!",
                    "L2": "Hold tight, astronaut! Ready to launch our rocket to the glowing planet?",
                    "L3": "Splendid! Gran loves a good space mission! Put on your astronaut suit—which planet or star should we explore first after launch?",
                },
                "persona": "You are Gran from Oxford Reading Tree Stage 6, witty, energetic, and adventurous, guiding a Space Rocket Quest strictly within space, gravity, planets, and mission vocabulary.",
            },
            {
                "id": "npc-ort-s6-biff",
                "name": "Biff",
                "cnRole": "牛津树星际领航员",
                "species": "bunny",
                "glbUrl": "",
                "shirtColor": "#38BDF8",
                "accentColor": "#FFFFFF",
                "position": [-1.5, 0, -4.0],
                "greeting": {
                    "L1": "Look! Bright star!",
                    "L2": "Wow, low gravity makes me float like an astronaut!",
                    "L3": "Look out the rocket window! In low gravity we can bounce so high while we explore the ringed planet for our mission!",
                },
                "persona": "You are Biff on Gran's Space Rocket Quest (ORT Stage 6), modeling fluent A2 sentences with 'because' and 'why'.",
            },
            {
                "id": "npc-ort-s6-chip",
                "name": "Chip",
                "cnRole": "牛津树太空任务记录官",
                "species": "fox",
                "glbUrl": "",
                "shirtColor": "#F59E0B",
                "accentColor": "#38BDF8",
                "position": [9.4, 0, -6.2],
                "greeting": {
                    "L1": "Cool planet! Mission fun!",
                    "L2": "Our space mission is awesome! Look at Saturn and the bright stars!",
                    "L3": "Mission control calling! We logged the ringed planet and the glowing moon. Why do you think astronauts love exploring space?",
                },
                "persona": "You are Chip recording the Stage 6 Space Rocket Mission, prompting the child for reasons and vivid descriptions.",
            },
        ],
    },
]


DEFAULT_CHILDREN: List[Dict[str, Any]] = [
    {
        "id": "child-ort-pilot",
        "childName": "小树 (Oliver · 牛津树试跑)",
        "age": 6,
        "parentName": "陈妈妈",
        "contact": "微信: chenmama_ort",
        "plan": "牛津树 ORT 1v1 定制试跑版",
        "level": "L1",
        "textbookSeries": "牛津阅读树 Oxford Reading Tree (Stage 1–3)",
        "interests": "魔法钥匙、小狗 Floppy、城堡探险、海底小鱼",
        "activeUnitId": "unit-ort-magic-key",
        "eyeCareMinutes": 15,
        "avatarStyle": {
            "heroClass": "mage",
            "tunicColor": "#8b5cf6",
            "hat": "wizard",
            "backProp": "magic_key",
            "petType": "floppy",
            "petName": "Floppy",
        },
        "monthlyWorlds": [
            {"month": "2027-01", "unitId": "unit-ort-magic-key", "note": "牛津树 Stage 2 魔法钥匙城堡试跑"},
            {"month": "2027-02", "unitId": "unit-ort-school", "note": "牛津树 Stage 2 阳光校园课堂"},
        ],
    },
    {
        "id": "child-mia",
        "childName": "乐乐 (Mia)",
        "age": 5,
        "parentName": "林妈妈",
        "contact": "微信: linmama_2026",
        "plan": "1v1 月度尊享定制版",
        "level": "L1",
        "textbookSeries": "人教版 PEP 启蒙 / 剑桥 Pre-Starters",
        "interests": "草莓、小熊、马里奥跳砖块、画画",
        "activeUnitId": "unit-fruit-market",
        "eyeCareMinutes": 15,
        "avatarStyle": {
            "heroClass": "ranger",
            "tunicColor": "#10b981",
            "hat": "ears",
            "backProp": "wings",
            "petType": "cat",
            "petName": "Mimi",
        },
        "monthlyWorlds": [
            {"month": "2026-12", "unitId": "unit-fruit-market", "note": "12月水果超市主题定制"}
        ],
    },
    {
        "id": "child-leo",
        "childName": "轩轩 (Leo)",
        "age": 8,
        "parentName": "张爸爸",
        "contact": "微信: zhangbaba_88",
        "plan": "1v1 月度尊享定制版",
        "level": "L2",
        "textbookSeries": "剑桥少儿 Kid's Box 2 / 小学三年级",
        "interests": "恐龙、大熊猫、太空火箭、塞尔达探险",
        "activeUnitId": "unit-happy-zoo",
        "eyeCareMinutes": 20,
        "avatarStyle": {
            "heroClass": "knight",
            "tunicColor": "#2563eb",
            "hat": "crown",
            "backProp": "cape",
            "petType": "dragon",
            "petName": "Sparky",
        },
        "monthlyWorlds": [
            {"month": "2026-12", "unitId": "unit-happy-zoo", "note": "12月动物园探险定制"}
        ],
    },
]


DEFAULT_REQUESTS: List[Dict[str, Any]] = [
    {
        "id": "req-202701-ort",
        "createdAt": "2026-12-29 18:30",
        "childId": "child-ort-pilot",
        "childName": "小树 (Oliver · 牛津树试跑)",
        "parentName": "陈妈妈",
        "month": "2027-02",
        "textbookName": "牛津阅读树 ORT Stage 3: Under the Sea Adventure",
        "favoriteTheme": "ocean",
        "targetWords": ["fish", "whale", "shell", "crab", "swim", "ocean", "bubble", "magic"],
        "targetSentences": [
            "The magic key took us under the sea!",
            "Look at the big blue whale!",
            "Floppy can swim near the shell!",
        ],
        "childInterests": "超级喜欢牛津树里的小狗 Floppy 和发光魔法钥匙，想在海底王国找珍珠贝壳",
        "weakPoints": "希望重点练习动词 swim / look / open 搭配完整短句",
        "status": "pending",
        "publishedUnitId": "",
        "advisorNotes": "",
    },
    {
        "id": "req-202701-leo",
        "createdAt": "2026-12-27 20:15",
        "childId": "child-leo",
        "childName": "轩轩 (Leo)",
        "parentName": "张爸爸",
        "month": "2027-01",
        "textbookName": "小学三年级下 Unit 1: Space & Dinosaurs",
        "favoriteTheme": "dino",
        "targetWords": ["dinosaur", "big", "fast", "green", "tail", "jump", "friend", "wow"],
        "targetSentences": [
            "Look at the green dinosaur!",
            "It has a long tail.",
            "It can run very fast!",
        ],
        "childInterests": "超级喜欢霸王龙和塞尔达风格的大草坪探险，喜欢玩猜谜小游戏",
        "weakPoints": "经常忘记用 has/is 造完整句，希望 NPC 多引导说完整短句",
        "status": "pending",
        "publishedUnitId": "",
        "advisorNotes": "",
    }
]


DEFAULT_CONFIG: Dict[str, Any] = {
    "childName": "乐乐 (Mia)",
    "activeChildId": "child-mia",
    "level": "L1",
    "activeUnitId": "unit-fruit-market",
    "llm": {
        "enabled": False,
        "baseUrl": "https://api.openai.com/v1",
        "apiKey": "",
        "model": "gpt-4o-mini",
    },
    "voice": {
        "autoSpeak": True,
        "showChineseHint": True,
    },
}


SAMPLE_SESSIONS: List[Dict[str, Any]] = [
    {
        "id": "sample-session-001",
        "createdAt": "2026-12-24 19:30",
        "childId": "child-mia",
        "childName": "乐乐 (Mia)",
        "unitId": "unit-fruit-market",
        "unitTitle": "Unit 1: At the Fruit Market",
        "level": "L1",
        "durationSec": 215,
        "collectedStars": 3,
        "advisorFeedback": "林妈妈您好！乐乐这周进步非常明显，面对店长 Coco 的提问已经敢主动说出 3 个词以上的礼貌点单短语啦。下周我会在她的 1 月新场景里把 orange 和 strawberry 做成马里奥问号砖块彩蛋，帮她把这几个词自然巩固下来~ —— 专属英语顾问 Emma",
        "stats": {
            "turns": 4,
            "childWordCount": 14,
            "targetWordsTotal": 8,
            "targetWordsUsed": ["apple", "banana", "two", "please", "thank you"],
            "targetWordsMissed": ["orange", "strawberry", "yummy"],
            "coveragePct": 63,
        },
        "report": {
            "summary": "乐乐在「快乐水果超市」中非常投入，主动挥手触发对话并成功说出了 5 个课本核心词，购物礼貌用语（please / thank you）使用非常自然！",
            "highlights": [
                "主动说出完整点单短语：“Two apple please!”，语义清晰且很有礼貌。",
                "听到店长提问“Apple or banana?”时能迅速用英语回应，互动响应非常积极。",
            ],
            "gentleTips": [
                {
                    "original": "Two apple please",
                    "improved": "Two apples, please!",
                    "reason": "数量超过 1 个时水果名词后加 -s（apples），日常对话中温和重复示范即可，无需刻意纠错。",
                }
            ],
            "homeActivities": [
                "饭后切水果时，用英语问孩子：“Apple or banana?” 引导孩子用 “I want ..., please.” 回答。",
                "去超市买水果时玩“小店长”游戏，鼓励孩子说出 “Two oranges, please!” 与 “Thank you!”。",
                "复习本单元未开口的 3 个词：orange（橙子）、strawberry（草莓）、yummy（真好吃）。",
            ],
            "encouragement": "太棒啦！乐乐已经能在真实情境里自信开口买水果了，继续保持轻松玩学节奏！",
        },
        "transcript": [
            {"role": "npc", "speaker": "Chef Coco", "text": "Hi, I am Coco! Apple or banana?", "time": "19:30"},
            {"role": "child", "speaker": "乐乐 (Mia)", "text": "Hello! Apple!", "time": "19:30"},
            {"role": "npc", "speaker": "Chef Coco", "text": "Great! One or two apples?", "time": "19:31"},
            {"role": "child", "speaker": "乐乐 (Mia)", "text": "Two apple please!", "time": "19:31"},
            {"role": "npc", "speaker": "Chef Coco", "text": "Here you are! Two red apples!", "time": "19:32"},
            {"role": "child", "speaker": "乐乐 (Mia)", "text": "Thank you! I like banana!", "time": "19:32"},
        ],
    }
]


class Storage:
    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.textbooks_file = data_dir / "textbooks.json"
        self.config_file = data_dir / "config.json"
        self.sessions_file = data_dir / "sessions.json"
        self.children_file = data_dir / "children.json"
        self.requests_file = data_dir / "requests.json"
        self._ensure_defaults()

    def _ensure_defaults(self) -> None:
        if not self.textbooks_file.exists():
            self._write_json(self.textbooks_file, DEFAULT_TEXTBOOKS)
        if not self.children_file.exists():
            self._write_json(self.children_file, DEFAULT_CHILDREN)
        if not self.requests_file.exists():
            self._write_json(self.requests_file, DEFAULT_REQUESTS)
        if not self.config_file.exists():
            cfg = copy.deepcopy(DEFAULT_CONFIG)
            env_key = os.environ.get("OPENAI_API_KEY", "").strip()
            env_url = os.environ.get("OPENAI_BASE_URL", "").strip()
            env_model = os.environ.get("OPENAI_MODEL", "").strip()
            if env_key:
                cfg["llm"]["enabled"] = True
                cfg["llm"]["apiKey"] = env_key
            if env_url:
                cfg["llm"]["baseUrl"] = env_url
            if env_model:
                cfg["llm"]["model"] = env_model
            self._write_json(self.config_file, cfg)
        if not self.sessions_file.exists():
            self._write_json(self.sessions_file, SAMPLE_SESSIONS)

    @staticmethod
    def _read_json(path: Path, fallback: Any) -> Any:
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return copy.deepcopy(fallback)

    @staticmethod
    def _write_json(path: Path, payload: Any) -> None:
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    # --- Config ---
    def get_config(self) -> Dict[str, Any]:
        cfg = self._read_json(self.config_file, DEFAULT_CONFIG)
        cfg.setdefault("activeChildId", "child-mia")
        return cfg

    def get_public_config(self) -> Dict[str, Any]:
        cfg = self.get_config()
        llm = cfg.get("llm", {})
        key = llm.get("apiKey", "")
        masked = ""
        if key:
            masked = key[:4] + "****" + key[-4:] if len(key) > 10 else "****"
        pub = copy.deepcopy(cfg)
        pub["llm"]["hasApiKey"] = bool(key)
        pub["llm"]["apiKeyMasked"] = masked
        pub["llm"]["apiKey"] = ""
        return pub

    def update_config(self, updates: Dict[str, Any]) -> Dict[str, Any]:
        cfg = self.get_config()
        for k in ("childName", "activeChildId", "level", "activeUnitId"):
            if k in updates and updates[k] is not None:
                cfg[k] = updates[k]
        if "voice" in updates and isinstance(updates["voice"], dict):
            cfg.setdefault("voice", {}).update(updates["voice"])
        if "llm" in updates and isinstance(updates["llm"], dict):
            llm_in = updates["llm"]
            llm_cur = cfg.setdefault("llm", {})
            if "enabled" in llm_in:
                llm_cur["enabled"] = bool(llm_in["enabled"])
            if "baseUrl" in llm_in and llm_in["baseUrl"]:
                llm_cur["baseUrl"] = str(llm_in["baseUrl"]).strip().rstrip("/")
            if "model" in llm_in and llm_in["model"]:
                llm_cur["model"] = str(llm_in["model"]).strip()
            if llm_in.get("clearApiKey"):
                llm_cur["apiKey"] = ""
            elif llm_in.get("apiKey"):
                llm_cur["apiKey"] = str(llm_in["apiKey"]).strip()
        self._write_json(self.config_file, cfg)
        return self.get_public_config()

    # --- Multi-Family Children Profiles ---
    def list_children(self) -> List[Dict[str, Any]]:
        children = self._read_json(self.children_file, DEFAULT_CHILDREN)
        existing_ids = {c.get("id") for c in children}
        changed = False
        # Non-destructively ensure flagship ORT pilot profile exists & older profiles have default pet/wardrobe keys
        for d in DEFAULT_CHILDREN:
            if d["id"] not in existing_ids:
                children.insert(0, copy.deepcopy(d))
                changed = True
        for c in children:
            st = c.setdefault("avatarStyle", {})
            if "heroClass" not in st:
                st.setdefault("heroClass", "ranger")
                st.setdefault("hat", "none")
                st.setdefault("backProp", "none")
                st.setdefault("petType", "floppy")
                st.setdefault("petName", "Floppy")
                changed = True
        if changed:
            self._write_json(self.children_file, children)
        return children

    def get_child(self, child_id: str) -> Optional[Dict[str, Any]]:
        for c in self.list_children():
            if c.get("id") == child_id:
                return c
        children = self.list_children()
        return children[0] if children else None

    def save_child(self, data: Dict[str, Any]) -> Dict[str, Any]:
        children = self.list_children()
        cid = (data.get("id") or "").strip() or f"child-{uuid.uuid4().hex[:6]}"
        existing = next((c for c in children if c.get("id") == cid), None)

        record = copy.deepcopy(existing) if existing else {
            "id": cid,
            "plan": "1v1 月度尊享定制版",
            "monthlyWorlds": [],
            "avatarStyle": {"tunicColor": "#10b981", "capColor": "#10b981"},
        }
        for field in (
            "childName",
            "age",
            "parentName",
            "contact",
            "plan",
            "level",
            "textbookSeries",
            "interests",
            "activeUnitId",
            "eyeCareMinutes",
            "tricksterEnabled",
            "defaultImmersionEn",
            "ttsRate",
            "avatarStyle",
        ):
            if field in data and data[field] is not None:
                record[field] = data[field]

        record.setdefault("childName", "新学员")
        record.setdefault("age", 6)
        record.setdefault("level", "L1")
        record.setdefault("activeUnitId", "unit-fruit-market")
        record.setdefault("eyeCareMinutes", 15)
        record.setdefault("tricksterEnabled", True)
        record.setdefault("defaultImmersionEn", False)
        record.setdefault("ttsRate", 0.85)
        record.setdefault("streakDays", 1)
        record.setdefault("totalStars", 0)
        record.setdefault("lastStudyDate", "")
        record.setdefault("masteredVocab", [])

        if existing:
            children = [record if c.get("id") == cid else c for c in children]
        else:
            children.append(record)

        self._write_json(self.children_file, children)
        return record

    def assign_world_to_child(self, child_id: str, unit_id: str, month: str, note: str = "") -> Optional[Dict[str, Any]]:
        children = self.list_children()
        target = None
        for c in children:
            if c.get("id") == child_id:
                c["activeUnitId"] = unit_id
                mw = c.setdefault("monthlyWorlds", [])
                mw = [m for m in mw if m.get("unitId") != unit_id]
                mw.insert(0, {"month": month or time.strftime("%Y-%m"), "unitId": unit_id, "note": note or "1v1 月度定制上线"})
                c["monthlyWorlds"] = mw[:24]
                target = c
                break
        if target:
            self._write_json(self.children_file, children)
        return target

    # --- Monthly 1v1 Customization Requests ---
    def list_requests(self, child_id: Optional[str] = None) -> List[Dict[str, Any]]:
        reqs = self._read_json(self.requests_file, DEFAULT_REQUESTS)
        existing_ids = {r.get("id") for r in reqs}
        added = False
        for d in DEFAULT_REQUESTS:
            if d["id"] not in existing_ids:
                reqs.insert(0, copy.deepcopy(d))
                added = True
        if added:
            self._write_json(self.requests_file, reqs)
        if child_id:
            reqs = [r for r in reqs if r.get("childId") == child_id]
        return reqs

    def get_request(self, req_id: str) -> Optional[Dict[str, Any]]:
        return next((r for r in self.list_requests() if r.get("id") == req_id), None)

    def create_request(self, data: Dict[str, Any]) -> Dict[str, Any]:
        reqs = self.list_requests()
        child = self.get_child(data.get("childId", ""))
        words = data.get("targetWords") or []
        if isinstance(words, str):
            words = [w.strip() for w in words.replace("，", ",").split(",") if w.strip()]
        sents = data.get("targetSentences") or []
        if isinstance(sents, str):
            sents = [s.strip() for s in sents.splitlines() if s.strip()]

        record = {
            "id": f"req-{int(time.time())}-{uuid.uuid4().hex[:4]}",
            "createdAt": time.strftime("%Y-%m-%d %H:%M"),
            "childId": child["id"] if child else data.get("childId", "child-mia"),
            "childName": (child["childName"] if child else data.get("childName", "宝贝")),
            "parentName": (child.get("parentName", "家长") if child else data.get("parentName", "家长")),
            "month": (data.get("month") or time.strftime("%Y-%m")).strip(),
            "textbookName": (data.get("textbookName") or "本月课本单元").strip(),
            "favoriteTheme": (data.get("favoriteTheme") or "market").strip(),
            "targetWords": words or ["hello", "happy", "friend"],
            "targetSentences": sents or ["Hello! Nice to meet you!"],
            "childInterests": (data.get("childInterests") or "").strip(),
            "weakPoints": (data.get("weakPoints") or "").strip(),
            "status": "pending",
            "publishedUnitId": "",
            "advisorNotes": "",
        }
        reqs.insert(0, record)
        self._write_json(self.requests_file, reqs)
        return record

    def update_request(self, req_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        reqs = self.list_requests()
        updated = None
        for r in reqs:
            if r.get("id") == req_id:
                for k in ("status", "publishedUnitId", "advisorNotes", "favoriteTheme", "textbookName"):
                    if k in updates and updates[k] is not None:
                        r[k] = updates[k]
                updated = r
                break
        if updated:
            self._write_json(self.requests_file, reqs)
        return updated

    # --- Textbooks / Scene Manifest Packages ---
    def list_textbooks(self, child_id: Optional[str] = None) -> List[Dict[str, Any]]:
        units = self._read_json(self.textbooks_file, DEFAULT_TEXTBOOKS)
        # Non-destructively merge new built-in worlds & upgrade existing ORT worlds with Stage 1–6 storyBeats metadata!
        by_id = {u.get("id"): u for u in units}
        changed = False
        for d in DEFAULT_TEXTBOOKS:
            if d["id"] not in by_id:
                units.append(copy.deepcopy(d))
                changed = True
            elif d.get("ortStage"):
                existing = by_id[d["id"]]
                for meta_k in ("ortStage", "recommendedLevel", "phonicsFocus", "strictPlotGuard", "storyBeats", "title", "subtitle", "grade"):
                    if meta_k in d and existing.get(meta_k) != d[meta_k]:
                        existing[meta_k] = copy.deepcopy(d[meta_k])
                        changed = True
        if changed:
            self._write_json(self.textbooks_file, units)
        if child_id:
            # Show child's own customized worlds first, followed by shared public worlds
            owned = [u for u in units if u.get("ownerChildId") == child_id]
            shared = [u for u in units if not u.get("ownerChildId")]
            return owned + shared
        return units

    def get_textbook(self, unit_id: str) -> Optional[Dict[str, Any]]:
        for unit in self.list_textbooks():
            if unit.get("id") == unit_id:
                return unit
        units = self.list_textbooks()
        return units[0] if units else None

    def save_textbook(self, unit_data: Dict[str, Any]) -> Dict[str, Any]:
        units = self.list_textbooks()
        unit_id = unit_data.get("id") or f"unit-custom-{uuid.uuid4().hex[:6]}"
        theme = unit_data.get("theme", "market")
        theme_colors = {
            "market": ("#64C8FF", "#5FD36B", "bear", "#FF6B6B"),
            "zoo": ("#7DD3FC", "#63D471", "fox", "#2EC4B6"),
            "home": ("#FDBA74", "#86EFAC", "robot", "#6C63FF"),
            "park": ("#7DD3FC", "#4ADE80", "bunny", "#FF9F1C"),
            "dino": ("#38BDF8", "#65A30D", "fox", "#F97316"),
            "space": ("#1E1B4B", "#4338CA", "robot", "#38BDF8"),
            "sky": ("#38BDF8", "#F6D365", "fox", "#F59E0B"),
            "castle": ("#7C3AED", "#3BA35C", "fox", "#EC4899"),
            "ocean": ("#0284C7", "#2DD4BF", "bear", "#0EA5E9"),
            "school": ("#38BDF8", "#4ADE80", "cat", "#2563EB"),
        }
        sky, ground, species, shirt = theme_colors.get(theme, theme_colors["park"])

        words = [w.strip() for w in unit_data.get("targetWords", []) if str(w).strip()]
        sentences = [s.strip() for s in unit_data.get("targetSentences", []) if str(s).strip()]
        npc_name = (unit_data.get("npcName") or "Buddy").strip()
        npc_role = (unit_data.get("npcRole") or "英语小伙伴").strip()

        first_word = words[0] if words else "hello"
        second_word = words[1] if len(words) > 1 else "fun"

        npcs = unit_data.get("npcs")
        if not npcs:
            npcs = [
                {
                    "id": f"npc-{uuid.uuid4().hex[:5]}",
                    "name": npc_name,
                    "cnRole": npc_role,
                    "species": unit_data.get("npcSpecies") or species,
                    "glbUrl": (unit_data.get("npcGlbUrl") or "").strip(),
                    "shirtColor": shirt,
                    "accentColor": "#FFE66D",
                    "position": [-4.2, 0, -4.4],
                    "greeting": {
                        "L1": f"Hi, I am {npc_name}! {first_word.capitalize()} or {second_word}?",
                        "L2": f"Hello friend! I am {npc_name}. Let's talk about {first_word}!",
                        "L3": f"Welcome! I am {npc_name}. Today we are exploring {unit_data.get('title', 'our world')}. What do you notice first?",
                    },
                    "persona": f"You are {npc_name} ({npc_role}) in a children's English learning world for '{unit_data.get('title', 'English Adventure')}'. Practice target words: {', '.join(words)}.",
                },
                {
                    "id": f"npc-{uuid.uuid4().hex[:5]}",
                    "name": "Sunny Bunny",
                    "cnRole": "爱玩问答的兔兔",
                    "species": "bunny",
                    "glbUrl": "",
                    "shirtColor": "#FF9F1C",
                    "accentColor": "#FFFFFF",
                    "position": [4.4, 0, -3.5],
                    "greeting": {
                        "L1": f"Hi! Say {first_word}!",
                        "L2": f"Hello! Can you tell me about {second_word}?",
                        "L3": f"Hey there! I love practicing English with you. Can you make a sentence with '{first_word}'?",
                    },
                    "persona": f"You are Sunny Bunny, a friendly classmate who loves practicing vocabulary ({', '.join(words)}) with kids.",
                },
            ]

        missions = unit_data.get("missions") or [
            f"挥手或走近 {npc_name}，用英语打招呼",
            f"在对话中说出课本目标词汇 ({' / '.join(words[:4])})",
            "尝试说出 1 句完整的课本重点句型",
        ]

        record = {
            "id": unit_id,
            "title": (unit_data.get("title") or "Custom English World").strip(),
            "subtitle": (unit_data.get("subtitle") or "1v1 月度定制课本世界").strip(),
            "grade": (unit_data.get("grade") or "月度定制").strip(),
            "month": (unit_data.get("month") or time.strftime("%Y-%m")).strip(),
            "ownerChildId": (unit_data.get("ownerChildId") or "").strip(),
            "theme": theme,
            "skyColor": unit_data.get("skyColor") or sky,
            "groundColor": unit_data.get("groundColor") or ground,
            "heroGlbUrl": (unit_data.get("heroGlbUrl") or "").strip(),
            "propGlbs": unit_data.get("propGlbs") or [],
            "targetWords": words or ["hello", "happy", "friend"],
            "targetSentences": sentences or ["Hello! Nice to meet you!"],
            "missions": missions,
            "npcs": npcs,
        }

        updated = False
        for i, existing in enumerate(units):
            if existing.get("id") == unit_id:
                units[i] = record
                updated = True
                break
        if not updated:
            units.insert(0, record)

        self._write_json(self.textbooks_file, units)
        return record

    def delete_textbook(self, unit_id: str) -> bool:
        units = self.list_textbooks()
        if len(units) <= 1:
            return False
        new_units = [u for u in units if u.get("id") != unit_id]
        if len(new_units) == len(units):
            return False
        self._write_json(self.textbooks_file, new_units)
        cfg = self.get_config()
        if cfg.get("activeUnitId") == unit_id:
            cfg["activeUnitId"] = new_units[0]["id"]
            self._write_json(self.config_file, cfg)
        return True

    # --- Sessions / Parent Reports ---
    def list_sessions(self, child_id: Optional[str] = None) -> List[Dict[str, Any]]:
        sessions = self._read_json(self.sessions_file, SAMPLE_SESSIONS)
        if child_id:
            sessions = [s for s in sessions if not s.get("childId") or s.get("childId") == child_id]
        return sessions

    def add_session(self, session: Dict[str, Any]) -> Dict[str, Any]:
        sessions = self.list_sessions()
        session.setdefault("id", f"sess-{int(time.time())}-{uuid.uuid4().hex[:4]}")
        session.setdefault("advisorFeedback", "")
        sessions.insert(0, session)
        sessions = sessions[:80]
        self._write_json(self.sessions_file, sessions)

        # Update child's Zelda Hero Rank, Streak Days, Total Stars & Mastered Vocab Bank!
        cid = session.get("childId")
        if cid:
            children = self.list_children()
            today = time.strftime("%Y-%m-%d")
            for c in children:
                if c.get("id") == cid:
                    last_day = c.get("lastStudyDate") or ""
                    if last_day != today:
                        c["streakDays"] = int(c.get("streakDays") or 0) + 1
                        c["lastStudyDate"] = today
                    c["totalStars"] = int(c.get("totalStars") or 0) + int(session.get("collectedStars") or 0)
                    vocab = set(c.get("masteredVocab") or [])
                    vocab.update((session.get("stats") or {}).get("targetWordsUsed") or [])
                    c["masteredVocab"] = sorted(vocab)
                    v_cnt = len(vocab)
                    c["heroRank"] = (
                        "👑 海拉鲁英语大师"
                        if v_cnt >= 24
                        else "🪽 天空骑士"
                        if v_cnt >= 14
                        else "🌿 草原游侠"
                        if v_cnt >= 6
                        else "🌱 新手林克"
                    )
                    break
            self._write_json(self.children_file, children)
        return session

    def get_child_review_words(self, child_id: str, unit_id: str) -> List[str]:
        """Spaced-Repetition selector: find target words missed in the child's recent sessions."""
        if not child_id:
            return []
        recent = [s for s in self.list_sessions(child_id) if not unit_id or s.get("unitId") == unit_id][:3]
        missed: List[str] = []
        for s in recent:
            for w in (s.get("stats") or {}).get("targetWordsMissed") or []:
                if w not in missed:
                    missed.append(w)
        return missed[:4]

    def update_session_feedback(self, session_id: str, advisor_feedback: str) -> Optional[Dict[str, Any]]:
        sessions = self.list_sessions()
        target = None
        for s in sessions:
            if s.get("id") == session_id:
                s["advisorFeedback"] = advisor_feedback.strip()
                target = s
                break
        if target:
            self._write_json(self.sessions_file, sessions)
        return target

    def delete_session(self, session_id: str) -> bool:
        sessions = self.list_sessions()
        new_sessions = [s for s in sessions if s.get("id") != session_id]
        if len(new_sessions) == len(sessions):
            return False
        self._write_json(self.sessions_file, new_sessions)
        return True
