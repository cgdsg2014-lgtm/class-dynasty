# 班级王朝 1.0.5 — Windows 桌面版 F11 全屏

发布日期：2026-12-27  
存档结构：v5（不变）  
平台：Windows / Android / Web PWA / GitHub Pages

## 修复

- 用户反馈：电脑端安装版和免安装版按 **F11 不能全屏**，只能窗口运行。
- 原因：Electron 外壳在启动时移除了默认菜单（`Menu.setApplicationMenu(null)`），而原本 F11 全屏来自默认菜单的 `togglefullscreen` 加速键；菜单移除后没有代码接管 F11。
- 1.0.5 在 `electron/main.cjs` 的窗口创建处增加 `webContents.on('before-input-event')`：
  - **F11** 切换全屏 / 退出全屏；
  - 全屏状态下 **Esc** 退出全屏；
  - 全屏后游戏画面（16:9）铺满整个屏幕，HUD 叠加在上下边缘；不再用大面积绿色填充。
  - 安装版（Setup）与免安装版（Portable）共用同一主进程代码，两者都生效。
- 不影响浏览器版、Android 版、存档、时间与结局逻辑；Windows 安装包仍是未签名构建。

## 验证方式

- 构建 `release/win-unpacked/ClassDynasty.exe`，用 Electron 远程调试发送 F11：
  - 检查窗口从窗口状态进入全屏，再按 F11 返回窗口；
  - 检查游戏启动、页面资源加载、页面 console errors 0；
  - 关闭/重开应用，确认仍为普通窗口启动。
- 用户可手动验证：打开桌面版，按 **F11**；若全屏了再按 **Esc** 或 F11 退出。

## 仍未做

- Android/iPhone 真机验收。
- 行动固定分钟消耗、课堂小游戏扩展、7→4 入口降噪。

## 产物

- Windows：`ClassDynasty-Setup-1.0.5.exe`、`ClassDynasty-Portable-1.0.5.exe`
- Android：`ClassDynasty-Android-debug-1.0.5.apk`
- Web/PWA 在线版仍为 GitHub Pages；桌面版 F11 仅影响 Electron 外壳。


## 产物校验

- `ClassDynasty-Setup-1.0.5.exe`：115,457,960 B；SHA-256 `440193F03A94143CB2711F314752ED264CB7D4B7A58EBEF7046DB2467B5C8087`
- `ClassDynasty-Portable-1.0.5.exe`：105,180,118 B；SHA-256 `D5E14D9CD86D967F8882C958E955F4B30E7512D1BD6D1D7AC76AA4D86505B0C4`
- `ClassDynasty-Android-debug-1.0.5.apk`：7,615,539 B；SHA-256 `9691D4859F57014D8095017F248C7158AA20369C77CEDCC554F7F7462CD26131`

## E2E 实测结果（1920×1080）

```
normal window: outer 1360x940 / inner 1344x901
after F11:     outer 1920x1080 / inner 1920x1080
fullscreen layout: canvas 1920x1080 / map 1920x1080 / body.is-desktop-fullscreen
after Esc:     outer 1360x940 / inner 1344x901
after F11 again: 1920x1080
after F11 toggle back: 1360x940
version 1.0.5 / boot Phaser 场景已就绪 / console errors 0
```

截图：`docs/assets/stage10/FS1-fullscreen.png`（全屏时画面铺满 1920×1080，HUD 叠加在上下边缘）。
