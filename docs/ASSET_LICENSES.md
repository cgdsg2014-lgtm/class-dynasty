# 素材来源与许可记录（ASSET_LICENSES）

最后更新：2026-12-27 ｜ 当前使用：**教室 + 六场景原创程序像素背景（非 AI） + 角色/头像 v10（由用户确认的 GPT 行走精灵表处理与局部手部清理；AI 生成来源，已获用户同意）**

> 说明：`docs/06_美术与UI.md` 要求所有素材有明确来源与可分发授权，并禁止复制第三方作品素材。当前场景/家具仍为**原创程序绘制像素图**；角色/头像 v10 为**用户提供并确认使用的 GPT 行走精灵表**（经本机处理为游戏 sprites/头像，见 `docs/CHARACTER_ART_V10_WALK.md`）；另有 **一份 OFL 开源像素字体**与 **npm 依赖**。没有抓取/复制任何第三方图片、地图、角色或音乐。
>
> 2026-12-26 曾试验过 AI 生图教室（Perchance）与分体家具素材，后按用户决定全部回退；相关原图、生成图与报告归档在 `docs/experiments/ai-classroom/`，**不参与构建、不随游戏分发**。

## 1. 原创像素美术（教室美术重制 v2 + 少量沿用 v1 的原创角色素材）

| 资源 | 路径 | 来源 | 许可/状态 |
|---|---|---|---|
| 教室背景（512×288） | `public/assets/art/classroom/room-classroom.png` | 本项目原创，由 `scripts/art/generate_classroom_art_v2.py` 程序化绘制（「午后 · 墨绿书院」，2026-12-26 重制） | 项目原创；**重制 v2，可继续打磨** |
| 六场景背景（各 512×288） | `public/assets/art/scenes/{corridor,playground,office,home,library,rooftop}.png` | 本项目原创，由 `scripts/art/generate_scenes_v4.py` + `scene_kit.py` 逐像素程序化绘制（2026-12-27 六场景扩展；各场景独立构图/独立函数） | 项目原创；六场景 v4（无 AI、无外部素材） |
| 课桌、椅子、讲台、矮柜、书架、盆栽 | `public/assets/art/props/{desk,chair,podium,cabinet,bookshelf,plant}.png` | 同上（重制 v2，尺寸与锚点沿用 v1） | 项目原创；重制 v2 |
| 角色 sheet（4 方向 × 4 帧，96×128/帧，384×512） | `public/assets/art/chars/{player,npc-a,npc-b,npc-c}.png` | 由 ChatGPT 新账号生成的行走精灵表（`docs/review/characters-v10-walk/`）经去白底、4×4 切分、统一缩放和**侧视多余手部处理**（当前生效：上半身待机 + 下半身行走合成版 `docs/review/characters-v10-walk/active-composite/`；局部去手候选版 `fixed/` 另存）；流程见 `docs/CHARACTER_ART_V10_WALK.md` | **AI 生成来源（ChatGPT/GPT，用户确认使用）**；本项目后期处理与手部修正 |
| 坐姿 sheet（4 方向 × 4 帧，96×88/帧，384×352） | `public/assets/art/chars/sit-{player,npc-a,npc-b,npc-c}.png` | 从 v10 站立 sheet 顶部 88px 裁切（`scripts/art/make_sit_sprites.py`） | 来源于 GPT 行走表；本项目处理 |
| 对话头像（96×96） | `public/assets/art/portraits/{player,npc-a,npc-b,npc-c}.png` | 由 v10 行走表正面待机帧裁头部/上半身并缩放到 96×96（透明底）；过程见 `docs/CHARACTER_ART_V10_WALK.md` | **AI 生成来源（ChatGPT/GPT，用户确认使用）**；本项目裁剪/缩放 |
| 交互按键提示 E | `public/assets/art/ui/prompt-e.png` | 同上 | 项目原创 |
| 预览拼图 | `public/assets/art/_preview.png` | 同上（生成脚本自动产出，不用于游戏） | 项目原创 |
| 应用图标 | `build/icon.png`、`build/icon.ico` | 本项目原创（Pillow 绘制：墨绿底 + 金冠 + “王”） | 项目原创；占位图标，可替换 |

**分发说明**：场景/家具图像由本项目代码生成，无第三方版权素材；角色/头像 v10 来源为用户确认的 GPT 生成角色行走表（ChatGPT 输出），由本项目做透明化、切分、尺寸处理与侧视单臂修正；使用前请确认所用 ChatGPT 账号/订阅条款允许该等用途。项目正式对外分发前，建议由项目负责人确认最终署名/许可文本（例如在游戏内 About 标注 “Art: Project original / 班级王朝项目原创”），并把本表随关于页或发行说明一并提供。

**脚本**：教室背景/道具 → `scripts/art/generate_classroom_art_v2.py`；六场景背景 → `scripts/art/generate_scenes_v4.py` + `scene_kit.py`；角色/头像 v10 → 由 `docs/review/characters-v10-walk/` 的行走表经本机处理（流程与侧视单臂修正见 `docs/CHARACTER_ART_V10_WALK.md`）；坐姿 → `scripts/art/make_sit_sprites.py`。v9 四视图与处理产物留在 `docs/review/characters-v9-gpt/`、`docs/review/character-extract/` 作历史。旧 `scripts/art/generate_characters_v8.py`、`generate_portraits_v8.py`、`generate_characters_v3.py` 等为历史/手绘版本，不用于当前构建。场景/家具为 Pillow 程序绘制，无外部下载、无 AI 生图；角色/头像为 AI 生成来源并经本机处理。

> **参考/来源说明（角色 v3/v8/v9）**：v3/v8 为手绘历史版本；**v10（当前）角色/头像由用户提供的 GPT 行走精灵表处理而来（侧视做了单臂合成修正），已获用户明确同意**（对话中用户确认使用 GPT 图并授权继续处理/接入），原图与处理流程见 `docs/review/characters-v10-walk/`、`docs/CHARACTER_ART_V10_WALK.md`；v9 使用过的四视图保留于 `docs/review/characters-v9-gpt/`。前两张 GPT 参考图（v8 审查阶段）当时仅作参考。未抓取任何第三方图片；旧 v3 曾参考用户本机 Stardew Valley/MOD 截图的像素表现原则但未复制资源（历史记录）。

## 2. 字体

| 名称 | 文件 | 版本/来源 | 许可 |
|---|---|---|---|
| Fusion Pixel Font — 12px Proportional (zh_hans) | `src/assets/fonts/FusionPixel12-zh_hans.woff2`（原文件 `fusion-pixel-12px-proportional-zh_hans.otf.woff2`） | [TakWolf/fusion-pixel-font](https://github.com/TakWolf/fusion-pixel-font) 发布版 **2026.11.10**（[release](https://github.com/TakWolf/fusion-pixel-font/releases/tag/2026.11.10)） | **SIL Open Font License 1.1**（OFL）；许可文本随文件提供：`src/assets/fonts/OFL-Fusion-Pixel.txt` |
| Fusion Pixel 的上游字体许可 | — | release 包内 `LICENSES/`（含 ark-pixel、cubic-11、galmuri 的许可） | 已原样复制到 `src/assets/fonts/LICENSES/` |

- 使用方式：@font-face 本地加载（Vite 打包为本地 woff2 资源），未修改字体文件；未使用在线字体服务。
- OFL 允许随软件分发与嵌入，但不得单独出售字体；项目内已保留版权与许可文本。
- 字号建议：像素字体 12px / 24px（整数倍）用于标题、HUD、按钮；长正文使用系统无衬线字体，详见 `docs/07_视觉样式规范.md` §6.2。

## 3. 运行时依赖（npm，不随美术清单重复列出）

| 包 | 版本 | 许可 | 用途 |
|---|---|---|---|
| `phaser` | 4.3.0 | MIT | 2D 游戏引擎 |
| `electron` / `electron-builder` | 45.8.2 / 26.18.0 | MIT | Windows 桌面封装（开发依赖） |
| `vite` / `typescript` / `vitest` | 6.4.6 / 6.0.3 / 5.1.2 | MIT / Apache-2.0 / MIT | 构建、类型、测试（开发依赖） |

完整传递依赖许可见 `node_modules` 各包 LICENSE；`release/win-unpacked/LICENSES.chromium.html`、`LICENSE.electron.txt` 由 Electron 打包自动附带。

## 4. 明确未使用的素材

- 未使用宝可梦、Galgame、RPG Maker、Font Awesome、Google Fonts 或任何商业素材包中的图片/地图/角色/字体/音乐。
- 未使用任何在线图片生成服务的结果（AI 生图试验已归档、不采用，见开头说明）。
- 运行时没有远程图片、CDN、网络字体或分析脚本；资源全部在 `public/assets/` 与 `src/assets/fonts/` 内。

## 5. 待办

- [ ] 正式美术定稿后替换 `样板 v1` 资源，并更新本表（作者/许可/署名）。
- [ ] 若加入音乐/音效，需新增条目并记录来源与许可（OFL/CC0/原创等）。
- [ ] 玩家性别/自定义名字与对应角色素材确定后，补 `player-male` / `player-female` 来源说明。
