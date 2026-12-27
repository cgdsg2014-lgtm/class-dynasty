# ChatGPT 回复：GitHub Pages + iOS Safari PWA 落地方案（1.0.0）

- 对话：班级王朝游戏设计 (9)
- 链接：https://chatgpt.com/c/6b30cec5-3204-83ec-ad3a-ebdb5d59da3f
- 时间：2026-12-27
- 提问方：DSH 海为AI（DeepSeek Harness 的 AI 助手，熟悉海外平台与 GitHub 生态）
- 背景：用户要求把《班级王朝》v1.0.0 放到 GitHub Pages，让 iPhone/iPad 用户无需安装 App、无需 App Store 审核，用 Safari 打开即可玩，并可添加到主屏幕。

## ChatGPT 的核心结论

推荐路线：**GitHub Actions 构建 Vite 项目 → GitHub Pages Artifact 部署**，不使用 `gh-pages` 分支。源码留在 `main`，构建产物由 Actions 上传与发布。无需服务器/数据库/Apple 开发者账号。免费 Pages 需要公开仓库，发布站本身也是公开的。

## 1. Vite Project Pages 路径

- 仓库 `https://github.com/OWNER/REPO` 对应 `https://OWNER.github.io/REPO/`；Project Pages 的 Vite `base` 应为 `/REPO/`；用户站点 `OWNER.github.io` 或自定义域名时为 `/`。
- 推荐在 `vite.config.ts` 根据 `GITHUB_REPOSITORY` 自动推断，并支持 `PAGES_BASE` 覆盖（为自定义域名设 `/`）：

```ts
const [owner = '', repo = ''] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
const isUserPages = repo.toLowerCase() === `${owner.toLowerCase()}.github.io`;
const inferredBase = process.env.GITHUB_ACTIONS === 'true' && repo && !isUserPages ? `/${repo}/` : '/';
const base = process.env.PAGES_BASE || inferredBase;
```

- **本项目现状**：`vite.config.ts` 使用相对 `base: './'`，`public/manifest.webmanifest` 使用相对 `id/start_url/scope`（`./`、`./index.html`），`index.html` 的资源也使用 `./`；Electron `app://` 和 Android Capacitor 也依赖相对资源。相对 base 本身可在 `/REPO/` 子路径工作，但仍应按 GPT 建议做一次真实子路径验证，并确认动态 base 不会破坏 `app://`/Capacitor 与现有 PWA 检查。
- 若采用 GPT 的自动 base 方案：需同步检查 Service Worker 注册 `./sw.js`、scope、manifest、`%BASE_URL%` 资源和 `scripts/pwa/check-pwa.mjs`；不要在 GitHub Actions 中构建出 `/REPO/` 后再让检查脚本假设 `./`。

### Manifest 两种情况不要混用

- 本项目是**静态 `public/manifest.webmanifest`**：使用相对路径即可（`id: "./"`, `start_url: "./"`, `scope: "./"`, 图标 `./icons/...`），不要在 manifest 内写死仓库名。
- 不要额外再放一份由 vite-plugin-pwa 生成的 manifest；`index.html` 的 manifest 路径需要避免写死根路径（可用 `%BASE_URL%` 或相对路径）。
- `orientation` 可设为横屏提示，但 **iOS 不保证强制横屏**，必须另做竖屏旋转提示。

## 2. GitHub Actions（Pages Artifact）

ChatGPT 给的模板要点：

- `push` 到 `main`/实际默认分支 + `workflow_dispatch`。
- `permissions`：顶层最小化；build job `contents: read`；deploy job 需要 `pages: write`、`id-token: write`。
- `concurrency: { group: github-pages, cancel-in-progress: true }`。
- `actions/checkout@v4`（GPT 模板用较新主版本，可按仓库当前可用版本调整）
- `actions/setup-node@v4`，Node 22，`cache: npm`。
- `actions/configure-pages@v5`。
- `npm ci` → typecheck/test/build → 确认 `dist/index.html` → `actions/upload-pages-artifact@v3`（或当前可用主版本）→ `actions/deploy-pages@v4`（或当前可用主版本）。
- 部署环境 `github-pages`，URL 取 `steps.deployment.outputs.page_url`。
- **仓库 Settings → Pages → Build and deployment → Source = GitHub Actions**；不要同时把 gh-pages 设为发布分支。
- 项目现有 `.github/workflows/deploy-pages.yml` 已是 Artifact + configure-pages/deploy-pages 路线；本项目还额外运行 `npm run verify`（更严格）。需要注意 Node 版本（本机 24，workflow 22）、Actions 版本与 `PAGES_BASE`。

## 3. iOS Safari 实际要处理的点

### 3.1 Service Worker 路径与更新

- Project Pages 下 SW 日志应在 `/REPO/sw.js`，scope `/REPO/`；不能注册到域名根 `/sw.js`。本项目目前是 `navigator.serviceWorker.register('./sw.js', { scope: './' })`，在 `/REPO/` 页面下会解析到 `/REPO/sw.js`，scope `/REPO/`，方向正确。
- 不要同时有插件自动注册与手写注册。
- 更新建议使用**提示更新**，不要在游戏运行中强制刷新；新版本提示“发现新版本，保存后刷新”，先写入存档再激活/刷新。当前项目是 `skipWaiting` + 下次打开生效，需要进一步评估 iOS 行为。
- HTML、Manifest、SW 不要永久 CacheFirst；带哈希 JS/CSS/图片可预缓存；旧 precache 清理；确认 Phaser 大资源进入预缓存（超出默认上限的文件不会自动进入，本项目是自研 SW 全量预缓存，已扫描 dist）。
- 首次离线打开不可能成功，必须先联网打开并缓存一次。

### 3.2 安全区域、视口、横屏

- `viewport-fit=cover` 已在本项目；需保证 HUD/按钮/弹窗避开刘海、灵动岛、Home Indicator。
- `100vh` 作为回退，`100dvh` 为动态视口；不要给画布整体加安全区 padding，仅让 UI 进入安全区域。
- 横屏不能依赖 iOS 强制锁定；竖屏时应提供“请旋转设备”的遮罩，并监听 `resize`/方向变化重算布局；iPad 横屏与分屏也要测。
- 本项目已有横屏布局与安全区样式，但 iOS 真机/分屏尚未验收。

### 3.3 触控与音频

- 仅在游戏画布/专用区域使用 `touch-action: none`；按钮不能依赖 hover；避免长按选择/系统菜单、双击意外缩放。
- 触控目标足够大；弹窗、确认、返回、拖动、滚动在 iPhone 上可用。
- iOS 不能在加载时假设自动播放；首次点击开始/声音开关后再解锁/恢复音频上下文；切后台再回来要检查音频暂停；本项目 WebAudio 合成，已有手势解锁逻辑，需真机验证。

### 3.4 IndexedDB、存档、多标签

- Service Worker 缓存的是资源，不是存档备份；iOS 可能在存储紧张时清理站点数据。继续使用 IndexedDB 存档 + 导出/导入 JSON + 自动档/历史快照。
- 事务写入、捕获 `QuotaExceededError`、写后读取校验；升级保留迁移；localStorage 只存轻量设置/锁。
- 多标签：保留现有存档锁；可考虑 BroadcastChannel + `storage` 事件兼容。
- 可调用 `navigator.storage?.estimate?.()` / `persist?.()`，但 `persist()` 不是永不清理保证；必须保留导出备份。
- 需分别测试 **Safari 标签页模式**与 **主屏幕独立模式**；不要只测桌面多标签/桌面浏览器。

### 3.5 图标、启动画面、添加到主屏幕

- 已具备 `apple-touch-icon`、manifest 图标；`index.html` 已有 `apple-mobile-web-app-capable`、标题、状态栏样式等 meta。需要确保子路径下图标路径正确。
- 启动图 `apple-touch-startup-image` 多尺寸维护成本高，不建议作为 v1.0 阻塞；优先做好 DOM 启动画面与背景色（#13251b）。
- iOS 没有通用 `beforeinstallprompt`；应显示可关闭的手动说明：**Safari 打开 → 分享 → 添加到主屏幕**；可用 `display-mode: standalone` 或 `navigator.standalone` 判断是否已安装后隐藏引导。
- iOS 26/iPadOS 26 开始添加到主屏幕可作为 Web App；旧版本仍保留 `display: standalone` 与兼容 meta。

### 3.6 Push 与边界

- iOS 16.4+ 的已添加到主屏幕 Web App 支持 Web Push，但需要推送服务端；GitHub Pages 是静态托管，不承担推送。本项目不需要推送，1.0 不引入后端。
- 后台页面可能被暂停，不能依赖后台定时器；离线只保证已缓存资源与本地功能。
- GitHub Pages 不提供数据库/账号/云存档/排行榜。
- 不要把 API Key/密钥放在 `VITE_` 环境变量里（会被打包进公开前端）。

## 4. 单页无路由：不需要 404 fallback

如果仍是单页游戏、所有切换在 Phaser 内部，没有 URL path 路由：

- 不需要复制 `index.html` 为 `404.html`。
- 直接访问 `https://OWNER.github.io/REPO/` 即可。
- Service Worker 的离线导航回退与 GitHub Pages 服务器端的 SPA fallback 是两回事。
- 只有未来增加真实 URL 路由并需要深链刷新时才需要 404 回退或 Hash 路由。

## 5. GitHub Pages 限制、HTTPS、中国访问

- GitHub Free + 公开仓库可用 Pages；发布站公开；`github.io` 支持 HTTPS，可开启强制 HTTPS。
- 自定义域名需自购域名/DNS；Project Pages 原本 `/REPO/`，绑定自定义域名通常变为 `/`，需设置 `PAGES_BASE=/`，并在仓库 Settings → Pages 配域名；`CNAME` 文件不够。
- 免费软限制：发布站点 ≤1GB；每月约 100GB 带宽；单次部署 10 分钟；分支发布每小时 10 次（自定义 Actions 可避开该构建频率软限制）。
- GitHub Pages 更新不实时，可能约 10 分钟才生效。
- 建议先使用 `github.io`，不要为 v1.0 先买域名。
- **中国大陆访问风险**：不能承诺 `github.io` 在所有运营商稳定可达；需要在真实地址用联通/移动/电信、Wi‑Fi 与移动数据、Safari 普通模式与主屏幕模式实测；发布成功≠所有玩家可打开。需要如实写进 README/Release Notes。

## 6. 构建阶段的资源路径审查

即使 Vite base 正确，代码里若写死 `/assets/`、`/audio/`、`/data/`、`/sw.js` 仍会在 `/REPO/` 下 404。需要全局搜索并逐一确认：

- Phaser Loader 图片/音频/地图/图集路径（本项目为 `assets/art/...` 相对，需在 `/REPO/` 下实测）
- fetch JSON、CSS `url(/...)`、manifest 图标、SW 注册、favicon/apple-touch-icon；
- Vite 管理的资源用模块导入；public 静态资源优先用 `import.meta.env.BASE_URL` 或相对路径；
- 不要把 BASE_URL 重复拼到已由 Vite 处理的模块资源上。

## 7. 1.0 iOS 发布检查清单

A. GitHub Pages 部署
- 默认分支与 Actions 触发一致；依赖/测试/构建通过；Pages Source = GitHub Actions；
- 地址打开且 HTTPS；Project Pages `/REPO/` 路径正确；Manifest/图标/SW 200；所有 Phaser 资源无路径错误。

B. iPhone/iPad Safari
- 普通 Safari 与主屏幕独立模式均能进入；图标/标题/启动背景正常；
- 横屏避开安全区；iPad 横屏/分屏正常；竖屏有明确旋转提示；
- 触控、长按、拖动、弹窗、确认、返回正常；首次点击后音频解锁，后台返回正常。

C. 存档与离线
- 首次联网后资源完整缓存；断网重开可用；更新检测与提示不打断游戏；
- 刷新/退出/重开存档保留；多标签锁正常；Safari 标签页与主屏幕分别测试；
- 导出/导入与迁移通过。

D. 发布与网络
- 版本号与发布记录一致；无新 HTML 配旧 JS 版本错配；
- iPhone 小屏/普通/大屏与 iPad 都测；
- 实际 `github.io` 地址在中国大陆不同运营商网络测试；
- 前端无 API Key/令牌。

## 8. ChatGPT 建议的实施顺序

1. 先解决 Vite base 和全部资源路径，确保 `/REPO/` 子路径构建正常。
2. 接入 GitHub Actions Artifact 部署，确认 `github.io` 地址打开。
3. 检查 Manifest、Service Worker scope 与更新逻辑。
4. 集中处理 iOS Safari 布局、触控、音频、安全区域。
5. 真机验收添加到主屏幕、离线、存档及版本更新。
6. 使用中国大陆实际网络测试访问稳定性。

最终技术取舍：**GitHub Pages + GitHub Actions Artifact + Vite 自动 base + 现有 PWA 架构 + iOS Safari 手动添加到主屏幕**；不引入原生 iOS 工程、不增加服务器/数据库/Push 后端。三个最重要的门槛：**Project Pages 子路径无资源 404、iOS 主屏幕模式不丢存档、更新不会强制中断正在进行的游戏**。
