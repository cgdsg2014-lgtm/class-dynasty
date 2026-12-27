# Stage 1-A 交付与验证报告

| 项目 | 内容 |
|---|---|
| 阶段 | Stage 1-A：Web 最小垂直切片 + 纯 TypeScript 存档内核 |
| 完成时间 | 2026-12-26（Asia/Hong_Kong） |
| 工作区 | `E:\班级王朝` |
| 范围 | 仅 Web；不含 Electron、Capacitor、Android Studio/SDK、Git 或任何系统软件安装；不含正式剧情/角色/地图/玩法 |
| 结论 | 构建、类型检查、29 项单测、边界检查、离线产物检查与 Chrome 无头浏览器端到端冒烟均通过 |
| 状态 | 已完成本阶段；**等待用户确认，未进入 Stage 1-B 或 Stage 2** |

![Stage 1-A 占位演示](assets/stage1a-demo.png)

> 截图为 Chrome headless 1440×1000 实际渲染结果；地图、角色、数值、事件均为占位内容。

---

## 1. 本阶段实现了什么

1. **纯 TypeScript 存档内核**（`src/core/save/`）
   - JSON 信封：`magic / formatVersion / schemaVersion / seq / savedAt / checksum / payload`；
   - 稳定序列化（键排序）+ CRC32 校验和（防意外损坏，不防篡改）；
   - 代数式存储：`seq` 单调递增，每槽保留最近 3 代；
   - 读取时从最新代向旧代回退：JSON 损坏、校验和不符、结构非法、缺迁移、读取抛错都会跳过并记录原因；
   - `schemaVersion` 迁移链（实现 v0 → v1 示例；禁止跳级、拒绝高于当前版本的存档）；
   - 槽位：`auto`（日终自动存档）、`manual-1`（手动存档）；槽位名严格校验；
   - 导出最新可用存档为 JSON 文本；导入时校验、迁移、作为新代写入。
2. **纯 TypeScript 规则层**（`src/core/`）
   - 占位状态：天数、时段（上午/下午/放学后）、精力、知识、2 个 NPC 关系值、待处理事件、已见事件；
   - 时段推进：第 1 天进入下午时出现 1 个二选一占位事件；事件未处理不能推进；日终恢复 10 点精力；
   - 事件抉择：按数据应用数值/关系变化（0..100 截断），清除待处理事件并记录已见；
   - 所有规则函数不修改入参；错误通过返回值返回，不抛异常。
3. **Web 演示**
   - Phaser 4.3.0 占位场景（操场/教学楼/公告栏/2 个 NPC/玩家），WASD/方向键/点击移动；
   - 靠近公告栏按 E 或点击公告栏触发交互（DOM toast 反馈）；
   - DOM 侧栏：天数/时段/属性/关系、事件与选项、手动存档、读手动档/读自动档、导出/导入、新游戏、日志；
   - 页面启动时自动读取自动档；事件未处理时禁用「下一时段」。
4. **平台适配**
   - `src/platform/web/indexed-db-storage.ts`：IndexedDB 实现 `SaveStorage`（key = `[slot, seq]`，单事务写入/删除，单事务读取列表）；
   - `src/core` 不依赖 IndexedDB/Phaser/DOM/Node（由 `npm run check:boundary` 强制检查）。
5. **验证工具**
   - `scripts/check-core-boundary.mjs`：core 边界检查；
   - `scripts/check-offline.mjs`：自有源码与 `dist/` 自资源无 `http(s)` 引用 + 生产 CSP 已注入；
   - Vitest 单测 29 项（规则 12、存档 17）；
   - 一次性 Chrome headless + CDP 冒烟（真实浏览器、真实 IndexedDB、真实下载与导入；脚本未纳入仓库）。

---

## 2. 依赖变化

安装前工作区**没有** `package.json`/`node_modules`；本阶段新增：

| 类型 | 包 | 版本 | 用途 |
|---|---|---|---|
| 运行时 | `phaser` | **4.3.0** | Phaser 占位场景 |
| 开发 | `typescript` | **6.0.3** | 类型检查 |
| 开发 | `vite` | **6.4.6** | 开发/构建 |
| 开发 | `vitest` | **5.1.2** | 单测（peer `vite ^6.4.0`，与 6.4.6 匹配） |

- 安装命令：`npm install --no-audit --no-fund`（仅项目本地）；`npm ci` 验证可复现安装。
- 安装结果：**added 36 packages**；顶层 `node_modules` 目录 30 个；`package-lock.json` 约 46 KB。
- **未安装**：全局包、@types/node、jsdom、idb、fast-check、测试覆盖率工具、Electron、Capacitor、Android Studio、SDK、Git。无超出报告范围的新增依赖。
- 类型检查在无 `@types/node` 下通过；测试仅使用 Vitest 自带类型。
- 观察项：npm 11.21.3 提示 `esbuild@0.25.12` 的 postinstall 未在 `allowScripts` 白名单中；构建、测试、类型检查均正常，未执行任何全局或系统级 script 审批。
- 观察项：Windows 下若 `dev`/`preview` 正在运行，`npm ci` 会因 `@esbuild/win32-x64/esbuild.exe` 被占用而失败；先停止 dev server 再执行即可（本次已复现并验证）。

---

## 3. 实际构建与测试结果

执行环境：Windows 11（10.0.26340）x64，Node v24.23.0，npm 11.21.3。以下均为本轮**真实执行**输出摘要：

### 3.1 依赖安装

```text
npm ci --no-audit --no-fund
added 36 packages in 4s
（npm warn：esbuild postinstall 未在 allowScripts 白名单；不影响构建）
```

### 3.2 完整验证（`npm run verify`）

| 检查 | 命令 | 结果 |
|---|---|---|
| 类型检查 | `tsc --noEmit` | ✅ 0 错误 |
| 单元测试 | `vitest run` | ✅ **29 passed**：`tests/rules.test.ts` 12 项、`tests/save.test.ts` 17 项（约 186 ms） |
| core 边界 | `node scripts/check-core-boundary.mjs` | ✅ 7 个 core 文件均为纯 TS；无 Phaser/DOM/Node/平台 import |
| 生产构建 | `vite build`（6.4.6） | ✅ 15 modules；`dist/index.html` 3.54 kB，CSS 3.20 kB，自有 JS 21.44 kB，Phaser vendor JS 1,950.81 kB（gzip 440.96 kB） |
| 离线产物 | `node scripts/check-offline.mjs` | ✅ 扫描 14 个源文件、3 个 dist 自有资源；无 `http(s)` 引用；生产 CSP 已注入 |

### 3.3 单测覆盖（29 项）

- 存档（17 项）：CRC32 标准向量；稳定序列化与键顺序无关；信封往返；篡改校验和检测；非法 JSON/magic/formatVersion；保存/读取往返与 seq 递增；每槽 3 代轮转且槽位隔离；最新代 JSON 损坏回退；校验和不符回退；全部损坏返回失败与逐代原因；某代读取抛错回退；某代记录消失回退；写入中断不破坏旧代；空槽位/非法槽位/非法状态/越界数值拒绝；v0→v1 迁移；拒绝未来版本；非法迁移输入；导出→导入跨槽位往返；损坏/非法导入不改变已有存档；无存档导出失败。
- 规则（12 项）：初始状态与合法性；非法状态拒绝（天数/数值/未知事件/空 NPC/重复 NPC/版本）；上午→下午触发事件且不改原状态；待处理事件时禁止推进；完整一天流程与日终耐力恢复；事件仅第 1 天出现；无事件/非法选项/重复结算拒绝；两个选项的效果；0..100 截断；已见事件拒绝重复结算。

### 3.4 Chrome headless 端到端冒烟（真实浏览器）

方式：`npm run preview` + Chrome headless (`--headless=new`)，通过 CDP 驱动页面、点击真实按钮、读取 DOM；使用真实 IndexedDB 与真实文件下载/导入。窗口 1440×1000。

| 步骤 | 断言 | 结果 |
|---|---|---|
| 首次打开 | `#boot-status` = 「Phaser 场景已就绪」；存在 960×540 canvas；第 1 天 上午；精力 70 / 知识 10 | ✅ |
| 下一时段 | 进入下午；出现「占位事件：值日安排」；「下一时段」按钮禁用 | ✅ |
| 选择「留下帮忙」 | 知识 13、精力 65、同学A 关系 58、同学B 关系 50；按钮恢复可用 | ✅ |
| 走完第 1 天 | 放学后 → 第 2 天上午；精力 75；日志出现「自动存档成功（第 1 代）」 | ✅ |
| 手动存档 | 日志出现「手动存档成功（第 1 代）」 | ✅ |
| 刷新页面 | 自动读取自动档：第 2 天、知识 13、精力 75 | ✅ |
| 读手动档 | 日志出现「读取手动档（第 1 代）」 | ✅ |
| 导出自动档 | 真实下载 `class-dynasty-auto-1.json`（428 字节，magic/schema/seq 正确） | ✅ |
| 新游戏 → 导入刚导出的文件 | 日志「导入成功，已写入自动档第 2 代」；状态恢复为第 2 天、知识 13、精力 75 | ✅ |
| 网络审计 | 共 **18 个请求，全部为 `http://127.0.0.1:4173/` 本地资源；外部请求 0** | ✅ |
| 控制台 | 0 错误（修复了 favicon 404 后复测） | ✅ |

**交互点验证**（另一轮 CDP 冒烟）：按 canvas 实际显示尺寸换算点击公告栏（游戏坐标 760,250），页面 toast 显示「公告栏（占位）：第 1 天下午会出现占位事件…」→ 说明 Phaser 指针 → `campus:interact` → DOM 回调链路工作。

> 说明：冒烟脚本为一次性验证脚本，位于系统临时目录，**未纳入仓库**；仓库内可复现的自动化检查为 `npm run verify`。

---

## 4. 验收对照（对照 `docs/TECHNICAL_RESEARCH.md` §11 Stage 1）

| 验收项 | 状态 | 说明 |
|---|---|---|
| 干净环境 `npm ci` 成功 | ✅ | 已执行（先停 dev server） |
| `npm run build` 退出码 0；`tsc --noEmit` 0 错误 | ✅ | 见 §3.2 |
| 生产构建可玩回路：开始 → 1 天 → 事件 → 日终 → 存档 → 刷新 → 读档 | ⚠️ 基本达成 | 回路由按钮驱动并已验证；**没有独立主菜单场景**，打开即进入占位场景（需要时后续补） |
| 断网下完整流程；`dist/` 无 `http(s)` 运行时资源引用 | ⚠️ 部分 | `dist` 扫描通过；浏览器审计外部请求 0；**未做操作系统级断网/抓包测试**（Web 预览仍需 localhost 提供静态文件） |
| 单测覆盖规则/事件/存档/迁移/回退/轮转/导入导出 | ✅ | 29 项通过 |
| core 无 phaser/DOM/Node import（grep 检查） | ✅ | `check:boundary` |
| 存档信封与迁移规则写入文档；README | ✅ | 本报告 §1、README、代码注释 |
| 未引入联网/遥测/分析依赖；依赖最小化 | ✅ | 仅 4 个直接依赖；18 个请求均为本地 |

**本阶段明确未做（不在 Stage 1-A 范围）**：
- 独立主菜单/Boot 场景、音效与音乐、正式美术与内容；
- 自托管中文字体与字体子集（当前使用系统字体栈，零网络）；
- 多手动槽（当前 1 个）、槽位选择 UI、导出任意槽位（当前仅自动档）；
- Electron / Capacitor / Android / Windows 封装与签名；
- 性能基准（首屏、FPS、内存）与真机/移动端视口验证。

---

## 5. 尚未验证 / 已知风险

1. **未验证真实移动设备/触摸操作**：仅在桌面 Chrome headless 1440×1000 验证；响应式 CSS 已写但未在窄屏/触摸设备测试。
2. **未做 OS 级断网与抓包**：请求审计显示零外部请求，但 Web 预览依赖本机 4173 端口；最终「完全离线」仍需在 Electron/Android 封装阶段验证（Stage 2）。
3. **仅 Chrome 系**：未验证 Firefox/Safari/WebKit；Phaser 4 的 WebGL/Canvas 在目标 Android WebView 的性能未知。
4. **IndexedDB 是当前唯一存储**：浏览器禁用 IndexedDB/隐私模式下的降级未实现；Electron/Android 的真实文件存储适配未做（后续阶段）。
5. **损坏回退与迁移**：单测覆盖充分，但未在真实浏览器中通过篡改 IndexedDB 验证回退；v0 迁移只在 core 单测验证，未在 UI 中演练。
6. **文件选择器**：导入通过 `DataTransfer` 构造 `File` 并触发真实 `change` 事件验证；未手工点开系统文件选择框。
7. **npm postinstall 提示**：`esbuild` 的 postinstall 未在 `allowScripts` 白名单；构建/测试正常，但若未来 npm 策略收紧可能需要处理。
8. **非 ASCII 路径**：`E:\班级王朝` 下 Vite/tsc/Vitest/脚本正常；Electron/Android 构建期的路径兼容性（Stage 0 R9）仍未验证。
9. **无正式设计文档**：占位事件/数值/角色均为技术验证；正式内容需用户提供设计后再替换。

---

## 6. 主要文件路径

| 路径 | 说明 |
|---|---|
| `package.json` / `package-lock.json` | 依赖与脚本（4 个直接依赖） |
| `index.html` | 演示页面 |
| `src/core/state.ts` | 状态模型、占位初始值、结构校验 |
| `src/core/rules.ts` | 时段推进与事件抉择（纯函数） |
| `src/core/events.ts` | 占位事件数据 |
| `src/core/save/crc32.ts` | CRC32 |
| `src/core/save/envelope.ts` | 信封、稳定序列化、校验和、迁移 |
| `src/core/save/storage.ts` | `SaveStorage` 接口 |
| `src/core/save/repository.ts` | 存档仓库（轮转/回退/导入导出） |
| `src/platform/web/indexed-db-storage.ts` | IndexedDB 适配器 |
| `src/game/CampusScene.ts`、`src/game/create-game.ts` | Phaser 占位场景 |
| `src/ui/app.ts` | DOM 控制器 |
| `src/main.ts`、`src/style.css` | 引导与样式 |
| `tests/save.test.ts`、`tests/rules.test.ts`、`tests/memory-storage.ts` | 单测与测试存储 |
| `scripts/check-core-boundary.mjs`、`scripts/check-offline.mjs` | 边界/离线检查 |
| `README.md` | 运行说明 |
| `docs/assets/stage1a-demo.png` | 实际渲染截图 |
| `docs/TECHNICAL_RESEARCH.md` | Stage 0 报告（未改动） |

---

## 7. 建议的下一步（**等待用户确认，不自动执行**）

- 若继续 Web 方向：Stage 1-B 可补「独立主菜单、自托管字体、真实浏览器损坏/迁移演练、移动端视口测试」；
- 若优先验证封装：进入 Stage 2（Electron + Capacitor，安装 Android Studio/SDK 需另行批准）；
- 正式游戏内容（剧情/角色/地图/完整玩法）仍需用户提供或确认设计文档后再做。

本阶段到此停止，等待确认。
