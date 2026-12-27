# 01 · 游戏核心方向预研：Phaser + TypeScript + Vite

| 项目 | 内容 |
|---|---|
| 方向 | 游戏核心（引擎版本与生态、Phaser 适配性、替代方案比较、TypeScript 工程约定） |
| 核查日期 | **2026-12-26**（所有「最新版本」结论均以该日为准） |
| 范围边界 | 不研究 Electron / Capacitor 打包细节（由封装方向同事负责）；只在「复用方式、路径、离线、体积」处引用其结论或标记待对接 |
| 方法 | 官方站点与官方 GitHub 抓取；npm registry 只读查询（`npm view`）；GitHub API；未安装任何依赖、未创建项目、未运行构建、未修改系统配置 |
| 标注约定 | ✅ **已验证**：有官方来源或本机只读查询证据；⚠️ **推断/未验证**：合理判断或尚无证据，需在 Stage 1 实测 |
| 参考环境 | 本机 Node `v24.23.0`、npm `11.21.3`（只读观察，非本方向结论） |

---

## 0. 结论速览（先看这里）

1. **版本（✅）**：截至 2026-12-26，Phaser 最新稳定版是 **4.3.0 "Arrakis"**（npm `latest` = 4.3.0，发布时间 2026-12-10）。Phaser 3 的最新版是 **3.90.0 "Tsugumi"**（2025-05-23），此后无任何 3.x 发布；官方历史页明确写「very likely the last version of Phaser 3」。**新项目应从 Phaser 4.3.0 起步，不要把 3.x 作为新项目基线。**
2. **许可（✅）**：npm 包 `phaser` 在 4.3.0 与 3.90.0 均为 **MIT**。官网另有一个 **Phaser AE**（AI Game Agent 引擎），是闭源、源可用的 **PolyForm Shield** 引擎，与 Phaser 4 不是同一个东西，**不得混用其代码/资源**。
3. **适配性（✅/⚠️）**：Phaser 4 是 **WebGL 1 的 2D 框架**，提供场景、Tiled 瓦片地图、帧动画、统一指针输入（鼠标+触摸）、音频、Arcade/Matter 物理；**没有**内置对话/UI 框架、**没有**内置存档系统、**没有**内置寻路（4.3.0 类型定义中检索不到 `findPath`）。对「2D 校园生活模拟 + 班级权力策略」这类**重文本、重数值、轻动作**的游戏，Phaser 可用且合适，但**对话/UI、规则、存档、寻路、日程调度必须自研**，且应以纯 TypeScript 实现规则层。
4. **工程组合（✅/⚠️）**：**Phaser 4.3.0 + TypeScript + Vite** 有官方模板 `phaserjs/template-vite-ts`（Phaser 4、Vite 6.3.1、TS 5.7.2，`base: './'`）。但模板依赖已落后于最新版（模板仍钉 `phaser 4.0.0`）。建议：**锁 phaser 4.3.0；TS 用 6.0.x（与 Phaser 4.3.0 自身构建一致）或模板的 5.7.x；Vite 以模板的 6.3.1 起步，升级到 8.x 前须验证并显式设置 `build.target`**。
5. **对比结论（✅/⚠️）**：**坚持 Phaser**。最强替代是 **Godot 4.8**（一套工程原生导出 Windows + Android，性能与 UI 系统更强），但切换意味着改用 GDScript/C# 与编辑器工作流，与「代码驱动 + AI 协作 + 纯 TS 规则」的现状冲突，当前迁移成本最高；**PixiJS** 只是渲染库，缺游戏结构，需自研更多；**Unity / Cocos** 对 2D 文本模拟属过度设计或生态不确定；**纯 Canvas/DOM** 适合做 UI 补充层。建议采用 **「Phaser 画世界 + DOM 叠加层承担重文本 UI + 纯 TS 规则层」** 的混合架构。
6. **最大风险（✅/⚠️）**：**Phaser 4 的可持续性 + 语料错配**。官方历史页承认团队已收缩到 Rich 一人，Phaser 4 可能是「无赞助情况下的最后一个大版本」；同时官方承认 LLM 读到的多是 Phaser 3，**AI 很容易生成在 Phaser 4 上跑不起来的 v3 代码**。缓解：锁版本、只用官方 Phaser 4 skills 与类型检查、规则层与引擎解耦、必要时可按 MIT 自行维护补丁。
7. **离线注意（✅）**：Phaser 运行时本身不强制联网，但**官方 Vite 模板的 `log.js` 会在 dev/build 时静默请求 `gryzor.co`**；官方所有教程/示例还把资源指向 `https://helloworld.phaser.io` 或 jsDelivr CDN。做离线交付必须：改用 `dev-nolog`/`build-nolog`（或删除 `log.js`）、全部资源本地化、禁止外链字体/CDN，并在 Stage 1 做一次网络审计。

---

## 1. 版本与维护状态核实（截至 2026-12-26）

### 1.1 直接证据表（全部 ✅）

| 项 | 核查结果 | 证据 |
|---|---|---|
| Phaser npm `latest` | **4.3.0** | `npm view phaser dist-tags --json` |
| Phaser 4.3.0 发布时间 | **2026-12-10**（npm 时间戳 `2026-12-10T16:12:15Z`；官网新闻同日） | npm registry；[v4.3.0 发布新闻](https://phaser.io/news/2026/12/phaser-v4-3-0-arrakis-released) |
| Phaser 4.x 发布序列 | 4.0.0（2026-04-10）→ 4.1.0（2026-04-30）→ 4.2.0（2026-06-19）→ 4.2.1（2026-07-09）→ **4.3.0（2026-12-10）** | `npm view phaser time --json` |
| Phaser 3 最新版 | **3.90.0**，2025-05-23；此后无 3.x 发布 | `npm view phaser time --json`；[Phaser 3 下载页](https://phaser.io/download/phaser3)（页面称 "from the first to the last"） |
| Phaser 3 维护状态 | 官方历史页：「Phaser 3.90 came out, **very likely the last version of Phaser 3**. From then on, everything went into Phaser 4.」**实质上已冻结，仅此一版为最终版**（未见 2026 年 3.x 补丁） | [History of Phaser](https://phaser.io/oss/history) |
| 许可 | `phaser@4.3.0` 与 `phaser@3.90.0` 的 `license` 均为 **MIT**；官网「Free, open source and MIT licensed」 | npm registry；[phaser.io/phaser4](https://phaser.io/phaser4) |
| 包入口/类型 | `main: ./src/phaser.js`、`module/exports: ./dist/phaser.esm.js`、`types: ./types/phaser.d.ts`；依赖仅 `eventemitter3` | `npm view phaser@4.3.0`；[package.json](https://raw.githubusercontent.com/phaserjs/template-vite-ts/main/package.json) 对应 repo [phaserjs/phaser](https://github.com/phaserjs/phaser) |
| 体积（官方数据） | 全量 `phaser.min.js` 原始 1.49 MB / gzip **401 KB**；`phaser-arcade-physics.min.js` gzip 369 KB；源码 `phaser.js` 9.12 MB（绝大部分为文档注释） | 官方 README |
| 4.3 内容 | 32 项新功能、34 项变更、175 个修复；官方称发布时关闭了 GitHub 上所有未结 issue | [4.3.0 发布新闻](https://phaser.io/news/2026/12/phaser-v4-3-0-arrakis-released) |
| 团队/可持续性 | 官方历史页 2026 年段落：「…it's just me left. Phaser is free and open source, so nobody pays for it. That means **Phaser 4 will be the last major release done in this way, ever, unless we receive sponsorship**…」 | [History of Phaser · The end of the road](https://phaser.io/oss/history) |
| Phaser AE 与 Phaser 4 的关系 | 官方专文：Phaser 4 是开源 2D WebGL 框架；Phaser AE 是从零重写、面向 LLM、WebGPU 优先的独立引擎，**不开源**，Game Agent 不生成 Phaser 代码 | [Phaser 4 vs Phaser AE](https://phaser.io/news/2026/07/no-you-didn-t-miss-a-3d-update) |
| Phaser AE 许可 | PolyForm Shield License 1.0.0（源可用，允许做游戏，禁止做竞品引擎） | [Engine license](https://phaser.io/polyform-shield-license) |

### 1.2 解读（结论 + ⚠️ 判断）

- **版本结论**：新项目用 **`phaser@4.3.0` 并精确锁版本**。4.3.0 仍是 MIT、WebGL 1、WebGL/Canvas 双渲染器可选（Canvas 已弃用但可用）；4.x 在 8 个月内发布 5 个版本，节奏正常，4.3.0 是当前质量最好的一版。
- **不建议用 Phaser 3.90 作新项目基线**：最后一版停在 2025-05，官方已把全部精力转向 4；长期无修复。唯一优势是 LLM/第三方插件语料极多、生态成熟（见 §3、§8 风险）。
- **⚠️ 长期维护风险（需管理层知晓）**：Phaser 4 有「最后一个大版本」的公开风险表述，且 4.3.0 之后没有后续大版本的承诺。缓解方式见 §8-R1；核心是**规则层/存档/内容不依赖引擎 API**，引擎只做表现层。
- **许可注意**：整个项目只允许出现 `npm phaser`（MIT）。Phaser AE / Game Agent 的产物与 PolyForm Shield 代码不要引入仓库或资源；网站上的「Phaser AE」宣传素材同样不属于开源 Phaser。

---

## 2. TypeScript 与 Vite 集成

### 2.1 TypeScript 支持（✅）

- Phaser 4 通过 `package.json` 的 `types: ./types/phaser.d.ts` 自带类型，官方 README 称「First-class TypeScript definitions」；类型定义随 npm 包分发，无需 `@types/phaser`。
- 本次只读抓取 `phaser@4.3.0` 的 `types/phaser.d.ts`：**约 8.48 MB，含 546 个 `class` 声明**（`grep -c "class "`）。类型完整但很大，建议 `skipLibCheck: true`，并注意编辑器/`tsc` 首次检查耗时（⚠️ 未实测耗时）。
- 官方 README 给出的 tsconfig 提示：必要时加 `"lib": ["es6","dom","dom.iterable","scripthost"]`、`"typeRoots": ["./node_modules/phaser/types"]`、`"types": ["Phaser"]`；模板本身未设置这些（依赖包自带的 `types` 字段自动发现）。
- 版本事实（✅）：Phaser 4.3.0 自身 `devDependencies.typescript` 为 **`^6.0.2`**；官方 Vite-TS 模板用 **`~5.7.2`**；npm `typescript` 最新为 **7.1.2**（2026-12-17），6.0.3 于 2026-04-16 发布，5.9.3 于 2025-09-30 发布。
- **建议**：用 **TS 6.0.x**（与 Phaser 4.3.0 自身构建一致）；若遇到工具链/编辑器不兼容，退回模板的 **5.7.2 或 5.9.3**。**暂不采用 TS 7.1.x**（新编译器，兼容性未验证 ⚠️）。

### 2.2 Vite 集成与官方模板（✅）

- 官方文档「Project Templates」明确提供 **Vite 模板 + TypeScript 版**：[phaserjs/template-vite-ts](https://github.com/phaserjs/template-vite-ts)。官方模板特点（本次抓取 `package.json`、`vite/config.prod.mjs`、`tsconfig.json`、`index.html`、`src/game/main.ts` 核实）：
  - 依赖：`phaser 4.0.0`、`vite ^6.3.1`、`typescript ~5.7.2`（模板 README 的「Versions」仍写 Phaser 4 / Vite 6.3.1 / TS 5.7.2；`description` 仍写 "Phaser 3 … template"，属陈旧文案）。
  - `vite/config.prod.mjs` 已设置 **`base: './'`**、`manualChunks: { phaser: ['phaser'] }`、`minify: 'terser'`。
  - `tsconfig.json`：`target ES2020`、`lib [ES2020, DOM, DOM.Iterable]`、`moduleResolution: bundler`、`strict: true`、`isolatedModules`、`skipLibCheck`、`noEmit`、`noUnusedLocals/Parameters`；注意它把 `strictPropertyInitialization` 设为 false（放松项，建议我们改回 true）。
  - 资源约定：`public/assets` 放运行时静态资源（`this.load.image('bg','assets/bg.png')`）；也可 `import` 资源交给 Vite 打包；`npm run build` 输出 `dist/`。
  - 目录脚手架：`index.html`、`src/main.ts`、`src/game/main.ts`、`src/game/scenes/*`。
  - **模板带 `log.js`**：dev/build 时静默向 `gryzor.co` 发送模板名、dev/prod、Phaser 版本三类数据。模板明确提供 `dev-nolog` / `build-nolog`，或删除 `log.js` 及脚本中的调用。**离线项目必须处理（✅ 来源：模板 README）。**
  - 模板 `package.json` 的 `scripts` 为 `node log.js dev & vite …`，即在后台先发遥测再启动（✅）。
- 当前 npm 最新：**Vite 8.4.6**（2026-12-24）；Vite 8 默认构建目标已提升到 **Chrome ≥ 111 / Edge ≥ 111 / Firefox ≥ 114 / Safari ≥ 16.4**，配置项从 `rollupOptions` 迁移到 Rolldown 体系（✅ [Vite 官方 build 文档](https://vite.dev/guide/build.html)）。这与旧 Android WebView 可能冲突（见 §4、§8-R3/R8）。
- 官方文档「Working with Phaser」仍强调：开发时需本地 HTTP 服务（`file://` 直开受限）——**这正是 Electron 侧必须处理 file:// / 自定义协议的原因**（封装方向负责）；本方向只约定构建产物用相对 `base`，使 `dist` 不依赖站点根路径。

### 2.3 建议的版本组合（供 Stage 1 实测）

| 包 | 建议版本 | 理由 / 状态 |
|---|---|---|
| `phaser` | **4.3.0（精确锁定，配合 lockfile）** | 当前最新稳定；4.3 修复量大。✅ |
| `typescript` | **6.0.x**（备选 5.9.x / 模板 5.7.2） | 与 Phaser 4.3.0 自身 `devDependencies` 对齐；TS 7.1.x 暂不使用。✅ 版本事实 / ⚠️ 兼容性实测待做 |
| `vite` | **6.3.1**（官方模板基线，最低风险）；Stage 1 再评估 7.x / 8.x | Vite 8 为 Rolldown 体系且默认目标较新；如升级须同步改配置、设 `build.target`。✅ 版本事实 / ⚠️ 实测待做 |
| Node | ≥ 22 LTS（本机 24.23.0） | Vite 8 要求较新 Node；本机满足。✅ 本机版本 |
| 说明 | 模板钉的是 `phaser 4.0.0`，**脚手架后要显式升到 4.3.0 并同步改 README 记录**；不要锁 4.x 浮动范围 | ⚠️ |

---

## 3. Phaser 4 相对 Phaser 3 的变化与迁移风险

来源：[v4.0 迁移指南](https://phaser.io/download/release/v4.0.0/changelog/migration-guide)、[4.3.0 发布新闻](https://phaser.io/news/2026/12/phaser-v4-3-0-arrakis-released)、[Phaser 4 渲染器专文](https://phaser.io/news/2026/04/phaser-4-renderer-faster-cleaner-and-built-for-modern-games)、[README](https://github.com/phaserjs/phaser)。

### 3.1 关键破坏性变化（✅ 官方迁移指南）

| 领域 | v3 → v4 变化 | 对本项目的影响 |
|---|---|---|
| 渲染器 | v3 的 `Pipeline` 全部移除，改为 **RenderNode** 架构的新 WebGL 渲染器；自定义 WebGL 管线必须重写；禁止在游戏里直接调 `gl`（需用 `Extern` 对象） | **新项目不写自定义管线就不受影响**；同时明确红线：不直接碰 WebGL |
| Canvas | Canvas 渲染器仍可用但**已弃用**；v4 的滤镜/光照/GPU 层等绝大多数新特性仅 WebGL 可用；WebGL 有 4 种原生混合模式，Canvas 有 27 种 | 以 **WebGL 为主**；Canvas 仅作为兜底，不作为性能方案 |
| FX / Mask | v3 的 preFX/postFX 与 Mask 统一成 **Filter**；`BitmapMask` 移除（用 Mask filter）；Bloom/Shine/Circle/Gradient 等改由 Actions/GameObject 提供 | 若采用滤镜（发光、模糊），按 Filter API 写；**移动端慎用** |
| Tint | 移除 `tintFill` / `setTintFill()`，改 `setTintMode(Phaser.TintModes.FILL)` | 迁移代码时注意；新项目直接按 v4 写 |
| Camera | 相机矩阵重写：`matrix` 含旋转/缩放/滚动，滚动不再单独追加；新增 `matrixExternal`/`matrixCombined` | 普通 `scrollX/scrollY/zoom/rotation` 用法不变；不要直接操作矩阵 |
| 纹理坐标 | 统一为 GL 约定（Y=0 在底部）；压缩纹理需按底部向上重新压缩；自定义 Shader 注意 Y 方向 | 标准 PNG/JPG 自动处理；**不用自定义 Shader 则无感** |
| DynamicTexture / RenderTexture | 绘制命令改为**缓冲，必须调用 `render()`**；新增 `capture`、`renderMode` 等 | 若用 RenderTexture 做卡牌/截图/UI 合成，注意 |
| Shader | 构造改 `ShaderQuadConfig` 对象；uniform 不再自动注入；GLSL 改用 `#pragma`；加载方式变化 | 本项目不计划自写 Shader |
| 光照 | `setPipeline('Light2D')` → `setLighting(true)`；灯光有 `z`；可自阴影 | 校园白天场景一般不需要；夜间氛围可选但移动端有成本 |
| TileSprite | 不再支持纹理裁剪；支持图集帧；新增 tileRotation | 低影响 |
| Graphics/Shape | Grid 的 `outline` 改名 `stroke`；Rectangle 支持圆角；4.3 起 WebGL 下用 SDF 绘制（观感与性能变化，可 `render.sdfShapes:false` 关闭） | UI 矢量元素观感可能变化，4.3 新项目按新行为即可 |
| 几何 | **`Geom.Point` 移除**，全部改用 `Vector2` | 旧代码/AI 代码常见错点 |
| 数学 | `Math.TAU` 现在等于 `PI*2`（v3 是 `PI/2`）；`Math.PI2` 移除，新增 `Math.PI_OVER_2` | AI 生成的 v3 片段常见错点（语义变但未必报错） |
| 数据结构 | `Phaser.Struct.Set/Map` → 原生 `Set/Map` | 低影响 |
| roundPixels | 默认改为 `false`（v3 为 `true`）；新增 `vertexRoundMode` | 像素风项目要显式配置 |
| 移除对象/插件 | `Mesh`/`Plane` 移除（有 `Mesh2D`）；Camera3D、Layer3D、Facebook 插件检测移除；IE9 入口移除；`Create.GenerateTexture`、纹理生成工具移除；旧 polyfill 全部移除 | 不要依赖这些 |
| Spine | 内置 Spine 3/4 插件不再更新，改用 Esoteric Software 的官方 Phaser Spine 插件 | 若用 Spine 需单独评估；本项目建议帧动画优先 |
| 其他 | `DOMElement` 无容器会报错；`TilemapLayer` 的 `createStaticLayer/createDynamicLayer` 已删除（统一 `createLayer`） | 低影响 |

### 3.2 4.3.0 新增的破坏性变化（✅ 官方发布新闻）

- Graphics/Shape 默认 SDF 绘制，描边连接变为 miter（可用 `render: { sdfShapes: false }` 或 `setLineJoin` 还原）。
- Matter 静止阈值与 Matter 本体对齐（弹性表现变化）。
- Camera follow lerp 改为与帧率无关（120Hz 下不再比 60Hz 追得快）。
- Timeline 现在等待其启动的 Tween 结束才完成；`TweenChain.remove` 改名 `removeTween`。
- 若 `Phaser.AUTO` 且 WebGL 创建失败（即使设备声明支持），**回退 Canvas**（对旧设备是好消息）。

### 3.3 迁移风险结论（⚠️ 判断）

- 我们是**全新项目，没有 v3 存量代码**，官方迁移清单的多数条目与「我们」无关；**真正的迁移风险来自 AI 与网上示例**：官方明确说「模型读到的 Phaser 3 远多于 Phaser 4，很容易给你在 v4 上跑不起来的代码」（✅ 官方 README/新闻原文）。因此：
  - 安装官方 **33 个 Phaser agent skills**（随 npm 包分发在 `node_modules/phaser/skills/`，也可 `npx skills add phaser.io`）；文档另有 MCP 服务（`https://phaser.io/oss/docs/mcp`）。注意这两个都是**开发期**动作，Stage 1 再做（本次未执行，遵守「不安装」边界）。
  - 建一份「Phaser 4 禁用语/变更清单」作为代码评审检查项（`setTintFill`、`setPipeline`、`Geom.Point`、`Math.TAU` 旧语义、`createStaticLayer`、`Mesh/Plane` 等）。
  - 类型检查必须作为构建门禁；`types/phaser.d.ts` 能捕获大量 v3 API 错误（如被移除的方法）。
- 第三方生态：**rexUI 已提供 Phaser 4 版** `phaser4-rex-plugins`（npm 最新 4.2.0，MIT，2026-07-01 更新；✅ npm 查询）；`mikewesthad/navmesh` 声明支持 Phaser v3/v4（✅ 项目 README 搜索摘要）；其它 Phaser 3 插件（grid-engine 等）对 v4 的适配**未核实** ⚠️。建议：**UI 不重度依赖第三方插件**；若用 rexUI，先做小范围验证，并锁定版本。

---

## 4. 渲染器与 Android WebView 兼容性

### 4.1 已验证事实（✅）

- Phaser 4 的渲染器是 **WebGL 1**（官方原文：「It's a 2D engine built on WebGL 1… WebGL 1 runs everywhere」）。WebGL 1 是 Android WebView（Chromium 内核）长期支持的基础能力，**理论上覆盖 Android 5+ 的 WebView**（⚠️ 具体机型/系统 WebView 版本仍需真机验证）。
- Phaser 4.3 在 `Phaser.AUTO` 且 WebGL 创建失败时会**回退 Canvas**；但 Canvas 渲染器已弃用，新特性不可用（✅ 迁移指南/发布新闻）。
- v4 新渲染器**支持 WebGL 上下文丢失后的恢复**（官方称 "survives a lost context"），这对应用切后台/内存压力下的 Android WebView 很重要（✅）。
- 4.3 修复了一个对 WebView 很实用的 bug：**画布或其父元素带 CSS 旋转（如竖屏锁定下强制横屏用的 `rotate(90deg)`）时，指针坐标正确**（✅ 发布新闻）。
- 音频：浏览器/WebView 需要用户手势才能解锁 Web Audio（Phaser 输入事件本身在 DOM 事件内触发，可满足手势要求；✅ 输入文档说明）——**首次启动需要一次点击/触摸**（⚠️ 需在真机验证具体行为）。
- 官方定位：Phaser 的**首要目标始终是 Web**；转成原生 App 依赖第三方工具，「许多 Phaser 开发者成功做到过」（✅ [What is Phaser?](https://phaser.io/oss/docs/phaser/getting-started/what-is-phaser)）——**这正是本项目 Electron/Capacitor 路线的性质**：可行，但不是 Phaser 官方一等公民，问题需要我们自己兜。
- Vite 8 默认构建目标为 Chrome ≥ 111（✅ Vite 文档）。**Android System WebView 是否 ≥ 111 取决于设备与更新状态**，离线分发场景下不能假设最新（⚠️）。因此无论 Vite 选哪个主版本，都建议**显式设置 `build.target`**（如 `es2020` / `chrome87` 级别），并在真机验证。

### 4.2 风险点与建议（⚠️ 推断/未验证）

- **GPU 加速特性首版不要用**：`SpriteGPULayer` / `TilemapGPULayer`、光照、滤镜（Bloom/Blur 等）、`World3D` 在低端 WebView 上有 shader 编译与填充率风险。历史上 Phaser 4 Beta 5 时期曾有移动端 `SpriteGPULayer` 着色器在 Android 14 / iOS 17 WebView 上编译失败的报告（GitHub issue #7022，已关闭；✅ 可查，但属于旧 Beta，当前是否仍存在 ⚠️）。**建议 Stage 1 只用标准 `TilemapLayer` + Sprite/Image/Text/Graphics，GPU 层与滤镜列为「验证后再启用」。**
- **分辨率与填充率**：Android 中低端机建议 `Scale` 设计分辨率 + 限制 DPR（如 `Math.min(devicePixelRatio, 2)`，更低端可视测降到 1.5），避免大面积全屏滤镜与超多图层叠加（⚠️ 需实测）。
- **上下文丢失 / 切后台**：Electron/Android 切后台可能丢 GL 上下文；应监听上下文丢失/恢复并重建必要状态（Phaser 4 支持恢复，但游戏层状态恢复仍需自测；⚠️）。存档应在切后台/暂停时落盘（见 §7）。
- **Canvas 兜底不是性能方案**：Canvas 可用于极端兼容兜底，但已弃用且缺少 v4 特性；若真机 WebGL 失败比例不可接受，需重新评估（⚠️）。
- **性能下限的测量义务**：本次 Stage 0 **没有任何真机或浏览器实测数据**。Stage 1 必须在至少 1 台低端 Android 真机（如 4GB RAM 级别）上测：首屏加载时间、场景切换时间、FPS、内存峰值、切后台恢复、音频解锁（⚠️ 列为硬性验收项）。

---

## 5. Phaser 对「2D 校园生活模拟 + 班级权力策略」的适配性

### 5.1 能力清单（✅ 能力有无；⚠️ 适配判断）

| 需求 | Phaser 4 提供 | 需自研 / 注意 | 结论 |
|---|---|---|---|
| 场景与流程 | ✅ `Phaser.Scene`、SceneManager、场景事件、`registry`/`DataManager`、跨场景通信 | 流程状态机（标题→存档→上课→放学→剧情→周末）由我们自己定义；场景只做表现 | 够用 |
| 瓦片地图 | ✅ Tiled JSON / CSV / 二维数组 / Impact；图层、对象层、图块属性、碰撞面、动画图块、无限地图；`TilemapGPULayer`（仅 WebGL、正交、单 tileset，≤4096×4096） | **Tiled 导出限制**：tileset 必须嵌入地图、图块层用 CSV 或未压缩 Base64（压缩层会被跳过并警告）；地图编辑用外部 Tiled（额外工具）；**不要**用已移除的 `createStaticLayer/createDynamicLayer` | 够用，地图管线需固化 |
| 寻路/NPC 移动 | ❌ 4.3.0 类型定义中未检索到 `findPath`（本次 grep） | 自研 A*（网格、可配对角/代价）或引入 navmesh 插件；NPC 日程与状态机自研 | **必须自研** |
| 精灵动画 | ✅ Animation Manager、spritesheet/atlas 帧动画、动画事件 | 像素风/骨骼（Spine 需官方插件）按需；动画状态机（走/跑/坐下/表情）自研 | 够用 |
| 输入（触摸+鼠标） | ✅ 统一 Pointer 模型（鼠标与触摸同一事件）；`setInteractive`、拖拽、自定义命中区；多点触控 `input.activePointers` 最多 10；键盘/手柄 | 虚拟摇杆、点击寻路/点选、长按、右键菜单（WebView 需禁用默认菜单）、触控与鼠标的 UI 适配（hover 不可依赖） | 够用，交互层自研 |
| 物理 | ✅ Arcade Physics（AABB、瓦片碰撞）与 Matter；瓦片碰撞器 `physics.add.collider(player, layer)` | 校园 RPG 通常用网格/运动学移动而非物理引擎；"进入教室/撞门"用触发器 | 够用 |
| 对话/剧情 | ❌ 无对话系统、无 UI 框架；仅 Text、BitmapText、NineSlice、Container、DOMElement、Shape/Graphics；可选第三方 rexUI | **自研**：对话剧本格式、选项分支、条件/效果、打字机、立绘与名字框、回看、自动存档点；中文字体与排版；建议**重文本界面用 DOM 叠加层**（DOMElement 或独立 HTML 层） | **工作量最大项** |
| 存档 | ❌ 无存档管理器；类型定义里只有 `Device.localStorage` 可用性标志；`registry` 仅内存 | **自研**存档层（序列化、schema 版本、迁移、多槽、校验、备份、原子写）；存储后端由 Electron/Capacitor 适配器提供（与封装方向对接） | **必须自研** |
| 音频 | ✅ Web Audio；`this.load.audio`；Phaser 4 4.3 修复/改进若干音频问题 | 移动端首次手势解锁、切后台暂停/恢复、格式选型（Chromium 双端建议 OGG，⚠️ 待验证）、音量/静音/字幕 | 够用 |
| 规则系统 | ❌ 不涉及 | 时间/日程/课程表/考试成绩/声望/关系/派系/事件条件与效果/选举与权力——**全部用纯 TypeScript**，不 import Phaser，可单测 | **核心资产** |
| 内容与本地化 | 仅资源加载 | 事件表/台词/课程表用 JSON/TS 数据驱动 + 构建期校验；中文本地化、字体子集、文本排版 | 自研 |
| 数据校验/测试 | — | 纯 TS 规则与存档用 Vitest 单测（Stage 1 再装）；Phaser 表现层后续用浏览器自动化 | 规划 |

### 5.2「必须自己实现」的清单（建议直接写进 Stage 1 计划）

1. 对话/事件/选项系统与对话界面（含条件、效果、回看、自动/快进）；2. 数值与关系/派系/权力规则及日程推进；3. 存档序列化 + 版本迁移 + 多槽 + 校验 + 备份；4. A* 寻路与 NPC 日程调度；5. UI 组件与布局/主题/本地化/中文字体；6. 资源清单、加载与错误处理；7. 平台适配（存储、暂停/后台、返回键、安全区、退出）；8. 离线检查（§7）与真机性能测试。

**适配性总评（⚠️）**：Phaser 能覆盖「世界/地图/角色/动画/输入/音频」这些**表现层刚需**；它**不覆盖**「对话、UI、规则、存档、寻路」这些**模拟层刚需**。因此适配性取决于是否愿意承担自研部分——对本项目而言这些自研本就是核心玩法与内容所在，**用纯 TS 实现反而利大于弊**（可测试、不绑定引擎）。结论：**适合，但只能当「2D 表现层引擎」用，不能当「RPG 框架」用**。

---

## 6. 替代方案比较

> 版本核查（✅）：PixiJS **8.24.0**（2026-12-18，npm）；Godot **4.8-stable**（2026-12-10，GitHub releases API）；Cocos Creator **3.8.8**（2025-12-16，Cocos 官方更新页；另 2026-01 宣布 **COCOS 4** 引擎开源，编辑器最新版本未核实）；Unity **6.7 LTS**（Unity 官方博客）。
> 包体/性能的对比多为**估算**（⚠️），最终以封装方向与 Stage 1 实测为准。

| 方案 | 双端复用 | 包体/性能 | 离线 | 学习与维护成本 | 导出 Windows + Android 路径 | 判断 |
|---|---|---|---|---|---|---|
| **Phaser 4.3 + TS + Vite**（+ Electron / Capacitor） | 一套 TS 代码与资源；`dist` 直接复用（✅） | 框架 401 KB gzip；性能够 2D；有 WebView 外壳开销（⚠️ 取决于封装） | 运行时天然离线；构建模板有遥测需处理（✅） | 中低：Web 技术栈、官方模板与文档；但 v4 新、AI 语料偏 v3（✅） | `vite build` → `dist` → Electron / Capacitor（封装方向） | **推荐（坚持）** |
| **PixiJS 8.24 + 自研逻辑** | 渲染库可共享，游戏结构全部自研 | 渲染极快、体积小（⚠️ 未测）；无场景/物理/音频/瓦片/动画管理 | 可做到 | 中高：要自己拼装场景、输入、音频、瓦片、存档等（PixiJS 官方 FAQ 明确「PixiJS 不是游戏引擎」✅） | 同 Phaser（Web 壳） | 不推荐作为首选；适合只做渲染层 |
| **Godot 4.8** | 一个 Godot 工程，一套 GDScript/C# 与资源原生导出 | 原生渲染性能最好之一；包体中等（无需 WebView 外壳，模板体积 ⚠️ 未测） | 原生离线，最稳 | 高：换语言/编辑器/资源管线；`.tscn/.tres` 场景文件对「代码驱动 + AI 协作」的友好度需验证（⚠️） | 官方导出模板直接出 Windows EXE 与 Android APK（需 JDK/Android SDK，封装方向评估） | **最强替代**；若追求原生性能/强 UI/长期稳定，可重新评估；当前迁移成本最高 |
| **Cocos Creator 3.8.8 / COCOS 4** | 一套 TS 工程，可导出原生 | 原生性能较好 | 可以 | 中高：编辑器重度、版本与生态处于 3.8→4 过渡（⚠️）；AI 语料/模板成熟度不确定 | 编辑器构建原生包 | 不作为首选 |
| **Unity 6.7 LTS** | 一套 C# 工程 | 能力强但体积/内存开销大，2D 文本模拟用不上 | 可以 | 高：C#、庞大编辑器、安装与许可约束、构建链重 | 原生导出（需 Android 模块） | 过度设计，排除 |
| **纯 Canvas / DOM** | 一套 Web 代码 | DOM 文本/排版强，绘制/动画/资源全自研；包体最小 | 最容易 | 起步低、长期高（渲染、交互、资源管线全自建） | 同 Web 壳 | 不作为整栈首选；**可作 UI 叠加层** |

**结论（⚠️ 综合判断）**：

1. **坚持 Phaser 4.3 + TS + Vite + 现有外壳候选**。理由：与「TS 单语言、一套代码一套资源、AI 协作、快速迭代」最匹配；官方模板、文档、类型、Vite 集成都现成；游戏规则用纯 TS 写，使引擎风险可控。
2. **架构上做两手准备**：表现层只做「读状态、画状态、发意图」，规则/存档/内容与 Phaser 解耦。若 Stage 1 真机测试发现 WebGL/WebView 不可接受的性能问题，迁移到 Godot 的代价主要是重写表现层，而不是重写规则（但仍需重写 UI 与资源管线，成本不低）。
3. **UI 混合策略**：对话、菜单、课表、成绩单、关系网等**文本密集界面**用 HTML/CSS 叠加层（Phaser DOMElement 或独立 DOM 层，由 Phaser 场景发事件驱动）；地图、角色、动画、特效交给 Phaser。这样既避开 Phaser 文本渲染的性能/排版短板（⚠️ 待验证），也保留 Web 技术栈优势。
4. **不要因为 Phaser 4 的新特性（World3D、GPU 层、滤镜、光照）改变技术选型**；首版只用稳定 2D 子集。

---

## 7. 建议的 TypeScript 工程约定（不写大量代码）

### 7.1 tsconfig 基线（基于官方模板逐项加严）

```jsonc
{
  "compilerOptions": {
    "target": "ES2020",                 // 与模板一致，兼容较旧 WebView；勿盲目 ES2022+
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "strict": true,
    "strictPropertyInitialization": true, // 模板为 false，建议加严
    "noImplicitOverride": true,
    "noUncheckedIndexedAccess": true,     // 建议开启；如噪音大可暂缓
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "skipLibCheck": true,                 // Phaser 类型文件 8.5MB，必须
    "noEmit": true
  },
  "include": ["src"]
}
```

> 不引入 `@types/phaser`；Phaser 自带类型。`verbatimModuleSyntax`、`exactOptionalPropertyTypes` 等按团队习惯逐步加（⚠️ 与第三方库可能冲突）。

### 7.2 目录划分（建议；Stage 1 只建最小集）

```
E:\班级王朝\
  docs\research\                    # 本预研文档
  src\
    main.ts                         # 仅引导：平台初始化 + 启动 Phaser
    core\                           # 纯 TS 规则层：禁止 import 'phaser'
      state\                        # 世界状态、数值、关系、派系、时间
      time\                         # 日程/课表/考试/回合推进
      events\                       # 事件、条件、效果、随机（可注入 seed）
      save\                         # 存档 schema、序列化、迁移（纯函数）
      content\                      # 内容类型与校验
    game\                           # Phaser 表现层
      main.ts                       # GameConfig
      scenes\                       # Boot / Preload / MainMenu / World / DialogueOverlay ...
      entities\                     # 可复用的显示对象封装
      ui\                           # 游戏内 UI 组件（或桥接 DOM 层）
      systems\                      # 输入、相机、动画、音频等表现适配
      bridge\                       # core <-> Phaser 的事件/状态映射
    platform\                       # 平台适配接口与实现
      storage.ts                    # SaveStorage 接口；Web/Electron/Capacitor 实现由外壳注入
      device.ts                     # 暂停/恢复、返回键、安全区、生命周期
    content\                        # 数据驱动内容（JSON/TS 表）+ schema
  public\assets\                    # 运行时静态资源（地图/图集/音频/字体/JSON）
  tests\                            # 纯 TS 单测（core 优先）
```

**依赖方向（强制）**：`game → core`、`game → platform`；`core` 不得 import `phaser` 或任何 DOM/平台 API；`platform` 接口不能反向依赖 `game`。`core` 只用纯数据与纯函数，便于 Node 端单测与未来替换渲染层。

### 7.3 资源加载约定

- **只允许本地资源**：禁止任何 `https://` 资源 URL、CDN 脚本、在线字体、在线统计。官方教程/示例里常见的 `this.load.setBaseURL('https://helloworld.phaser.io')`、`https://cdn.jsdelivr.net/npm/phaser@4/...` **一律替换为本地路径**（✅ 官方示例确实如此）。
- 静态资源放 `public/assets/**`，用相对路径 `assets/...` 加载；或通过 `import` 让 Vite 处理（模板两种情况都演示）。**禁止以 `/` 开头的绝对路径**（`base: './'` 下会失效）。
- 建 `assets` 清单/加载清单：Preload 场景统一加载并给进度与失败提示；资源键名集中管理（避免拼写错误）。
- 图集：TexturePacker/同类工具导出 JSON+PNG；瓦片地图按 §5 的 Tiled 导出约束。
- 音频：Chromium 双端（Electron/Android WebView）优先 **OGG Vorbis**（⚠️ 待真机验证 Electron 侧与应用内解码）；统一格式可减少体积与加载逻辑。
- 字体：中文界面**打包自托管字体**（选择 SIL OFL 等可再分发许可的字体，做常用字子集），不依赖系统字体与在线字体；Phaser `Text` 走 Canvas 生成纹理，大段中文动态文本建议改为 DOM 层（⚠️ 性能需实测）。
- 像素风：需显式设置 `pixelArt` 相关渲染配置与整数缩放；4.x `roundPixels` 默认已变（见 §3）。

### 7.4 构建与产物（面向 Electron `file://` 与 Capacitor 本地资源）

- `base: './'`：**官方模板已设置**（✅），必须保留，并在 Stage 1 由封装方向验证 Electron `file://` 下资源加载（其他资源 URL 也要相对）。
- 产物只有 `dist/`：Electron 的 `loadFile('dist/index.html')` 与 Capacitor 的 `webDir: 'dist'` 都指向它；**不要**让游戏代码感知运行外壳。
- 若升级到 Vite 7/8：将 `build.target` 显式降到目标 WebView 下限（以封装方向确定的最低 Android WebView 版本为准），并验证 Vite 8 的 Rolldown 配置（`rolldownOptions`）与模板的 `rollupOptions` 差异（✅ Vite 文档变化 / ⚠️ 模板迁移未做）。
- 保留模板的 `manualChunks: { phaser: ['phaser'] }`（可选）与压缩（terser）；`sourcemap` 生产版建议 `hidden`。
- 删遥测：使用 `dev-nolog`/`build-nolog` 或删除 `log.js` 与调用（✅ 模板 README）。
- 不打包 Phaser Editor 产物依赖；不引入需要联网的构建插件。
- 打包产物里的「外部请求」检查：`dist` 中不得出现 `http(s)://` 资源引用（⚠️ 列入 Stage 1 检查）。
- CSP（Electron/WebView 侧）：建议限制为仅本地（`default-src 'self'; connect-src 'none'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'`），需与封装方向联合验证 Phaser 不需要 `unsafe-eval`（⚠️）。

### 7.5 存档与引擎边界（核心约定）

- 存档**只保存纯数据**：不序列化 Phaser 对象、DOM、Class 实例、函数；`Date` 统一 ISO 字符串，`Map/Set` 转数组，随机数保存 seed。
- 存档结构带版本：
  - `schemaVersion`（内容结构版本）、`gameVersion`、`savedAt`、`checksum`（可选）、`data`；
  - 读取时校验 → 不通过则尝试上一份备份 → 再失败给出可读错误与恢复选项。迁移函数按 `schemaVersion` 顺序执行，永不跳过版本。
- 多槽：至少 `auto` + 若干手动槽；写入手动槽前保留一份 `.bak`；自动存档采用「写临时 + 原子替换」（后端适配器实现；Web 端 localStorage/IndexedDB 的原子性需特别处理，⚠️ 与存储方向对接）。
- 何时写档：关键事件后（上课/放学/考试/剧情节点/派系操作）、场景切换前、`visibilitychange`/`pagehide`/Electron 失焦时；Android 后台杀进程前的可靠性需平台适配器与实测（⚠️）。
- 存储后端（由平台注入）：Web/WebView 侧 `localStorage` 或 IndexedDB（**容量与配额**需实测；IndexedDB 异步、容量大，推荐为长期方案）；Electron 侧可由主进程写文件；Capacitor 侧用其偏好/文件 API。**游戏核心只依赖 `SaveStorage` 接口**（`list/read/write/remove`），具体实现属于封装/存储方向。
- 存档与「测试」：core 的存档编解码与迁移函数必须是纯函数，配单测（Stage 1 起）。

### 7.6 Phaser 使用红线（团队约定）

1. 仅使用 Phaser 4 API；不复制 v3 示例；新 API 以 phaser.io/oss/docs 或类型定义为准。
2. 不写自定义 RenderNode/WebGL 管线、不直接调用 WebGL；不使用 `World3D`（本项目用不上）。
3. 首版不使用 `SpriteGPULayer` / `TilemapGPULayer` / 滤镜 / 光照；需在真机验证后按场景逐个启用。
4. 游戏规则只写在 `core/`；场景 `update()` 只做表现与转发意图，避免在渲染循环里做重逻辑与分配对象。
5. 场景职责：`Boot` → `Preload` → `MainMenu` → `World`（地图+角色）→ 通过 `DialogueOverlay` 等叠加层显示对话/菜单；对话数据来自 core。
6. 所有文案/数值从内容表读取，不硬编码在场景里；内容表在构建/测试期校验。
7. 用 `import * as Phaser from 'phaser'`/`import { AUTO, Game } from 'phaser'` 等 ESM 方式；以官方模板为准。
8. 不引入未经评估的第三方插件；若使用 rexUI 等，锁定版本并记录在依赖清单。

---

## 8. 风险与缓解

| # | 风险 | 可能性/影响 | 证据/说明 | 缓解措施 | 验证节点 |
|---|---|---|---|---|---|
| R1 | **Phaser 4 长期维护不确定**（团队收缩到一人；官方称 Phaser 4 可能是无赞助下最后一个大版本） | 中 / 高 | ✅ 官方 History「The end of the road」 | 锁定 4.3.0 + lockfile；不依赖新特性；core 与引擎解耦；保留 MIT 源码自行打补丁的可能；持续关注 GitHub release；把「引擎替换」成本限定在表现层 | 每版本复核；Stage 2 前评审 |
| R2 | **AI/示例产出 Phaser 3 代码**，在 4.x 上跑不通或行为错 | 高 / 中 | ✅ 官方 README 明说模型更熟 v3 | 安装官方 33 个 skills 与 docs MCP（开发期）；建立 v3 禁用 API 清单与评审检查；`tsc --noEmit` 门禁；只从官方 4.x 文档/示例复制；锁定版本 | Stage 1 起每次 PR |
| R3 | **Android WebView 兼容/性能不达标**（WebGL 1 可用性、旧 WebView、低端机帧率、上下文丢失、音频解锁） | 中 / 高 | ✅ WebGL1 与回退机制；⚠️ 无真机数据 | 首版只用标准 TilemapLayer+Sprite/Text；限制 DPR；图集化；显式 `build.target`；真机矩阵测试；切后台/丢上下文恢复预案；Canvas 兜底仅作最后手段 | Stage 1 真机验收（硬性） |
| R4 | **对话/UI 工作量大**，Phaser 无 UI 框架 | 高 / 中 | ✅ 能力清单 | 重文本 UI 用 DOM 叠加层；先做最小对话系统（文本+选项+条件+效果）；复用组件；尽早做一份完整对话/菜单样板 | Stage 1 UI 骨架 |
| R5 | **存档损坏/版本迁移出错**，丢档 | 中 / 高 | ✅ 无内置存档 | 版本化 schema、迁移测试、备份槽、校验、原子写、仅在安全时机写；真机测试切后台/杀进程场景 | Stage 1 存档原型 + 测试 |
| R6 | **离线被破坏**：模板遥测、CDN/字体外链、示例远程资源 | 中 / 中 | ✅ 模板 log.js；官方示例使用远程资源 | 用 `*-nolog` 或删 `log.js`；资源全部本地；CSP；构建检查 `dist` 无外链；断网全流程测试 | Stage 1 离线验收 |
| R7 | **许可混淆**（误用 Phaser AE 或素材） | 低 / 中 | ✅ MIT vs PolyForm Shield | 依赖白名单仅 `phaser`（MIT）；不使用 Phaser AE/Game Agent 产物；字体/音频/瓦片/地图资源逐一记录许可；随游戏附 MIT 声明 | Stage 1 许可清单 |
| R8 | **版本组合漂移**：模板 pin 4.0.0/Vite 6/TS 5.7，最新为 4.3.0/Vite 8/TS 7.1 | 中 / 中 | ✅ 本次抓取 | 明确锁版本并记录于 README/文档；升级走「先测试后升级」；Vite 8/TS 7 暂缓；模板 `rollupOptions` 与 Vite 8 `rolldownOptions` 差异先处理 | Stage 1 环境锁定 |
| R9 | **第三方插件/中间件对 v4 适配不足**（如部分 UI/寻路插件） | 中 / 中 | ✅ rexUI 已有 v4 版；⚠️ 其他未核实 | UI 尽量自研或只用已确认的 rexUI；寻路自研 A*；每个插件登记版本与许可；不引入冷门插件 | 引入前单独评估 |
| R10 | **范围蔓延**（3D、GPU 层、滤镜、复杂动画）拖慢 MVP | 中 / 中 | — | 首版只做 2D 校园模拟最小闭环；新特性用「是否服务核心玩法」评审；Stage 0/1 明确不做清单 | 每阶段评审 |
| R11 | **缺少量化性能基线**（Stage 0 未运行任何构建/真机） | 高 / 中 | ✅ 本阶段边界 | 把「真机 FPS/内存/加载时间/首屏」列为 Stage 1 验收数据；记录测试机型与 WebView 版本 | Stage 1 |
| R12 | **中文字体/排版与文本性能** | 中 / 中 | ⚠️ 推断：Canvas Text 生成纹理对大量动态中文有成本 | 自托管 OFL 字体 + 子集；动态长文用 DOM；固定短文本用 Text/BitmapText；实测后定方案 | Stage 1 文本压力测试 |
| R13 | 模板与真实启动器的差异（Electron file://、Capacitor 本地 scheme 的路径/相对 base） | 中 / 中 | ✅ Vite `base:'./'`；⚠️ 实测待封装方向 | 产物 base 相对；与封装方向共同真机/真机安装测试；不要使用以 `/` 开头的资源路径；不假设 `window.location.origin` | Stage 1 联调 |

---

## 9. 未验证事项与 Stage 1 验证清单

以下事项**本次均未执行**（遵守「只研究、不安装、不构建」边界），需在 Stage 1 用最小实验验证：

1. 安装锁定版本后的实际 `tsc --noEmit` 与 `vite build` 是否通过（尤其 TS 6.0.3 + Phaser 4.3.0 + Vite 6.3.1/8.x）。
2. 官方模板升到 `phaser 4.3.0` 后是否仍正常工作（模板钉 4.0.0）；Vite 8 的构建配置迁移。
3. 原生真机（Android，至少一台低端）上的 WebGL 1 可用率、FPS、内存、首屏/切换时间、上下文丢失恢复、音频手势解锁、安全区与返回键。
4. Electron `file://`（或自定义协议）加载 `dist/index.html`（`base:'./'`）下 Phaser 资源、字体、音频是否全部正常。
5. 中文字体子集与 Phaser Text 性能；DOM 叠加层与 Phaser 画布的坐标/缩放对齐（屏幕适配策略）。
6. rexUI（phaser4-rex-plugins 4.2.0）若选用时的兼容性与体积；navmesh 插件的取舍。
7. 断网环境全流程（DevTools Network 无任何请求）与 `dist` 外链扫描。
8. 产物体积：安装包（Electron）与 APK（Capacitor）的真实大小（由封装方向给出）。
9. 若 Phaser 4 出现阻塞性问题的备选：Phaser 3.90.0 回退成本（预计低，因为核心逻辑不依赖引擎；但 3.90 不再修复，需谨慎）。
10. 字体/音频/地图/图集等第三方资源的可再分发许可。

---

## 10. 官方来源链接（核查日期均为 2026-12-26）

**Phaser 官方**
- Phaser 4.3.0 发布说明与下载：https://phaser.io/download/release/v4.3.0 、https://phaser.io/download/release/v4.3.0/changelog
- 4.3.0 发布新闻（"Arrakis"）：https://phaser.io/news/2026/12/phaser-v4-3-0-arrakis-released
- Phaser 3 下载页（3.90.0 为最新）：https://phaser.io/download/phaser3
- History of Phaser（3.90 很可能是最后一版；团队收缩与「最后一个大版本」段落）：https://phaser.io/oss/history
- v3 → v4 迁移指南：https://phaser.io/download/release/v4.0.0/changelog/migration-guide
- Phaser 4 渲染器专文：https://phaser.io/news/2026/04/phaser-4-renderer-faster-cleaner-and-built-for-modern-games
- Phaser 4 vs Phaser AE（定位与许可区别）：https://phaser.io/news/2026/07/no-you-didn-t-miss-a-3d-update
- 开源版首页与许可：https://phaser.io/phaser4 ；Phaser AE 许可：https://phaser.io/polyform-shield-license
- GitHub 仓库与 README（体积、TS 说明、agent skills、变更）：https://github.com/phaserjs/phaser
- 项目模板列表：https://phaser.io/oss/docs/phaser/getting-started/project-templates
- 官方 Vite + TS 模板：https://github.com/phaserjs/template-vite-ts （README、package.json、vite/config.prod.mjs、tsconfig.json、index.html 本次均抓取核对）
- 文档：What is Phaser? https://phaser.io/oss/docs/phaser/getting-started/what-is-phaser ；Working with Phaser https://phaser.io/oss/docs/phaser/getting-started/set-up-dev-environment ；Input https://phaser.io/oss/docs/phaser/concepts/input ；Tilemaps https://phaser.io/oss/docs/phaser/concepts/tilemaps
- Phaser 4.3.0 类型定义（本次只读检查）：https://raw.githubusercontent.com/phaserjs/phaser/v4.3.0/types/phaser.d.ts
- 移动端 GPU 层旧问题（Beta 5，已关闭）：https://github.com/phaserjs/phaser/issues/7022

**构建与对比对象**
- Vite 构建文档（`base:'./'`、默认浏览器目标、Vite 8）：https://vite.dev/guide/build.html
- PixiJS FAQ（「PixiJS 不是游戏引擎」）：https://pixijs.com/faq
- Godot 4.8-stable 发布：https://github.com/godotengine/godot/releases/tag/4.8-stable （GitHub API 确认发布时间 2026-12-10）
- Cocos 更新页（3.8.8，2025-12-16）：https://www.cocos.com/en/update ；COCOS 4 开源新闻稿（2026-01）：https://en.yna.co.kr/view/RPR20260105005900353
- Unity 6.7 LTS 官方博客：https://unity.com/cn/blog/unity-6.7-lts-is-now-available

**npm registry（只读查询，2026-12-26）**
- https://registry.npmjs.org/phaser （`dist-tags`、`time`、`license`、`types` 等）
- `phaser4-rex-plugins` 4.2.0（MIT，rexUI 的 Phaser 4 版本）
- `typescript`（latest 7.1.2）、`vite`（latest 8.4.6）、`pixi.js`（latest 8.24.0）

---

## 11. 本次只读核查记录（可复现）

执行的命令均为只读查询，未安装/未初始化/未构建（已清理临时下载文件）：

```text
npm view phaser dist-tags --json
npm view phaser version
npm view phaser@4.3.0 version time.modified main module types exports peerDependencies dependencies --json
npm view phaser@4.3.0 license repository homepage --json
npm view phaser@4.3.0 devDependencies.typescript devDependencies.vite
npm view phaser time --json        # 过滤 3.8x/3.9x/4.x 的发布序列
npm view "phaser@>=3.80.0 <4" version --json
npm view typescript dist-tags --json ; npm view vite dist-tags --json
npm view phaser4-rex-plugins version time.modified description license
npm view pixi.js dist-tags --json ; npm view pixi.js time --json
node -v ; npm -v
curl -sL https://raw.githubusercontent.com/phaserjs/phaser/v4.3.0/types/phaser.d.ts  # 8,479,532 bytes；546 个 class
  grep -i "findPath" → 无匹配；grep -i "localStorage|indexedDB" → 仅 Device.localStorage 能力标志
curl …/template-vite-ts/main/{README.md,package.json,tsconfig.json,index.html,vite/config.prod.mjs,src/game/main.ts}
```

另抓取 Phaser 官网新闻/历史/文档/模板、Vite 文档、PixiJS FAQ、Godot/Unity/Cocos 官方页面（链接见 §10）。

> 本文件是本方向的唯一产出；未创建任何源码、未生成 `package.json`/`node_modules`、未执行构建。其余方向（Electron/Capacitor/离线存档/环境检查）的结论以对应文档为准，本文件仅在必要处引用。
