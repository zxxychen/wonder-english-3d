# WonderEnglish 3D — 海拉鲁 × 马里奥 3D 沉浸式体感 AI 英语世界

一款对标 **《塞尔达传说：旷野之息 / 王国之泪》×《超级马里奥 3D 世界》** 品质的客厅儿童沉浸式英语学习产品，集成 **电视 3D 开放世界 + 手机/本机 33 点 AI 骨骼体感 + 分级受控 AI NPC + 微软 Edge Neural 童声 + 1v1 月度定制工作台 & 家长成长看板**。

---

## 核心特色（v2.0 · 50 轮精细迭代版）

### 1. 五大塞尔达风格 3D 课本开放世界（100% 本地化 `.glb` 模型）
| 世界名称 | 主题特色 | 核心玩法与词库 |
|---|---|---|
| **Unit 1: Sunshine Fruit Village** | 海拉鲁阳光果蔬集市 | 水果与礼貌点餐、烹饪锅料理、北崖调皮小骷髅感化 |
| **Unit 2: Happy Safari Zoo** | 黏土风野生动物园 | 动物特征与动作、骑小马伊波娜巡游、呀哈哈精灵 |
| **Unit 3: Cozy Mushroom Home** | 蘑菇童话小屋 | 居家房间与日常对话、寻宝开箱、听音找图 TPR |
| **Unit 4: Hyrule Sky Island** | 左纳乌天空神殿岛 | 4 道上升气流、空中单词光环滑翔、古代神庙三阶试炼 |
| **Unit 5: Hyrule Dino Volcano** | 恐龙火山探险谷 | 发光熔岩火山环、史前蕨类、天气魔法对话（`rain/snow/sakura`） |

### 2. 塞尔达全套探索与英语习得闭环
- **先听后说 2-NPC 示范剧场**：开口前先观看两个小伙伴（如 Chef Coco + Momo Bunny）情景示范，支持 **卡拉 OK 逐词金色高亮** 与逐词绿/橙跟读打分。
- **滑翔伞 + 体力圆环 + 上升气流 + 天空单词环**：空格二段跳或张开双臂（T-Pose）展开滑翔伞，穿越上升气流收集天空单词环。
- **古代神庙试炼 + 海拉鲁烹饪锅 + 3 个黄金宝箱 + 3 个隐藏呀哈哈 + 骑乘小马伊波娜**。
- **精灵指引（Navi Hint, `H` 键）+ 字母拼词小游戏 + 130+ 图文自然拼读图鉴 + 多色卢比系统**。
- **3D 动态天气与对话魔法**：说出 `"Make it rain!"` / `"Make it snow!"` / `"Sakura!"` 即可在 3D 世界里召唤对应天气特效！

### 3. 33 点 AI 骨骼摄像头体感（手机扫码 / 电脑本机摄像头）
视频流 **100% 在本地端侧处理，绝不上传服务器**，自动支持 MediaPipe 33 点骨骼 + 极速光流兜底：

| 孩子真人动作 | 3D 主角映射动作 | 教学交互效果 |
|---|---|---|
| 🏃 原地高抬腿小跑 | 冲刺前进 | 探索海拉鲁村落与草原 |
| ↔️ 身体左右倾 | 平滑转向 | 控制行进方向与骑马转弯 |
| 🦘 双脚纵跳 | 跳跃 / 顶问号砖块 | 顶出课本单词并触发体感双倍蓄力 |
| 🪂 双臂平举 T-Pose | 展开海拉鲁滑翔伞 | 乘上升气流穿越天空单词环 |
| 🎁 原地深蹲 | 开宝箱 / 互动 | 打开黄金宝箱或触发烹饪锅 |
| 👋 单手挥手 / 🙌 双手举高 | 打招呼 / 欢呼庆祝 | 自动向附近 NPC 用英语问好 |

### 4. 真人级神经网络语音 & 分级受控 AI
- **微软 Edge Neural 童声引擎**（`en-US-AnaNeural` 童声 / `en-US-JennyNeural` / `en-US-GuyNeural` + 磁盘 MP3 缓存），离线无网时无缝降级浏览器语音。
- **L1 (3–6岁) / L2 (6–9岁) / L3 (9–12岁) 严格句长审计** + **儿童发音声学模糊容错**（如 `"ap pull"` 自动识别为 `apple`）+ **艾宾浩斯复习词回流** + **儿童安全内容护栏**。
- 支持接入 **OpenAI / DeepSeek / 通义千问 / Gemini / 本地 Ollama**，未配置 API Key 时自动运行内置高质量情景引擎。

### 5. 商业化多家庭 1v1 定制闭环（家长中心 `/parent` + 顾问工作台 `/studio`）
- **家长端 `/parent`**：纯离线 SVG 英语成长曲线、跨单元课本词汇掌握矩阵、**一键复制微信成长战报**、护眼时长/调皮怪开关/纯英模式/语速控制、Neural 语音实时试听、月度教材 1v1 定制提交。
- **顾问端 `/studio`**：需求状态筛选（全部/待定制/已发布）、AI 一键生成 3D 场景草稿、词表一键整理去重、OTA 热推送至孩子电视大屏、学员连胜/英雄段位 CRM 看板、1v1 报告点评。

---

## 快速启动

### Windows 一键启动（推荐）
直接双击项目根目录的 **`启动WonderEnglish.bat`**，自动启动服务器并打开客厅电视端！

### 命令行启动
环境要求：**Python 3.10+**（可选安装 `requirements.txt` 以启用局域网 HTTPS 证书与 Edge Neural 真人童声）：

```bash
pip install -r requirements.txt

# Windows
py run.py

# macOS / Linux
python3 run.py
```

访问入口：
- **首页导航 & 手机扫码配对**：`http://localhost:8080/`
- **电视大屏 3D 开放世界**：`http://localhost:8080/tv`
- **手机体感采集端（局域网 HTTPS）**：`https://<你的局域网IP>:8443/mobile`
- **家长成长复盘中心**：`http://localhost:8080/parent`
- **1v1 顾问定制工作台 (Studio & CRM)**：`http://localhost:8080/studio`

## 自动化测试

```bash
py tests/simulate_dialogue.py
py tests/verify_phase2_world_and_shadowing.py
py tests/verify_commercial_flow.py
py tests/verify_v2_zelda_and_tts.py
```
