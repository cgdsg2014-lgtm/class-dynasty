# 部署与跨平台交付说明（GitHub Pages / iOS PWA / Android / Windows）

> **1.0.4 / GitHub Pages 已上线（2026-12-27）**
>
> - 在线游玩：<https://cgdsg2014-lgtm.github.io/class-dynasty/>
> - 源码仓库：<https://github.com/cgdsg2014-lgtm/class-dynasty>（公开；Actions 从 `main` 构建并部署）
> - GitHub Actions：`Deploy web PWA to GitHub Pages`，Node 24 → `npm ci` → `npm run verify` → Pages Artifact；首次 push 因 Pages 未启用失败一次，手动启用 Pages（`build_type=workflow`）后 `workflow_dispatch` 成功。
> - 当前流程：源码在 `main` 自动构建部署；1.0.4 的 run ID `52118120926` 成功。构建产物**不提交**（`.gitignore` 排除 `dist/`、`release/`）。
> - 1.0.4 线上 HTML 已验证含「版本 1.0.4」（HTTP 200）；1.0.3 已用桌面 Chrome 验证默认 2 秒/分钟、菜单三档、无“下一时段”、Service Worker scope，每年小评/六年毕业 UI 由本地 E2E 验证。**iOS 主屏幕模式与真实中国运营商网络仍未测**。
> - Vite 在 GitHub Actions 中自动使用 `/class-dynasty/` base；本地/Electron/Android 保持相对 base。`public/manifest.webmanifest` 保持相对 `start_url`/`scope`；`orientation` 已改 `landscape`，另加 iOS 菜单“添加到主屏幕”说明与竖屏旋转提示。
> - Windows 1.0.4：Setup 123,995,291 B / Portable 113,009,705 B 构建成功（未重新做 `win-unpacked` 冒烟；无代码签名）；Android 1.0.4：debug APK 7,603,409 B 构建成功、无真机/模拟器；详见 `RELEASE_NOTES_1.0.4.md`。
>
> 下文保留 Stage 9 / 9.1 与更早的历史部署记录，其中“尚未部署/尚未上传”的描述仅代表当时状态。

> **历史记录（Stage 9 / 9.1，版本 0.4.1）**：生产构建、`npm run verify`（141 tests）、桌面 Chrome 在线/离线、390×844 竖屏与 844×390 / 740×360 横屏 E2E、PWA 自检均通过；Windows Setup/Portable 0.4.1 与 Android debug APK 0.4.1（强制横屏）已重建；Android 无真机/模拟器，iOS 真机未测，GitHub Pages 线上部署尚未执行。详情与产物哈希见 `docs/STAGE9_FINAL_REPORT.md`；ChatGPT 整体意见见 `docs/GPT_FEEDBACK_2026-12-27.md`。下文第 7 节的 0.3.0 数据与旧产物路径为 Stage 8 历史记录；0.4.0 产物已归档到 `release/archive/stage9-0.4.0/`。


> 历史说明（Stage 9 时）：当时的轮次**没有**执行 GitHub 上传/推送；1.0.0/1.0.1/1.0.2/1.0.3/1.0.4 已由 DSH 在用户 GitHub 授权后创建公开仓库并自动部署，见文首记录。下文的手动步骤作为备用参考仍保留。

## 1. 网页版 / iOS PWA（GitHub Pages 免费方案）

### 1.1 发布准备已完成的内容
- Vite `base: './'`：所有脚本、CSS、字体、图片均相对路径；`manifest.webmanifest` 的 `start_url` / `scope` 为 `./`，Service Worker 以相对 `scope` 生成预缓存列表，因此仓库名子路径（`https://<用户名>.github.io/<仓库名>/`）可直接工作。
- `public/manifest.webmanifest`：standalone、主题色 `#1f3a2e`、背景 `#13251b`、192/512/maskable 图标、`orientation: any`。
- `public/icons/`：192×192、512×512、maskable-512、apple-touch-icon-180，均为脚本 `scripts/pwa/generate_icons.py` 原创绘制。
- `index.html`：manifest、theme-color、apple-mobile-web-app-capable、status-bar-style、apple-touch-icon、viewport-fit=cover；安全区 CSS 适配。
- `src/platform/pwa/register-pwa.ts`：仅 http/https 的生产构建注册 Service Worker；Electron `app://` 跳过；失败只显示提示不阻塞游戏。
- `scripts/pwa/finalize-pwa.mjs`：`npm run build` 最后一步扫描 `dist/`，生成带内容指纹的 `dist/sw.js`，预缓存入口、全部 JS/CSS/字体/图片/manifest/图标（当前 38 个地址）。导航请求联网优先、失败回退缓存的应用外壳；静态资源缓存优先。
- `scripts/pwa/check-pwa.mjs`：`npm run verify` 最后执行，检查 manifest/图标/SW/`.nojekyll` 以及预缓存是否覆盖全部 dist 静态资源。
- `.github/workflows/deploy-pages.yml`：push 到 `main`/`master` 或手动触发 → Node 22 `npm ci` → `npm run verify` → `actions/upload-pages-artifact@v3` → `actions/deploy-pages@v4`。
- 没有付费服务器、域名、付费 API、账号或云存档；仅使用 GitHub Pages 免费方案。

### 1.2 你需要手动做的步骤
1. 在 GitHub 本人账号下新建一个仓库（建议 **public**；免费账户的 Pages 一般要求公开仓库，具体以 GitHub 当前政策为准）。
2. 在本机项目目录确认未跟踪敏感/构建产物（见 `.gitignore`），只提交源码与必要配置：
   - 建议不要提交 `node_modules/`、`dist/`、`release/`、`release-fix/`、`.tmp/`（已在 `.gitignore` 中）。
   - `docs/experiments/`、`handoff/` 是历史试验/交接资料，如不想公开可先移到仓库外或保持忽略；`dist/` 不包含它们，但源码仓库会包含。
3. 按你习惯的方式推送（GitHub Desktop 或 `git remote add origin ... && git push -u origin main`）。**不要**把密码/token 写进仓库。
4. 打开仓库 Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**。
5. 等待 Actions 中 “Deploy web PWA to GitHub Pages” 完成（或 Actions → 该工作流 → Run workflow）。成功后 Pages 地址形如 `https://<你的用户名>.github.io/<仓库名>/`。
6. 部署后首次访问完整加载一次；之后 Safari 分享 → 添加到主屏幕；“离线缓存状态：已缓存全部本地资源”即缓存完成。离线验证方法见下。

### 1.3 iPhone / iPad 使用（PWA，不是原生 IPA）
- 系统要求：iOS/iPadOS 上的 Safari 支持 Service Worker（iOS 11.3+）与 Add to Home Screen；建议 iOS 16+。
- 打开 HTTPS 的 Pages 地址（或局域网 HTTPS 的测试地址）→ 分享按钮 → 添加到主屏幕；桌面图标来自 `apple-touch-icon.png`；点击后以独立窗口启动（`apple-mobile-web-app-capable`）。
- 首次联网加载完成后，Service Worker 预缓存全部本地素材；断网/Safari 离线时打开主屏幕图标仍能进入游戏并读取本地 IndexedDB 存档。缓存更新：重新联网打开会网络优先取新 `index.html`，新 SW 安装后清理旧缓存（下个页面生命周期生效）。
- 音频：全部 WebAudio 合成；首次触摸/点击后解锁，符合 iOS 需用户手势的自动播放限制；设置面板可分别关闭音乐/音效、调整主音量，设置写入 localStorage（仅本机）。
- 本地存档：IndexedDB（与 Web 版一致）；iOS 主屏幕 PWA 与 Safari 标签页是同一站点数据，但系统可能在长期不用/存储紧张时清理站点数据；可在游戏菜单用「导出自动档」保存 JSON 备份。没有云同步/账号系统，跨设备不会自动同步。
- 真实 iPhone/iPad 未在本轮环境测试（无设备/无 macOS/Safari）；已在桌面 Chrome 与 390×844 移动视口 + Chrome 离线模拟验证；iOS 真机兼容性仍需你部署后实测。没有生成 IPA，也不能绕过 App Store。

## 2. Android（Capacitor 9.2.1）
- `capacitor.config.ts`：`appId com.classdynasty.game`、`appName 班级王朝`、`webDir dist`、`androidScheme https`、背景 `#13251b`。
- `android/`：由 `npx cap add android` 生成的原生工程（Capacitor Android 9.2.1，模板 compileSdk/targetSdk 37、Gradle 9.8.2）；`npx cap sync android` 会把当前 `dist` 同步进 WebView 资源。
- 存档：Android WebView 中 Capacitor 以 `https://localhost` 提供资源，Web 版 `IndexedDbSaveStorage` 正常使用；与 Web 端逻辑一致，不依赖服务器。
- 适配：`orientation: any`/manifest 默认允许旋转；触摸目标≥40-44px、全屏抽屉、小游戏单列大按钮；音频同样需手势解锁。
- 构建（本机需要 JDK 21 + Android SDK 37 + Build-Tools 37；本机已有 JDK 17/21，但初始没有 Android SDK/Gradle 缓存，本轮尝试安装 SDK 的结果见最终报告）。命令：
  ```powershell
  npm run android:sync
  cd android
  .\gradlew.bat assembleDebug
  # 输出：android/app/build/outputs/apk/debug/app-debug.apk
  ```
- 当前环境未连接 Android 真机/模拟器；没有进行 adb 安装与真机测试。若本轮未成功产出 APK，会在最终报告明确标为阻塞/未验证。

## 3. Windows（Electron 45.8.2 / electron-builder 26.18.0）
- **当前（Stage 9.1）**：`npm run dist:win` 重建 `release/ClassDynasty-Setup-0.4.1.exe` 与 `release/ClassDynasty-Portable-0.4.1.exe`（未签名）；`release/win-unpacked` 同步更新；旧 0.2.0/0.3.0/0.4.0 已分别归档到 `release/archive/`。
- **注意**：`release/` 根目录旧 0.2.0/0.3.0 产物已不再保留（归档到 `release/archive/`）；未签名包仍可能有 SmartScreen 提示；`release-fix/` 是更早的历史残留。
- Electron 主进程使用 `app://bundle/` 并跳过 Service Worker；PWA 文件不会影响其离线行为。外壳/打包结果见最终报告。

## 4. 离线验证（已完成用 Chrome 无头模式的自动化验证）
1. `npm run verify` 后 `npm run preview`；
2. 首次加载等待 `#pwa-status` 显示“已缓存全部本地资源，可离线游玩”；
3. 断网（DevTools Offline / CDP `Network.emulateNetworkConditions`）后刷新：`Phaser 场景已就绪`、场景/角色/字体正常、班级/任务/小游戏面板可操作、本地存档可读写。
4. 说明：这是桌面 Chrome 的离线模拟 + 移动视口模拟，不等同真实 iPhone Safari / Android 真机测试。

## 5. 公开仓库风险与自检
- 自动扫描 `src/ docs/ electron/ scripts/` 中常见凭据模式（GitHub token、私钥、API key、password 赋值）：**未发现明显凭据/私钥**。
- 仓库中可能公开的内容：开发日志/报告、历史试验素材（`docs/experiments/`、`handoff/`）、构建说明；不包含 GitHub 登录信息、浏览器 profile、邮箱、验证码或系统凭据。上传前请自行确认是否愿意公开这些历史资料。
- `.gitignore` 排除 `node_modules/`、`dist/`、`release/`、`release-fix/`、`.tmp/`、`.gradle/`、`android/app/build/`、`*.jks` 等；GitHub Actions 会在干净环境重新构建 `dist/`。
- 免费方案限制：GitHub Pages 对公开仓库免费；私有仓库的 Pages 取决于 GitHub 账户套餐；每月 100GB 软带宽与每小时 10 次构建软限制（个人小游戏足够）；若未来需要私有 Pages 或自定义域名可能产生费用/需手动配置 DNS，本轮不涉及。

## 6. 本地一键验证命令
```powershell
npm ci
npm run verify            # typecheck + 141 单元测试 + core 边界 + build/PWA + offline + PWA 自检
npm run preview           # http://127.0.0.1:4173/
npm run android:sync      # 重新同步网页资源到 Android 工程
```


## 7. 本轮实际构建结果补充（2026-12-27 02:22）
- Android：已下载并安装 Android commandline-tools、platform-tools、platforms;android-37.0、build-tools;37.0.0 等；`gradlew.bat assembleDebug --no-daemon` BUILD SUCCESSFUL；产物 `release/ClassDynasty-Android-debug-0.3.0.apk`（6,299,534 字节，versionName 0.3.0 / versionCode 300，com.classdynasty.game，debug 签名）。仅 debug APK，未连接真机/模拟器。`android/gradle/wrapper/gradle-wrapper.properties` 使用腾讯镜像以避开官方 Gradle 分发超时；`android/gradle.properties` 含 `android.overridePathCheck=true` 以支持中文项目路径。运行构建需设置 JAVA_HOME 为已安装的 JDK21（C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot）与 ANDROID_HOME=C:\Android\sdk。
- Windows：clean Portable 0.3.0 已生成（111,886,567 字节）；Setup 0.3.0 已生成但为含额外 Capacitor 模块的 02:08 版本（141,654,073 字节，功能代码一致）——详见 `STAGE8_PLUS_FINAL_REPORT.md` G 节。
- PWA：最终 `dist/sw.js` 版本 c3e7f7eb0d3c 预缓存 38 个地址；离线与子路径验证通过；`npm run verify` 全绿（121 tests）。
