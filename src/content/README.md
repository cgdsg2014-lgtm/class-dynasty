# src/content — 正式内容数据（Stage 7）

本目录是玩法数据：地点、既有三位同学、对白、地点行动、事件与同学委托。
核心规则（`src/core/**`）不依赖具体文案/数值；替换内容无需改核心模块。

- `config.ts`：全局配置（周长度、行动点、休息恢复、阵营阈值、版本）。
- `locations.ts`：7 个既有校园地点与双向出口（场景美术/布局在 `src/game` 与 `public/assets/art`，不在本目录）。
- `npcs.ts`：同学A/B/C 的既有初始关系与日程 + 风格（scholar/politician/mediator）+ 初始认可；**不新增角色、不改既有日程**。
- `dialogues.ts`：通用交流（聊几句/一起复习/请求支持）与 A/B/C 各自专属选项、A/C 的委托接取。
- `actions.ts`：既有地点行动（自习/休息/班级发言/打听消息/整理思绪），保留原 id 与数值；竞选/履职/小游戏在「班级」面板通过 `core/politics`、`core/debate` 提供。
- `events.ts`：每周议事会、随堂小测 + 状态触发动态事件「走廊里的风声」。
- `quests.ts`：同学A「一起整理笔记」、同学C「把话带到」的完成/失约后果。
- `index.ts`：汇总 `GAME_CONTENT` 并在加载时调用 `validateContent` 校验引用完整性。

修改后请运行 `npm run verify`；内容校验器会检查出口双向、对话与 NPC 引用、事件触发条件、委托目标、acceptQuestId 必须属于当前对话 NPC 等。
