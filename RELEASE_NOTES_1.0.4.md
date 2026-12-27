# 班级王朝 1.0.4 — 走廊里的食堂入口

发布日期：2026-12-27  
存档结构：v5（不变）  
平台：Windows / Android / Web PWA / GitHub Pages

## 修了什么

- 用户发现：食堂**有场景、有「食堂」出口按钮，但走廊地图上没有真正的食堂入口**。
- 1.0.4 在走廊底部、**操场与家之间**新增一扇「食堂」门：
  - 原创程序像素门（暖色取餐窗口 + 三个餐盘 + 食堂牌匾 + 食堂地垫），由 `scripts/art/generate_scenes_v4.py` 生成并更新 `public/assets/art/scenes/corridor.png`；
  - `src/game/sceneLayouts.ts` 的 corridor 新增 `{ locationId: 'cafeteria', x1:146, y1:222, x2:206, y2:287 }` 可点击出口；
  - 原食堂场景的「走廊」门保留；`src/content/locations.ts` 中 corridor ↔ cafeteria 双向出口不变。
- 无需改存档：新门只是场景表现/出口区域；现有存档进入走廊后即可看到新门并点击进入食堂。

## 验证

- `tests/scene-layouts.test.ts` 新增：走廊食堂门位于操场与家之间，且食堂有返回走廊出口（现有 6 项场景布局测试全过）。
- UI E2E `stage10-corridor-cafeteria-door-ui.mjs`：
  - 进入走廊 → 截图 C1 → 点击新「食堂」门 → 地点显示食堂，出口显示「走廊」；console errors 0。
  - 截图：`.tmp/landscape-shots/C1-corridor-cafeteria-door.png`（也见 `docs/assets` 如需归档）。
- 全量：27 测试文件、**215 项**通过（如后续验证有差异，以最终 verify 输出为准）。
- 旧 1.0.3 的每年小评/六年毕业、时间、床边睡觉逻辑不变。

## 线上与产物

- **网页在线版（不用下载，浏览器打开即玩）：** <https://cgdsg2014-lgtm.github.io/class-dynasty/>
- GitHub Releases：<https://github.com/cgdsg2014-lgtm/class-dynasty/releases/tag/v1.0.4>（已上传 Setup、Portable、Android APK、SHA256SUMS）。
- GitHub Actions run `52118120926` 部署成功；线上 HTML 已验证含「版本 1.0.4」（HTTP 200）。
- `ClassDynasty-Setup-1.0.4.exe`：115,457,697 B；SHA-256 `F790318AE10A60D691EA9BE8F799F7939F6458DB7BE23C33E4A85D9D733D7B68`
- `ClassDynasty-Portable-1.0.4.exe`：105,179,090 B；SHA-256 `B8ABB6495DAE1CA567C0A871616600643D82CD7D9E267668CD63137876D37A27`

> 线上安装包已做 **Electron 语言精简**：只保留 zh-CN / en-US 两套 Chromium locale（electron-builder `electronLanguages`），Setup 从 123,995,291 B 降到 115,457,697 B，Portable 从 113,009,705 B 降到 105,179,090 B；游戏内容不变。

### 123 云盘下载

- 分享文件夹「班级王朝」：<https://1831496483.share.123pan.cn/123pan/iL76jv-tv0XH>
- 内含：`ClassDynasty-Setup-1.0.4.exe`（115,457,697 B）、`ClassDynasty-Android-debug-1.0.4.apk`（7,603,409 B）；永久有效。
- 蓝奏云免费单文件限制 100MB：`.exe` 118MB 与 `.7z.001/.002` 均失败（`蓝奏：无效文件`），故 Windows 暂放 123 云盘；蓝奏云目录已上传 Android APK（7.25MB）。
- `ClassDynasty-Android-debug-1.0.4.apk` / `班级王朝-v1.0.4-安卓横屏版.apk`：7,603,409 B；SHA-256 `BE8A89F654F3E5044E63170FD986C180DBC8F7E6028CCEC46CDC46F3A83D52E5`

## 仍未做

- 行动/对话按固定分钟扣除（P1）。
- 每节课独立小游戏、教师逐分钟移动、随机小测。
- 7→4 信息层级降噪。
- 真机 Android / iPhone/iPad 验收。
