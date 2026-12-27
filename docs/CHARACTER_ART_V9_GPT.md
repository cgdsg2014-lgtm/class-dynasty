> **历史版本**：v9（GPT 四视图 → 32×64/32×44/96×96）已被 v10（GPT 行走精灵表 → 96×128/96×88/96×96，画布 4× 渲染，侧视单臂修正）取代；当前规格见 `docs/CHARACTER_ART_V10_WALK.md`。

# 角色美术 v9（GPT 四视图 → 游戏素材）

更新：2026-12-27 ｜ 当前状态：**已接入游戏**（Web/PWA 构建与 Android 调试包使用新素材）

## 1. 来源与授权
- 四张 1536×1024 角色四视图由用户在已登录的 ChatGPT 免费版中生成（提示词见 `docs/review/characters-v8-prompts/PROMPTS.md`），用户确认「支持」「还得是GPT」「一切按你的来」。
- 原始图保存于 `docs/review/characters-v9-gpt/`；只作为项目角色素材来源，未把参考图/未处理原图直接塞进游戏。
- 之前的 Zhipu CogView-3-Flash 测试（`docs/review/zhipu/`）因四视图与服装一致性不足，未采用。Agnes 内置图像工具仍被 403 限制；免费替代 Pollinations/AI Horde 不适用。
- 旧 v8 手绘人物素材备份在 `.tmp/backup-v8-integration/`（不进入构建），如需回退可恢复。

## 2. 处理流程（`docs/review/character-extract/`）
- 白底抠图：从图像边缘对「近白像素（RGB 最小值≥232）」做泛洪填充，得到透明背景 alpha；避免误删被深色轮廓包围的白色衬衫/袜子/眼白。
- 四视图切分：按非透明列投影 + 固定分割点切出正面/左侧/右侧/背面（玩家 x=393,770,1137；A 419,772,1124；B 396,773,1139；C 398,778,1147）；A 长发的相邻视图在 772 附近有少量相接，切分后人工复查无缺块。
- 高清单视图：`{id}-{front,left,right,back}.png`（原始分辨率，透明底）。
- 32×64 行走表：每角色 4 方向 × 4 帧（128×256）。每视图高质量缩放到内容高 60px、脚底基线 y=63、水平居中；帧 0/2 为待机基准，帧 1/3 为「下半身（y≥40，含腿/裙）左右各平移 1px」的简化步态。步态为程序合成，不是 GPT 生成的走路帧。
- 32×44 坐姿表：从站立 sheet 顶部 44px 裁切，每方向 4 帧（128×176），用于教室就座（朝上/背面）。
- 96×96 头像：由正面视图顶部 58% 高度的正方形裁剪（含头发/头饰/上半身）缩放到 96×96，保留透明底；显示尺寸桌面 96px、移动 72px。
- 预览/说明：`docs/review/character-extract/README.md`、`character-extract/{id}-sheet32-preview4x.png`、`portraits-preview.png`、`walk-preview.gif`。

## 3. 渲染升级（保持世界坐标不变）
- 角色帧尺寸：站立 `32×64`，坐姿 `32×44`；文件路径不变（`public/assets/art/chars/{id}.png`、`sit-{id}.png`），头像 `public/assets/art/portraits/{id}.png`（96×96）。
- `CampusScene`：贴图帧尺寸更新；角色 sprite 以 `CHARACTER_TEXTURE_SCALE = 0.5` 绘制，保持原有 16×32 世界占位；阴影、点击半径、交互提示、座位/碰撞高度仍用原逻辑 scale。
- `create-game.ts`：画布分辨率由 512×288 提升为 1024×576（`CAMPUS_RENDER_ZOOM = 2`）；场景相机 `setZoom(2)` + `setBounds(0,0,512,288)`，世界坐标仍为 512×288，因此背景/家具/角色在屏幕上的位置与大小与之前一致，而 32×64 贴图按原生像素呈现。
- 场景/角色以外素材未改；玩法、存档、UI、音频、PWA 逻辑未改。

## 4. 验证
- `npm test`：7 文件 121 项通过；`npm run verify` 全链路通过（typecheck / tests / core 边界 / build / offline / PWA 检查），生产构建版本 `index-wZEp1jV5.js`。
- Chrome 生产构建 E2E：
  - 画布 `1024×576`、CSS 显示 `1240×697.5`（与升级前一致）；教室/走廊场景布局不变。
  - 点击地面移动、按住 D 键行走（截图 `03-walking.png`）、点击同学A打开对话；头像 `naturalWidth/Height=96×96`、显示约 90×90（96px 容器内）；控制台 0 错误。
  - 通过界面出口从教室进入走廊成功；390×844 移动视口正常。
- 截图：`docs/assets/characters-v9/`（教室、行走、对话、走廊、移动端、四角色 32×64 正面、96×96 头像、walk GIF）。
- Android debug APK 已重新 `cap sync` + Gradle 构建并覆盖 `release/ClassDynasty-Android-debug-0.3.0.apk`（内含 32×64 sprites / 32×44 sit / 96×96 头像；包体约 6.47 MB）。**Windows Portable/Setup 安装包未在本次角色替换后重新打包**（仍为 v8 人物）；需要时重跑 `npm run dist:win` 即可。

## 5. 已知限制 / 后续
- 步态为简化「下半身左右 1px」循环，待机两帧相同（无眨眼），不是 GPT 生成的真正走路循环；用户表示 ChatGPT 免费额度用完可再开账号，后续可再让 GPT 出四方向走路帧（或单独帧）替换。
- 32×64 下部分 AI 绘制细节（极小配饰、发丝）会合并；A 的右侧面蝴蝶结仍部分可见（沿用了源图的近似，非完全遮挡）。
- 当前只覆盖既有 4 个角色；新增角色需先由用户用 GPT 生成参考图/四视图，再按本流程处理。
- Zhipu/SenseNova 等 API key 只保存在本机（`~/.dsh/zhipu.key` 等），不进入仓库；`docs/review/zhipu` 为测试记录，不参与构建。
