/**
 * Stage 10：新手教程（混合式）——纯函数。
 *
 * 按 ChatGPT《新手教程设计建议》：
 * - 不是强制线性教程：首次轻引导 + 今日指引新手任务 + 首次遇到上下文教学；
 * - 只强制/完成少量基础操作，可随时跳过；不锁地图探索、不发奖励；
 * - tutorial 状态放在核心 state 与 v5 存档中；旧档迁移为 completed；菜单可重看。
 *
 * Step 1 只做基础框架：tutorial 状态、今日指引新手任务、跳过/重看、四个基础步骤。
 * 后续 Step 2/3 的 coach marks、上下文教学主题再按 seenTopics 推进。
 */
import type { GameState, TutorialState } from './types';

export const TUTORIAL_CORE_STEPS = ['open_guide', 'basic_move', 'first_action', 'first_advance'] as const;
export type TutorialCoreStep = (typeof TUTORIAL_CORE_STEPS)[number];

export interface TutorialStepDef {
  id: TutorialCoreStep;
  title: string;
  detail: string;
}

export const TUTORIAL_STEP_DEFS: readonly TutorialStepDef[] = [
  {
    id: 'open_guide',
    title: '看今日指引',
    detail: '不知道先做什么？「今日」会列出接下来可以做的事。每天都可以回来看看。',
  },
  {
    id: 'basic_move',
    title: '移动与互动',
    detail: '关掉面板，点场景里的门去别的房间，或点同学、物件互动；方向键/点击地面也能移动。',
  },
  {
    id: 'first_action',
    title: '做一次行动',
    detail: '打开「行动」做一件小事吧。AP 是行动次数，精力是体力；行动会消耗精力，休息可以恢复。',
  },
  {
    id: 'first_advance',
    title: '让时间流逝',
    detail: '时间会自动向前走，不用再点「下一时段」。打开面板、对话或重要事件时会暂停；18:00 后要回到家里的床边才能睡觉，22:00 前也必须到床边，否则时钟会停在 22:00。',
  },
];

export interface TutorialTopicDef {
  id: string;
  text: string;
}

/** Step 3 会用到的上下文教学主题；先定义文案，功能后续接入。 */
export const TUTORIAL_TOPICS: readonly TutorialTopicDef[] = [
  { id: 'seat', text: '上课时记得坐到空椅子上；下课了还站在教室里，会记一次课堂纪律提醒（纪律 -1、担当 -1）。' },
  { id: 'quest', text: '委托有期限：接下后要在截止日结束前完成，逾期会失约并影响同学对你的信任。可以在「任务」面板查看。' },
  { id: 'campaign', text: '竞选期可以宣布参选、公开演讲、请求支持、许下承诺，也要留意B的议程和公开质询；投票日在放学后。' },
  { id: 'invitation', text: '同学有时会主动约你。你可以在「今日」里接受、稍后再去或婉拒；接受了就在放学后去约定地点。' },
  { id: 'library', text: '图书馆可以静读自习、查找资料、和同学阅读分享；A在场时还能一起复习。注意每天的次数限制。' },
  { id: 'cafeteria', text: '午饭时间在下午：可以到食堂吃午饭（额外恢复精力 +15），也可以和C同桌；不吃饭不会扣分。' },
  { id: 'semester', text: '学期结束后会看到六项表现和老师评语；看完可以继续下一学期，成长、关系和历史都会保留。' },
];

export function defaultTutorial(): TutorialState {
  return {
    status: 'active',
    step: TUTORIAL_CORE_STEPS[0],
    completedSteps: [],
    seenTopics: [],
    enabled: true,
    lastPromptDay: 1,
  };
}

export function completedTutorial(): TutorialState {
  return {
    status: 'completed',
    step: null,
    completedSteps: [...TUTORIAL_CORE_STEPS],
    seenTopics: [],
    enabled: false,
    lastPromptDay: null,
  };
}

export function nextTutorialStep(completedSteps: readonly string[]): TutorialCoreStep | null {
  return TUTORIAL_CORE_STEPS.find((step) => !completedSteps.includes(step)) ?? null;
}

/** 完成一个基础教程步骤；重复完成 no-op。只在 active 时推进，跳过/旧档不受影响。 */
export function completeTutorialStep(state: GameState, stepId: string): GameState {
  const tutorial = state.tutorial;
  if (tutorial.status !== 'active') return state;
  if (!(TUTORIAL_CORE_STEPS as readonly string[]).includes(stepId)) return state;
  if (tutorial.completedSteps.includes(stepId)) return state;
  const completedSteps = [...tutorial.completedSteps, stepId];
  const nextStep = nextTutorialStep(completedSteps);
  const done = nextStep === null;
  return {
    ...state,
    tutorial: {
      ...tutorial,
      completedSteps,
      step: nextStep,
      status: done ? 'completed' : 'active',
      enabled: done ? false : tutorial.enabled,
      lastPromptDay: state.day,
    },
  };
}

/**
 * 跳过/收起教程。
 * - active：status=skipped，隐藏并停止自动完成；
 * - completed（正在回顾）：只收起 enabled，保留 completed 状态和全部已完成步骤；
 * - skipped：保持 skipped。
 */
export function skipTutorial(state: GameState): GameState {
  const tutorial = state.tutorial;
  if (tutorial.status === 'completed') {
    return { ...state, tutorial: { ...tutorial, enabled: false } };
  }
  if (tutorial.status === 'skipped') return state;
  return {
    ...state,
    tutorial: { ...tutorial, status: 'skipped', enabled: false, step: null },
  };
}

/** 菜单“重看教程”：重新显示提示，不清空已完成步骤；跳过状态可重新继续。 */
export function reopenTutorial(state: GameState): GameState {
  const tutorial = state.tutorial;
  if (tutorial.status === 'completed') {
    return { ...state, tutorial: { ...tutorial, enabled: true } };
  }
  const completedSteps = tutorial.completedSteps;
  const nextStep = nextTutorialStep(completedSteps);
  return {
    ...state,
    tutorial: {
      ...tutorial,
      status: 'active',
      enabled: true,
      step: nextStep,
      lastPromptDay: state.day,
    },
  };
}

/** 记录已经看过的上下文教学主题（Step 2/3 使用）。 */
export function markTutorialTopicSeen(state: GameState, topicId: string): GameState {
  const tutorial = state.tutorial;
  if (tutorial.seenTopics.includes(topicId)) return state;
  return {
    ...state,
    tutorial: { ...tutorial, seenTopics: [...tutorial.seenTopics, topicId] },
  };
}

export function tutorialVisible(state: GameState): boolean {
  const t = state.tutorial;
  return t.enabled && (t.status === 'active' || t.status === 'completed' || t.status === 'not_started');
}

export function tutorialCompletedCount(state: GameState): number {
  return TUTORIAL_CORE_STEPS.filter((step) => state.tutorial.completedSteps.includes(step)).length;
}
