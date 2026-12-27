# Stage 4 · 教室美术重制「午后 · 墨绿书院」

> 后续修订（2026-12-26 更晚）：黑板标语「好好学习 天天向上」已重绘为微软雅黑粗体 16px 阈值化像素字（原 11px simhei 会丢笔画），完整清晰；见 `docs/assets/classroom-board.png` 与 `docs/DEVELOPMENT_LOG.md`。

日期：2026-12-26 夜（当前生效）
性质：**原创程序绘制像素美术**，完全自绘（Pillow），不使用 AI 生图。

## 为什么重制

用户此前反复调整 AI 生图/分体家具方案，最终明确：

> 「算了 美术你重构一下 自由发挥吧 先弄个教室」
> 「我感觉还是你自己画的好看 不要用ai生图了好吗」

本轮不再使用 AI 图片，完全由项目自己的代码重新绘制教室。原有玩法（v1 布局、8 套课桌椅、碰撞、四方向角色、同学入座、对话/HUD/存档/规则引擎）全部保留，只替换教室背景与家具道具美术。

## 美术方向

**午后 · 墨绿书院** —— 一间被暖金斜阳照到的老教室：

- 深墨绿护墙板 + 蜂蜜色橡木地板 + 暖米灰泥墙 + 木线脚；
- 木框窗景：天空渐变、云、远山、树、远处红顶教学楼、奶油窗帘与金色束带；
- 墨绿粉笔黑板：厚重木框 + 金边、粉笔字「好好学习 天天向上」、星星/皇冠/太阳涂鸦、粉笔槽与板擦；
- 木框圆挂钟、左侧值日表、右侧公告板（图钉便签）、左墙班级公约；
- 重新绘制的 6 个道具：课桌（木纹、笔记本与铅笔、抽屉金扣）、椅子（墨绿坐垫 + 原木）、讲台（书堆、粉笔盒、笔筒）、矮柜、三层书架、陶盆绿植；
- 底部墨绿门厅 + 金边箭头地垫，地板上叠加窗光、木纹、节疤、微尘。

## 文件与生成

| 产物 | 路径 | 生成器 |
|---|---|---|
| 教室背景 512×288 | `public/assets/art/classroom/room-classroom.png` | `scripts/art/generate_classroom_art_v2.py` |
| 6 个道具 | `public/assets/art/props/{desk,chair,podium,cabinet,bookshelf,plant}.png` | 同上 |
| 角色/头像/`prompt-e`/预览 | `public/assets/art/chars/*.png` 等 | `scripts/art/generate_classroom_art.py`（已不再覆盖背景与道具） |
| 坐姿 sheet | `public/assets/art/chars/sit-*.png` | `scripts/art/make_sit_sprites.py` |

- 道具尺寸与锚点**完全沿用**：`desk 48×22`、`chair 14×14`、`podium 56×28`、`cabinet 30×22`、`bookshelf 28×46`、`plant 20×28`；摆放坐标、碰撞体、黑板/公告栏可点击区域、门/地垫出口区域不变。
- 座位规则不变：`seat.y = desk.y + 33`，`seat.depth = desk.y + 39`（高于椅子 depth `desk.y + 38`），角色画在椅子上方且露出椅座/椅腿。
- 旧 v1 背景/道具备份：`docs/experiments/procedural-v1/`（仅历史对照，不参与构建）。历史 AI 试验仍归档在 `docs/experiments/ai-classroom/`，不采用。

## 颜色速查

| 用途 | 颜色 |
|---|---|
| 灰泥墙 | `#e9d5ae`，高光 `#f7e7c4`，阴影 `#d3b88f` |
| 护墙板 | 深 `#1a3a34` / 暗 `#21483f` / 主 `#2e6252` / 亮 `#407e68` |
| 蜂蜜橡木地板 | `#ce945c` / `#dca468` / `#c48954` / `#d59b61`；缝 `#865432`；高光 `#f2c287` |
| 黑板 | `#1c4336`；粉笔 `#e8eed6` |
| 木与金 | `#604724` / `#875230` / `#cb8b56`；金 `#e8b256` / `#fadc90` |
| 窗外 | 天空 `#74b9da` → `#d3ece3`；树 `#2f5e4a` / `#49805c` / `#71a470` |

## 复现命令

```powershell
<dsh-python> scripts/art/generate_classroom_art_v2.py   # 教室背景 + 6 道具 + .tmp 预览
<dsh-python> scripts/art/generate_classroom_art.py      # 角色/头像/UI 图标（不覆盖新教室）
<dsh-python> scripts/art/make_sit_sprites.py            # 坐姿 sheet
npm run verify
```

## 验证

- `npm run verify`：69 项测试、typecheck、boundary、build、offline 全部通过。
- Chrome 真实运行截图：`docs/assets/classroom-sample.png`（上午：A/B 入座、玩家在中央、新教室全景）；`docs/assets/classroom-seating-detail.png`（A/B 坐姿与深色眼睛放大）。
- 本轮只重做教室；走廊/操场/图书馆/天台仍为占位，角色/头像暂时沿用上一轮已修深色眼睛的原创像素 sprite，后续可按同方向升级。
