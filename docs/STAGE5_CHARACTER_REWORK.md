# Stage 5 · 角色与头像美术重制 v3

日期：2026-12-26 深夜（当前生效）
性质：**原创程序绘制像素美术**（Pillow），不使用 AI 生图；不复制任何外部游戏素材。

## 为什么重做

用户反馈（原话）：

> 「主要是人物 你的眼睛要不是全黑 要不是全白」
> 「我Steam库里面有《星露谷》 实在不行你参考一下吧」

上一轮 v1 角色是 16×24 的小人，眼睛只有 1×2px：一开始是「上黑下白」→ 看起来全是白眼；改成两行全深色 → 又变成全黑。根因是**眼睛像素太少，装不下眼白、虹膜、瞳孔和高光**。本轮把角色升级到 16×32、头像升级到 48×48 原生像素，按 Stardew Valley 一类经典像素 RPG 的表现原则重画。

## 参考方式（不复制）

查看了用户本机 `E:/steam/steamapps/common/Stardew Valley` 中已安装 MOD（如 `[CP] Seasonal Cute Characters`、`[美化] 动漫肖像美化`）的角色/头像图片，只用于观察：

1. 地图小人的眼睛不是单色：深色上睫毛 + 眼白 + 有色虹膜组合，眼睛虽小但层次清楚；
2. 对话头像的大眼要有：白巩膜、彩色虹膜、深瞳孔、白色高光、深色上睫毛和眉毛；
3. 角色靠发型、发色、配饰与服装主色区分，而不是只换颜色。

**没有复制、提取、打包或分发 Stardew Valley 或其 MOD 的任何图像/素材**；所有新图仍由本项目自己的 Pillow 代码逐像素绘制。

## 新角色设计

| 角色 | 识别点 | 虹膜色 | 眼镜 / 配饰 |
|---|---|---|---|
| 玩家 | 深色短发、墨绿背心、白衬衫、金色领带、藏青长裤 | 绿 | — |
| 同学A | 紫色长发、粉红蝴蝶结、淡紫开衫、白衬衫、粉色领结、深紫裙 | 紫 | 侧边蝴蝶结 |
| 同学B | 暖棕短发、呆毛、琥珀色开衫、白衬衫、锈棕领带、深棕长裤 | 琥珀 | 细框暖棕眼镜（1px，不遮住眼睛） |
| 同学C | 青绿色波波头、金色发箍、青绿开衫、白衬衫、深藏青长裤 | 青绿 | 金色发箍 |

### 地图 sprite（16×32，64×128 sheet）

- 4 方向 × 4 帧：下 / 左 / 右 / 上；0 待机、1 前/左步、2 待机眨眼、3 后/右步；行走有手臂摆动与脚步起伏。
- 每只眼 2×3px：
  - 第 1 行：深色上睫毛（2px）；
  - 第 2 行：外侧眼白 + 内侧亮色虹膜；
  - 第 3 行：外侧眼白 + 内侧暗色虹膜。
- 眨眼帧（frame 2）才收成一条深色睫毛线；背面没有眼睛。
- 侧面只画一只 2×3px 眼（同结构）。

### 对话头像（48×48 原生像素）

- 白巩膜（暖白）+ 彩色虹膜（亮/暗两层）+ 深色瞳孔 + 左上白色高光 + 右下小反光；
- 深色上睫毛线 + 下眼睑浅阴影 + 眉毛；腮红、鼻影、小嘴；
- B 的眼镜改为暖棕色细框，只压 1px 边线，保留眼睛完整可见；
- 服饰与发型与地图 sprite 共用同一色板。

## 引擎适配

- `CampusScene.preload`：`char-*` 帧 16×32；`sit-*` 帧 16×22（`make_sit_sprites.py` 从 v3 站立帧顶部裁 22px → 64×88 sheet）。
- 阴影：站立 16×4、坐姿 13×3；提示位置：站立 `y-36`、坐姿 `y-26`；点击命中框：站立顶 `y-30`、坐姿顶 `y-22`，宽 ±10。
- `classroomLayout.ts`：**v3.1（2026-12-26 更晚）按用户确认「讲台在上方」改为人物在椅子下面**：`seat.y = desk.y + 31`（比 v3 的 +34 上移 3px，露头/肩）；`seat.depth = desk.y + 37`，介于课桌 `desk.y + 22` 与椅子 `desk.y + 38` 之间，所以椅子贴图盖在人物下半身上方；坐着的同学默认 `up`（面向讲台/黑板），玩家进入 34px 内才转向玩家，离开后转回 up。
- 碰撞、E 交互距离、四方向动画帧序、座位映射 A→seat-2 / B→seat-4 / C→seat-3 均未变。

## 生成器与文件

| 产物 | 路径 | 生成器 |
|---|---|---|
| 站立 sheet 64×128 | `public/assets/art/chars/{player,npc-a,npc-b,npc-c}.png` | `scripts/art/generate_characters_v3.py` |
| 对话头像 48×48 | `public/assets/art/portraits/{player,npc-a,npc-b,npc-c}.png` | 同上 |
| 坐姿 sheet 64×88（16×22/帧） | `public/assets/art/chars/sit-*.png` | `scripts/art/make_sit_sprites.py`（v3 站立顶部 22px） |
| 教室背景 + 6 道具 | `public/assets/art/classroom/room-classroom.png`、`props/*.png` | `scripts/art/generate_classroom_art_v2.py`（本轮未改） |

旧 `scripts/art/generate_classroom_art.py` 已退役：运行只打印提示、不写任何文件，避免覆盖 v3 美术。

> 备注：本文最初写作「人物在椅子之上（depth 39）」；同日更晚按用户「讲台在上方 → 人物在椅子下面、椅子贴图在人物上面」的要求已改为上面的 v3.1 规则，截图以最新 `docs/assets/classroom-sample.png` 为准。旧 v1 全套美术（含角色/头像/UI）备份在 `docs/experiments/procedural-v1/`。

## 验证

- `npm run typecheck`、`npm test`：69 项通过。
- Chrome E2E（生产构建）：点击坐姿同学A → 对话；键盘走到 A 旁按 E → 对话；下午点击 B、放学后点击 C → 对话全部通过；移动使用新 16×32 行走帧无报错；45 个请求全本地、外部 0、控制台错误 0。
- 截图：
  - `docs/assets/classroom-sample.png`（新角色在教室）
  - `docs/assets/character-dialogue-v3.png`（对话中 48×48 新头像）
  - `docs/assets/character-portraits-v3.png`（4 人头像放大）
  - `docs/assets/characters-v3-sheet.png`（16×32 行走帧展示）
  - `docs/assets/classroom-seating-detail.png`（坐姿与椅子对齐放大）

## 后续

角色造型仍是占位人设（示例内容待设计确认）；后续可按此 16×32 / 48×48 规范继续做表情差分、更多服装与正式角色设定。

---

## 追加：2026-12-27 角色美术 v8

- v3 角色/头像已被 v8 覆盖：16×32 行走帧框架不变，头像升级为 96×96；具体改动、参考图审查与验证见 `docs/CHARACTER_ART_V8_REWORK.md`。
- 身份修正：仅玩家与 B 戴眼镜（玩家细灰蓝框、B 深色粗圆框）；A、C 不戴眼镜；C 改为青绿平顶帽+百褶裙+青白袜；A 的粉色大蝴蝶结固定在角色左侧。旧 v3 像素备份保留在本地 `.tmp/char-review/backup-v3/`（不进入构建）。
