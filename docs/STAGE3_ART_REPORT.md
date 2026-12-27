# Stage 3 交付报告 — 视觉升级：教室样板（像素 RPG）

> **后续说明（2026-12-26 晚）**：本轮之后曾试验 AI 生图教室（Perchance）与分体桌椅/入座，用户最终决定「不要用生图的那一版，用不生图的那一版」。项目已全部回退到本报告描述的 v1 原创像素教室；试验素材与报告归档在 `docs/experiments/ai-classroom/`，不参与构建。随后在 v1 上补回同学入座（非 AI 坐姿 sheet；座位落点 desk.y+33、角色 depth=desk.y+39 高于椅子 depth=desk.y+38，画在椅子之上并露出椅腿），当前测试 69 项（教室布局/碰撞/座位 6 项）。


| 项目 | 内容 |
|---|---|
| 阶段 | Stage 3：按 `docs/06_美术与UI.md` 重做教室样板场景与游戏化 UI |
| 完成时间 | 2026-12-26（Asia/Hong_Kong） |
| 依据 | `docs/06_美术与UI.md`（说明：用户提到的 `docs/06_美术与UI.md` 原本不存在，实际文件在项目根目录 `06_美术与UI.md`；已原样复制一份到 `docs/06_美术与UI.md`，并以它为依据） |
| 范围 | 仅视觉、场景表现与 UI 层；**未改动** `src/core/**`、`src/content/**` 的规则/内容/数值，未改存档 schema（仍为 v2） |
| 结论 | 教室样板已可玩、可交互、碰撞/遮挡正常；Web 与 Electron 实际窗口均通过；68 项测试通过；其余地点明确标记「待按规范重做」 |
| 状态 | 教室样板完成；后续场景按 `docs/07_视觉样式规范.md` 继续，无需重新询问视觉方向 |

![教室样板](assets/classroom-sample.png)

> 真实运行截图（Chrome headless 1424×905，`npm run preview` 生产构建）：第 1 天周一上午，教室场景。截图中的「示例」文字是内容状态，美术资源均为**样板 v1（原始程序绘制，可整体替换）**，不是最终定稿。

![对话界面](assets/classroom-dialogue.png)
![事件界面](assets/classroom-event.png)

---

## 1. 实现了什么

### 1.1 原创像素美术（教室样板 v1）

- **角色**：玩家 + 同学A/B/C 共 4 套 16×24 像素角色，每套 4 方向 × 4 帧（待机/眨眼、左步、右步），sheet 64×96；不再是彩色圆点/色块。
- **四方向移动动画**：WASD/方向键或点击地面移动；角色按移动方向切换行走动画；靠近 NPC 时 NPC 转向玩家。
- **对话头像**：4 套 48×48 像素头像（2× 显示在对话框），与地图角色同色板、同发型；对话改为 Galgame 式底部对话框（说话者/身份/正文/选项/头像）。
- **教室背景（512×288）**：木地板、墙体与踢脚线、黑板（粉笔字 + 粉笔槽）、两扇带窗帘/窗台盆栽的窗、挂钟、值日表、公告栏、矮柜、讲台、8 套课桌椅、书架、盆栽、门口地垫、窗光光斑。
- **道具**：课桌（带书本/铅笔）、椅子、讲台（粉笔盒/书本/茶杯）、矮柜、书架、盆栽，全部独立 PNG，可替换。
- **场景布局与碰撞**：`src/game/classroomLayout.ts` 定义 16px 网格、边界、课桌椅/讲台/柜子/书架/盆栽/公告栏的实体矩形；角色带 3px/2px 碰撞容差；家具与角色按脚底 y 排序实现前后遮挡（站在课桌后会被桌子遮住）。新增 5 项纯逻辑单测覆盖碰撞与站位。
- **可互动物件**：点击/靠近按 E 可查看黑板、公告栏、讲台（只显示观察文本，不改变规则）；门可点击/靠近按 E 前往走廊；NPC 可点击或靠近按 E 交谈。
- **其他地点**：走廊/操场/图书馆/天台保留统一色板的占位画面与可点击出口路牌，场景内和 HUD 徽标都明确标注「场景美术待重做」；按文档要求本轮不粗糙重做所有地点。

### 1.2 UI / HUD 重做

- 从「右侧管理后台卡片列表」改为 **游戏 HUD**：
  - 顶部 HUD：标题、像素美术徽标、天数/星期/时段/地点/AP/精力/学业/影响力紧凑标签、`人物/行动/记录/菜单` 入口；
  - 地图占满主体，HUD 不遮挡地图；
  - 底部 HUD：操作提示 + 「下一时段」按钮；
  - 信息收进右侧**抽屉**（人物/行动/记录/菜单），默认收起；关系数值不再常驻悬浮在角色头顶；
  - 事件与对话使用**地图底部浮层**（米纸/木框/墨绿按钮），事件用 EVENT 缎带，对话带头像；
  - 顶部/底部 HUD、抽屉、对话框、事件框统一像素边框、硬阴影与配色；不使用玻璃拟态/大圆角/后台卡片堆叠。
- **像素字体**：引入 Fusion Pixel 12px Proportional zh_hans（OFL，本地 woff2）；HUD/标题/按钮用像素字体 12/24px，长正文用系统中文无衬线 12–14px 保证可读性。
- 响应式：≤1040px 与 ≤640px 断点（HUD 换行、抽屉加宽/全宽、头像缩小、对话框贴底）；触屏按钮加大最小高度。
- 交互事件新增 `campus:object`（黑板/公告栏/讲台），Dialog 面板只在打开时显示；关闭抽屉/对话仍可用 ESC；鼠标/键盘/触屏点击场景均可。

### 1.3 资源来源与许可

- 所有像素图均为**本项目原创**，由 `scripts/art/generate_classroom_art.py`（Pillow）逐像素程序化绘制；未使用任何第三方图片/地图/角色素材。
- 字体：**Fusion Pixel Font** 2026.11.10，SIL Open Font License 1.1，许可文本与上游许可已随包放在 `src/assets/fonts/`。
- 完整记录见 `docs/ASSET_LICENSES.md`；风格规范见 `docs/07_视觉样式规范.md`。

---

## 2. 改动文件清单

**新增**
- `scripts/art/generate_classroom_art.py`
- `public/assets/art/classroom/room-classroom.png`
- `public/assets/art/props/{desk,chair,podium,cabinet,bookshelf,plant}.png`
- `public/assets/art/chars/{player,npc-a,npc-b,npc-c}.png`
- `public/assets/art/portraits/{player,npc-a,npc-b,npc-c}.png`
- `public/assets/art/ui/prompt-e.png`、`_preview.png`
- `src/assets/fonts/FusionPixel12-zh_hans.woff2`、`OFL-Fusion-Pixel.txt`、`LICENSES/**`
- `src/game/classroomLayout.ts`（布局 + 碰撞纯逻辑）
- `tests/classroom-layout.test.ts`（5 项）
- `docs/06_美术与UI.md`（根目录文件的原样副本）
- `docs/07_视觉样式规范.md`、`docs/ASSET_LICENSES.md`、`docs/STAGE3_ART_REPORT.md`
- `docs/assets/{classroom-sample,classroom-dialogue,classroom-event,classroom-window}.png`

**修改**
- `src/game/CampusScene.ts`（重写为教室样板 + 其他主题占位场景；加载本地 PNG/精灵表；动画、碰撞、遮挡、交互）
- `src/game/create-game.ts`（512×288、`pixelArt`、`roundPixels`）
- `src/game/view-types.ts`（新增 `campus:object`）
- `index.html`（HUD/抽屉/对话框/事件框/地图框结构）
- `src/style.css`（重写为像素 HUD/抽屉/对话框样式；Fusion Pixel @font-face）
- `src/ui/app.ts`（抽屉标签、事件/对话浮层开关、头像、物件观察提示、美术徽标、ESC）
- `electron/main.cjs`（窗口高度 900 → 940，避免底部裁切）
- `README.md`、`docs/DEVELOPMENT_LOG.md`（同步更新）

**未改动**：`src/core/**`（规则、存档、迁移）、`src/content/**`（示例内容/数值）、`src/platform/**`、`src/main.ts`、`src/ui/dom.ts`、`tests/{engine,content,save}*.test.ts`、存档 schema（仍为 v2）。

---

## 3. 测试与验证（实际执行）

### 3.1 `npm run verify`

| 检查 | 结果 |
|---|---|
| `tsc --noEmit` | ✅ 0 错误 |
| `vitest run` | ✅ **68 passed**：`tests/classroom-layout.test.ts` 5、`tests/content.test.ts` 9、`tests/engine.test.ts` 36、`tests/save.test.ts` 18（旧 63 项全部保持通过，含 v0→v1→v2 迁移） |
| `check:boundary` | ✅ 9 个 core 文件均为纯 TS |
| `vite build` | ✅ `index.html` 7.73 kB、`FusionPixel12` woff2 694.82 kB、CSS 11.31 kB、自有 JS 62.68 kB、Phaser vendor 1,950.81 kB |
| `check:offline` | ✅ 无 `http(s)` 引用；生产 CSP 已注入 |

**新单测覆盖**：出生点/主通道可通行；8 套课桌椅（桌面、椅子、左右容差）不可穿过；讲台/矮柜/书架/盆栽/公告栏不可穿过；墙体与地图外不可通行；所有 NPC 站位与备用站位均可通行。

### 3.2 Chrome headless 端到端（真实浏览器 + IndexedDB + 真实资源加载）

窗口 1440×1000；生产构建 `npm run preview`。全部通过：

| 步骤 | 断言 | 结果 |
|---|---|---|
| 初始 | 第 1 天/周一/上午/教室；HUD 数值正确；canvas 存在；`document.fonts.check('24px FusionPixel12')=true`；美术徽标「教室样板 · 美术 v1」；抽屉默认关闭 | ✅ |
| 人物抽屉 | 打开抽屉，在场同学 = 同学A、同学B | ✅ |
| 对话/头像 | 与同学A对话：对话框打开；头像 `assets/art/portraits/npc-a.png` 加载（48×48）；请求支持禁用 | ✅ |
| 闲聊 | 精力 69、AP 1/2、对话关闭、对话框隐藏 | ✅ |
| 画布物件 | 点击黑板（游戏坐标 256,20）→ toast「黑板：好好学习 天天向上…」 | ✅ |
| 画布 NPC | 点击同学B（334,145）→ 对话框显示同学B（点击走 Phaser → DOM） | ✅ |
| 门/其他地点 | 点击门 → 走廊；美术徽标变「场景美术待重做」；面板出口回教室，徽标恢复 | ✅ |
| 键盘移动 | 按住 ArrowRight 800ms 后截图与移动前不同（画面/位置变化） | ✅ |
| 自动存档/刷新 | 走完第 1 天 → 第 2 天；刷新后自动读档（周二/教室/美术徽标恢复） | ✅ |
| 事件浮层 | 推进到周四上午 → 事件框打开「示例事件：随堂小测」；选择后关闭，日志写入 | ✅ |
| 网络 | 70 个请求（含刷新重载）；全部本地 `127.0.0.1:4173`；外部 0；无远程字体/图片 | ✅ |
| 控制台 | 0 错误 | ✅ |

> 截图：
> - `docs/assets/classroom-sample.png`（初始教室）
> - `docs/assets/classroom-dialogue.png`（同学A对话框/头像）
> - `docs/assets/classroom-event.png`（随堂小测事件浮层）

### 3.3 Electron 实际窗口（`npm run electron:start`，CDP 连接）

- 加载 `app://bundle/index.html`；canvas 512×288；像素字体已加载；美术徽标正确；截图 `docs/assets/classroom-window.png`。
- 画布点击黑板 → toast；点击同学B → 对话框/头像（48×48）加载。
- 35 个请求全部 `app://bundle/`，外部 0；控制台 0 错误。**通过**。
- 说明：Electron 打包版 / portable 已在本轮视觉升级后重新构建（见 §5）。

---

## 4. 与 `06_美术与UI.md` 的对照

| 文档要求 | 实现 |
|---|---|
| 俯视角教室、宝可梦式校园探索 | ✅ 512×288 俯视教室，可移动/碰撞/遮挡/交互 |
| 墙体、地面、门窗、黑板、桌椅、柜子、公告栏 | ✅ 全部有；另加挂钟、值日表、书架、盆栽、地垫、窗光 |
| 通行区域与碰撞，家具不是贴图 | ✅ `classroomLayout.ts` + 5 项碰撞单测；家具实体 |
| 前景/主体/背景遮挡合理 | ✅ 角色/家具按脚底 y 排序；站在桌后被遮 |
| 玩家与 NPC 有稳定外观 | ✅ 4 套 16×24 像素角色（样板 v1；玩家暂单一中性形象，性别选择待接入） |
| 四方向移动/待机/朝向 | ✅ 4 方向动画 + 待机眨眼 + 靠近 NPC 转向 |
| 关系数值不悬浮头顶 | ✅ 只在人物抽屉/对话结果/日志 |
| 地图为主，HUD 紧凑，侧栏可收起 | ✅ 上下 HUD 不遮地图；抽屉四标签默认收起 |
| 对话/事件与场景同一套 UI | ✅ 米纸木框 + 像素按钮 + 头像；事件浮层 |
| 不整体灰暗、无玻璃拟态/重阴影 | ✅ 暖木/米纸/墨绿；硬边框 + 2px 硬阴影 |
| 资源本地化、可分发许可 | ✅ 全部本地 PNG/woff2；OFL 与原创记录见 `ASSET_LICENSES.md` |
| 不破坏规则/存档/日程 | ✅ core/content/save 未改；68 项测试（含旧 63 项）通过 |
| 其他场景不强制同视角/不粗暴重做 | ✅ 仅教室按规范重做；其余保留占位并标注「待重做」 |
| 临时素材标注、可替换 | ✅ 文件名为样板 v1，规范/许可/报告均标注；替换接口见 `07_视觉样式规范.md` §7 |
| 提供真实截图/来源/改动清单/测试/遗留 | ✅ 本报告 + `ASSET_LICENSES.md` + 上述截图 |

---

## 5. 构建产物（本轮视觉升级后重建）

- `npm run dist:win` 重新构建 Windows 产物（NSIS 安装包 + portable + win-unpacked），包含新的教室美术、字体与 HUD；exit code 0。
  - `release/ClassDynasty-Setup-0.2.0.exe`：**136,922,156 字节（约 130.6 MiB）**
  - `release/ClassDynasty-Portable-0.2.0.exe`：**120,853,487 字节（约 115.3 MiB）**
  - `release/win-unpacked/`：`app.asar` 约 107 MB；用 CDP 重新做过启动/视觉冒烟（见下）
- 用新构建的 `win-unpacked/ClassDynasty.exe` 再次实测：`app://bundle` 加载、512×288 canvas、像素字体、黑板提示、同学B对话/头像，35 个请求全 app://、外部 0、控制台 0 错误（通过）。
- 旧 0.2.0 产物已被本次重建覆盖。
- 未签名（NotSigned）；NSIS 安装器仍未实际执行（沿用 Stage 2 的边界，见 `docs/STAGE2_REPORT.md`）。
- 字体 OFL 文本目前位于仓库 `src/assets/fonts/`（源许可）与 `docs/ASSET_LICENSES.md`；正式对外发布前应把 OFL/第三方许可文本一并放入发行包或「关于」页（待办）。

---

## 6. 尚未验证 / 遗留事项

1. **其他地点美术**：走廊/操场/图书馆/天台仍是占位（HUD 徽标「场景美术待重做」），下一步应按 `07_视觉样式规范.md` 逐个重做；图书馆/天台正式地位仍待用户确认。
2. **玩家性别/名字**：`06` 提到可选男女，本轮未加入角色选择 UI；玩家当前为单一中性样板 sprite。需要时新增 `player-male`/`player-female` 资源并接入。
3. **动画细节**：四方向行走/待机已实现并通过画面变化验证，但未逐帧录屏/逐帧断言；后续可加专项动画验收。
4. **移动端/触屏**：已写响应式 CSS 与点击交互，但未在真实 Android/触屏设备测试（Android 尚未接入）。
5. **可读性**：像素字体 12px 在小屏上的舒适度需真机评估；长正文已改用系统无衬线。
6. **美术定稿**：所有 `样板 v1` 资源（含角色、头像、背景、道具）可整体替换；替换前不应视为最终美术。
7. **Windows 安装**：未执行实际 NSIS 安装；SmartScreen 未签名提示未交互验证（同 Stage 2）。
8. **NPC 站位**：当前按 id 固定站位（npc-a/b/c）；后续新 NPC/新场景可在 `classroomLayout.ts` 或场景配置中扩展。

---

## 7. 下一步建议

1. 按 `docs/07_视觉样式规范.md` 与 `06` 的视角表，依次重做 **走廊 → 操场 → 办公室 → 家中**（每场景做完后补截图与验收清单；不再重复确认视觉方向）。
2. 接入玩家男女选择（若设计确认），并替换/补充 `chars/player-*.png`、`portraits/player-*.png`。
3. 正式内容设计确认后替换 `src/content/` 的示例内容；美术 `样板 v1` 定稿后替换资源并更新 `ASSET_LICENSES.md`。
4. Android（Capacitor）需先获批准安装 Android Studio/SDK。
