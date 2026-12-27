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

- GitHub Actions run `52118120926` 部署成功；线上 HTML 已验证含「版本 1.0.4」（HTTP 200）。
- `ClassDynasty-Setup-1.0.4.exe`：123,995,291 B；SHA-256 `14FBA0A66431F66D0163CD3FF798BE107B645207C5E1126CA8E1CE491A91797E`
- `ClassDynasty-Portable-1.0.4.exe`：113,009,705 B；SHA-256 `E08AB416E0694D50F5FFD795CE5657E6958A3379F383B568CA36BB438253AD52`
- `ClassDynasty-Android-debug-1.0.4.apk` / `班级王朝-v1.0.4-安卓横屏版.apk`：7,603,409 B；SHA-256 `BE8A89F654F3E5044E63170FD986C180DBC8F7E6028CCEC46CDC46F3A83D52E5`

## 仍未做

- 行动/对话按固定分钟扣除（P1）。
- 每节课独立小游戏、教师逐分钟移动、随机小测。
- 7→4 信息层级降噪。
- 真机 Android / iPhone/iPad 验收。
