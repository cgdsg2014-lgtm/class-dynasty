/**
 * Stage 1-B DOM 控制器：
 * - 规则只通过 core 的纯函数推进（engine / power / state）；
 * - 存档只通过 SaveRepository 读写，读取后一律先 reconcileState；
 * - Phaser 场景只通过 window 事件（campus:*）交换视图与交互意图，不在此处反调场景。
 * - 所有动态 DOM 都用 createElement + textContent 构建。
 */

import {
  advanceClockMinutes,
  advancePeriod,
  createInitialState,
  evaluateCondition,
  getAvailableActions,
  getDialogue,
  getPendingEvent,
  getPresentNpcIds,
  getWeekNumber,
  getWeekdayIndex,
  getWeekdayLabel,
  moveToLocation,
  performAction,
  resolveDialogueChoice,
  resolveEventChoice,
  continueSemester,
  sleepToNextDay,
} from '../core/engine';
import { getPowerSummary } from '../core/power';
import { finishDebate, startDebate } from '../core/debate';
import { applyForCommittee, performCommitteeDuty, proposePolicy, proposeRecall } from '../core/council';
import { consultTeacher } from '../core/school';
import { classPhaseLabel, getClassBell, teacherAtPodium } from '../core/classLife';
import { canChooseSleep, clockLabel, crossedScheduleCheckpoint, DAY_END_CLOCK, getClockMinutes, scheduleLabelAt } from '../core/clock';
import { classSessionAt, classSessionFor } from '../content/classLife';
import type { ClassSession } from '../content/classLife';
import { getTeacher } from '../content/teachers';
import { semesterComment } from '../core/semester';
import { buildFinalReport, buildYearReport, type FinalReport, type YearReport } from '../core/ending';
import { respondToInvitation, resolveInvitationArrival, type InvitationAction } from '../core/invitations';
import { isIosLike } from '../platform/pwa/register-pwa';
import { TUTORIAL_TOPICS, completeTutorialStep, markTutorialTopicSeen, reopenTutorial, skipTutorial } from '../core/tutorial';
import { finishShoot, startShoot } from '../core/shoot';
import type { ShootSession } from '../core/shoot';
import {
  declareCandidacy,
  giveCampaignSpeech,
  makeCampaignPromise,
  respondToPromiseChallenge,
  performClassService,
  spreadSmear,
} from '../core/politics';
import { activityLabel, describeMood, getMemoriesFor, getMood, newChronicleEntries, planForNpc } from '../core/social';
import { AUTO_SLOT, MANUAL_SLOT_1, type SaveRepository } from '../core/save/repository';
import { reconcileState } from '../core/state';
import { PERIOD_LABELS, type CommitteeRole, type GameContent, type GameState, type PlatformId, type ProposalId, type RuleEvent } from '../core/types';
import { AudioManager } from '../platform/audio/audio-manager';
import { CAMPUS_EVENTS, type CampusView } from '../game/view-types';
import { renderClassView } from './class-view';
import { renderCouncilView } from './council-view';
import { DebateOverlay } from './debate-overlay';
import { button, el, mustGet } from './dom';
import { renderGuideView } from './guide-view';
import { renderQuestView } from './quest-view';
import { ShootOverlay } from './shoot-overlay';

const MAX_LOG_LINES = 12;
const TOAST_MS = 2600;

/** 地点里可互动物件的「观察」文本（仅视觉/提示，不改变规则与存档）。 */
const OBJECT_FLAVOR: Record<string, string> = {
  blackboard: '黑板：好好学习 天天向上。值日：同学A / 同学B。',
  'notice-board': '公告栏：周五下午班级议事会；本周值日表见黑板。',
  podium: '讲台：粉笔盒、值日表和半杯茶。',
  'corridor-trophy': '光荣榜：陈列着优秀班级的奖杯与奖状，玻璃擦得很亮。',
  'corridor-notice': '走廊公告栏：贴着值日安排、社团招新和校园活动通知。点击这里打开「班级」面板查看动态。',
  'playground-hoop': '篮球架：篮板和篮网都还很新，下课后总有同学来投两球。',
  'playground-flag': '旗杆：旗面在风里轻轻摆动，操场集合时大家在这里列队。',
  'playground-building': '教学楼：红砖与金色牌匾在阳光下很醒目。',
  'office-files': '文件柜：按班级分类的档案与备课本，标签写得整整齐齐。',
  'office-bookshelf': '办公室书架：教案、词典和几本旧杂志。',
  'office-desk': '办公桌：摊开的作业本、红笔与冒着热气的茶杯。向班主任了解表现可在「班级」面板里进行（需要人在办公室）。',
  'home-computer': '电脑：桌面开着学习计划与班级群的聊天窗口。点击这里打开「行动」。',
  'home-bookshelf': '书架：课本、漫画和一本翻旧了的日记。',
  'home-bed': '床：晒过太阳的被子。走到床边后，18:00 后可以在这里睡觉；22:00 也必须回到床边。',
  'library-shelf': '书架：文学、历史和习题集按分类码放整齐。可以借阅一本书或查找资料——点击这里打开「行动」。',
  'library-table': '阅读桌（阅读角）：绿罩台灯亮着，桌上摊着一本翻开的书。可以静读自习，或和在场同学阅读分享。',
  'library-globe': '旧地球仪：转动时还能听到轻微的吱呀声。和同学A的学习小组可在「行动」里进行（A在场、好感≥45）。',
  'cafeteria-counter': '取餐台：米饭、青菜、热汤和今天的荤菜都摆在这里。午饭时间可以直接取餐（不消耗 AP）。',
  'cafeteria-menu': '今日午餐菜单：米饭、青菜、热汤。黑板下的小牌写着“有序取餐 · 不浪费”。',
  'cafeteria-table': '1 号餐桌：桌布上摆着餐盘，凳子已经拉开。午饭时或许能和同学同桌。',
  'cafeteria-table-2': '2 号餐桌：靠窗的位置，午后阳光落在桌布上。',
  'rooftop-tank': '水塔：斑驳的铁皮上留着雨季的水痕。',
  'rooftop-vent': '通风机组：低低地嗡鸣着，排出的风带着一点暖意。',
  'rooftop-bench': '长椅：眺望校园远景的好位置，椅面被晒得温热。',
};

/** 已重制场景在 HUD 的徽标；未列出的主题仍显示待重做。 */
const SCENE_BADGES: Record<string, string> = {
  classroom: '教室重制 · 墨绿书院',
  corridor: '场景重制 · 学校走廊',
  playground: '场景重制 · 操场',
  office: '场景重制 · 教师办公室',
  home: '场景重制 · 玩家家中',
  library: '场景重制 · 图书馆',
  cafeteria: '场景占位 · 食堂（程序像素）',
  rooftop: '场景重制 · 天台',
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 从 window 自定义事件里读取字符串字段；结构不对时返回 null，绝不抛错。 */
function readStringDetail(event: Event, key: string): string | null {
  const detail = (event as CustomEvent<unknown>).detail;
  if (typeof detail !== 'object' || detail === null) return null;
  const value = (detail as Record<string, unknown>)[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export class App {
  private state: GameState;
  /** 当前打开对话的 NPC；null 表示没有对话。 */
  private dialogueNpcId: string | null = null;
  /** Stage 10：讲台状态牌点击后复用 dialogue-box 显示任课老师信息。 */
  private teacherDialogueOpen = false;
  private readonly logLines: string[] = [];
  private toastTimer: number | undefined;
  private classBannerTimer: number | undefined;
  private tutorialTipTimer: number | undefined;
  private tutorialTipRetryTimer: number | undefined;
  private saveLockHeld = false;
  private saveLockHeartbeatTimer: number | undefined;
  private readonly saveLockName = 'class-dynasty-save-lock-v1';
  private readonly saveLockLeaseKey = 'class-dynasty-save-lock-lease-v1';
  private readonly saveLockTabId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  private readonly saveLockOverlayEl = mustGet<HTMLElement>('save-lock-overlay');
  private readonly iosInstallHintEl = mustGet<HTMLElement>('ios-install-hint');
  private readonly iosInstallDismissBtn = mustGet<HTMLButtonElement>('btn-ios-install-dismiss');
  private readonly saveLockRetryBtn = mustGet<HTMLButtonElement>('btn-retry-save-lock');
  private tutorialQueue: string[] = [];
  private readonly tutorialTipEl = mustGet<HTMLElement>('tutorial-tip');
  private readonly tutorialTipTextEl = mustGet<HTMLElement>('tutorial-tip-text');
  private busy = false;
  private lastSavedSnapshot = '';
  private pendingConfirm: (() => void) | null = null;
  private drawerReturnFocus: HTMLElement | null = null;
  /** 玩家当前座位（运行时状态；由 Phaser 场景通过 campus:seat 同步）。 */
  private playerSeatId: string | null = null;

  private readonly bootStatus = mustGet<HTMLElement>('boot-status');
  private readonly dayEl = mustGet<HTMLElement>('day');
  private readonly weekdayEl = mustGet<HTMLElement>('weekday');
  private readonly periodEl = mustGet<HTMLElement>('period');
  private readonly locationNameEl = mustGet<HTMLElement>('location-name');
  private readonly classStateEl = mustGet<HTMLElement>('class-state');
  private readonly teacherMarkerEl = mustGet<HTMLElement>('teacher-marker');
  private readonly teacherMarkerNameEl = mustGet<HTMLElement>('teacher-marker-name');
  private readonly teacherMarkerDetailEl = mustGet<HTMLElement>('teacher-marker-detail');
  private readonly classBannerEl = mustGet<HTMLElement>('class-banner');
  private readonly classBannerTitleEl = mustGet<HTMLElement>('class-banner-title');
  private readonly classBannerTextEl = mustGet<HTMLElement>('class-banner-text');
  private readonly apEl = mustGet<HTMLElement>('ap');
  private readonly energyEl = mustGet<HTMLElement>('energy');
  private readonly knowledgeEl = mustGet<HTMLElement>('knowledge');
  private readonly influenceEl = mustGet<HTMLElement>('influence');
  private readonly powerEl = mustGet<HTMLElement>('power-summary');
  private readonly weekEl = mustGet<HTMLElement>('week');
  private readonly versionEl = mustGet<HTMLElement>('version');
  private readonly locationDescriptionEl = mustGet<HTMLElement>('location-description');
  private readonly exitsEl = mustGet<HTMLElement>('exits');
  private readonly presentNpcsEl = mustGet<HTMLElement>('present-npcs');
  private readonly actionsEl = mustGet<HTMLElement>('actions');
  private readonly eventPanel = mustGet<HTMLElement>('event-panel');
  private readonly dialoguePanel = mustGet<HTMLElement>('dialogue-panel');
  private readonly logEl = mustGet<HTMLOListElement>('log');
  private readonly toastEl = mustGet<HTMLElement>('toast');
  private readonly saveStatusEl = mustGet<HTMLElement>('save-status');
  private readonly confirmBarEl = mustGet<HTMLElement>('confirm-bar');
  private readonly confirmTextEl = mustGet<HTMLElement>('confirm-text');
  private readonly confirmYesBtn = mustGet<HTMLButtonElement>('btn-confirm-yes');
  private readonly confirmNoBtn = mustGet<HTMLButtonElement>('btn-confirm-no');
  private readonly fileInput = mustGet<HTMLInputElement>('import-file');
  private readonly nextBtn = mustGet<HTMLButtonElement>('btn-next');
  private readonly sleepBtn = mustGet<HTMLButtonElement>('btn-sleep');
  private readonly clockEl = mustGet<HTMLElement>('clock-time');
  private readonly manualMode = new URLSearchParams(window.location.search).has('manual');
  private readonly clockSpeedSelect = mustGet<HTMLSelectElement>('clock-speed');
  private secondsPerGameMinute: number = (() => {
    try {
      const raw = Number(window.localStorage.getItem('class-dynasty-clock-seconds'));
      return raw === 1 || raw === 2 || raw === 3 ? raw : 2;
    } catch {
      return 2;
    }
  })();
  private clockTimer: number | undefined;
  private clockTickRunning = false;
  private nearbyObjectId: string | null = null;
  private lateNightNoticeShown = false;
  private readonly artBadgeEl = mustGet<HTMLElement>('art-badge');
  private readonly drawerEl = mustGet<HTMLElement>('drawer');
  private readonly eventBoxEl = mustGet<HTMLElement>('event-box');
  private readonly dialogueBoxEl = mustGet<HTMLElement>('dialogue-box');
  private readonly semesterBoxEl = mustGet<HTMLElement>('semester-box');
  private readonly semesterPanelEl = mustGet<HTMLElement>('semester-panel');
  private readonly classPanelEl = mustGet<HTMLElement>('class-panel');
  private readonly questPanelEl = mustGet<HTMLElement>('quest-panel');
  private readonly guidePanelEl = mustGet<HTMLElement>('guide-panel');
  private readonly councilPanelEl = mustGet<HTMLElement>('council-panel');
  private readonly debateOverlay: DebateOverlay;
  private readonly shootOverlay: ShootOverlay;
  private readonly audio: AudioManager;

  private readonly handleCampusReady = (): void => {
    this.bootStatus.textContent = 'Phaser 场景已就绪';
    this.bootStatus.classList.add('ready');
    // 首次 campus:view 可能早于场景就绪而丢失；就绪时务必补发当前视图。
    this.dispatchView();
  };

  private readonly handleCampusNpc = (event: Event): void => {
    const npcId = readStringDetail(event, 'npcId');
    if (npcId !== null) this.openDialogue(npcId);
  };

  private readonly handleCampusExit = (event: Event): void => {
    const locationId = readStringDetail(event, 'locationId');
    if (locationId !== null) this.onMove(locationId);
  };

  private onInvitation(invitationId: string, action: InvitationAction): void {
    const before = this.state;
    const result = respondToInvitation(this.state, this.content, invitationId, action);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.audio.play('success');
    this.announceChanges(before, this.state);
    if (action === 'snooze') this.toast('好，稍后再说；这条邀约在今日结束前有效。');
    if (action === 'accept') this.toast('已接受邀约；放学后去对方等你的地点见面。');
    this.render();
  }

  private readonly handleCampusSeat = (event: Event): void => {
    const detail = (event as CustomEvent<{ seatId?: unknown }>).detail;
    const seatId =
      detail !== null && typeof detail === 'object' && typeof detail.seatId === 'string' && detail.seatId.length > 0
        ? detail.seatId
        : null;
    if (seatId === this.playerSeatId) return;
    this.playerSeatId = seatId;
    this.renderTeacherMarker();
    this.renderLocation();
    if (seatId !== null) this.queueTutorialTopic('seat');
  };

  private readonly handleCampusProximity = (event: Event): void => {
    const detail = (event as CustomEvent<{ objectId?: string | null }>).detail;
    const next = detail?.objectId === 'home-bed' ? 'home-bed' : null;
    if (this.nearbyObjectId === next) return;
    this.nearbyObjectId = next;
    this.updateNextButton();
  };

  private readonly handleCampusObject = (event: Event): void => {
    const objectId = readStringDetail(event, 'objectId');
    if (objectId === null) return;
    if (objectId === 'home-bed') {
      if (!this.isAtBed()) {
        this.toast('先走到床边，才能上床睡觉。');
        return;
      }
      this.onSleep();
      return;
    }
    let text = OBJECT_FLAVOR[objectId] ?? '这里看起来有些特别。';
    const currentLesson = this.currentClassSession();
    if (objectId === 'podium' && teacherAtPodium(this.state) && currentLesson !== null) {
      const session = currentLesson;
      const teacher = session === null ? null : getTeacher(session.teacherId);
      const action = session === null
        ? '站在讲台前'
        : session.sessionKind === 'homeroom'
          ? '主持班会'
          : session.sessionKind === 'activity'
            ? '组织科学活动'
            : `上${session.subject}课`;
      text = `讲台：${teacher?.name ?? '老师'}${teacher === null ? '' : `（${teacher.roleLabel}）`}正在${action}——“${session?.teacherLine ?? '大家把书翻开。'}”`;
    }
    this.toast(text);
    this.pushLog(text);
    if (objectId.startsWith('library-') || objectId.startsWith('cafeteria-') || objectId.startsWith('home-')) this.openDrawer('actions');
    else if (objectId === 'corridor-notice') this.openDrawer('class');
  };

  constructor(
    private readonly repo: SaveRepository,
    private readonly content: GameContent,
  ) {
    this.state = createInitialState(content);
    this.debateOverlay = new DebateOverlay();
    this.shootOverlay = new ShootOverlay();
    this.audio = new AudioManager();
  }

  start(): void {
    this.audio.init();
    this.nextBtn.addEventListener('click', () => this.onAdvance());
    this.sleepBtn.addEventListener('click', () => this.onSleep());
    this.clockSpeedSelect.value = String(this.secondsPerGameMinute);
    this.clockSpeedSelect.addEventListener('change', () => {
      const raw = Number(this.clockSpeedSelect.value);
      if (raw !== 1 && raw !== 2 && raw !== 3) return;
      this.secondsPerGameMinute = raw;
      try { window.localStorage.setItem('class-dynasty-clock-seconds', String(raw)); } catch { /* 忽略隐私模式 */ }
      if (this.clockTimer !== undefined) {
        window.clearInterval(this.clockTimer);
        this.clockTimer = undefined;
        this.startClockTicker();
      }
      this.updateNextButton();
    });
    mustGet<HTMLButtonElement>('btn-new').addEventListener('click', () => this.onNewGame());
    mustGet<HTMLButtonElement>('btn-tutorial-review').addEventListener('click', () => this.onTutorialReview());
    this.teacherMarkerEl.addEventListener('click', () => this.openTeacherCard());
    this.teacherMarkerEl.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.openTeacherCard();
      }
    });
    mustGet<HTMLButtonElement>('btn-save-manual').addEventListener('click', () => {
      void this.withBusy(() => this.saveTo(MANUAL_SLOT_1, '手动存档'));
    });
    mustGet<HTMLButtonElement>('btn-load-manual').addEventListener('click', () => {
      void this.withBusy(() => this.onLoad(MANUAL_SLOT_1, '手动档'));
    });
    mustGet<HTMLButtonElement>('btn-load-auto').addEventListener('click', () => {
      void this.withBusy(() => this.onLoad(AUTO_SLOT, '自动档'));
    });
    mustGet<HTMLButtonElement>('btn-export').addEventListener('click', () => {
      void this.withBusy(() => this.onExport());
    });
    mustGet<HTMLButtonElement>('btn-copy-save').addEventListener('click', () => {
      void this.withBusy(() => this.onCopySave());
    });
    mustGet<HTMLButtonElement>('btn-import').addEventListener('click', () => {
      this.fileInput.click();
    });
    this.fileInput.addEventListener('change', () => {
      void this.withBusy(() => this.onImportFile());
    });

    for (const tabButton of document.querySelectorAll<HTMLButtonElement>('[data-drawer-tab]')) {
      tabButton.addEventListener('click', () => {
        const tab = tabButton.dataset.drawerTab;
        if (tab !== undefined) this.openDrawer(tab);
      });
    }
    mustGet<HTMLButtonElement>('btn-drawer-close').addEventListener('click', () => this.closeDrawer());
    // 统一的“返回/关闭一层”处理：键盘 Escape 与 Android 硬件返回键共用。
    const handleBack = (): boolean => {
      if (this.shootOverlay.isOpen) {
        this.shootOverlay.close();
        return true;
      }
      if (this.debateOverlay.isOpen) {
        this.debateOverlay.close();
        return true;
      }
      if (!this.confirmBarEl.hidden) {
        this.cancelConfirm();
        return true;
      }
      if (this.dialogueNpcId !== null) {
        this.closeDialogue();
        return true;
      }
      if (this.drawerEl.classList.contains('is-open')) {
        this.closeDrawer();
        return true;
      }
      return false;
    };
    (window as unknown as { __cdHandleBack?: () => boolean }).__cdHandleBack = handleBack;
    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (handleBack()) event.preventDefault();
    });
    this.confirmYesBtn.addEventListener('click', () => this.resolveConfirm());
    this.confirmNoBtn.addEventListener('click', () => this.cancelConfirm());
    this.saveLockRetryBtn.addEventListener('click', () => { void this.onRetrySaveLock(); });
    this.iosInstallDismissBtn.addEventListener('click', () => {
      this.iosInstallHintEl.hidden = true;
      try { window.localStorage.setItem('class-dynasty-ios-install-dismissed', '1'); } catch { /* 忽略隐私模式下的存储失败 */ }
    });
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    let iosHintDismissed = false;
    try { iosHintDismissed = window.localStorage.getItem('class-dynasty-ios-install-dismissed') === '1'; } catch { /* 忽略 */ }
    if (isIosLike() && !standalone && !iosHintDismissed) this.iosInstallHintEl.hidden = false;
    window.addEventListener('pagehide', () => { void this.saveCurrentIfChanged(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void this.saveCurrentIfChanged();
    });
    this.drawerEl.setAttribute('role', 'dialog');
    this.drawerEl.setAttribute('aria-modal', 'true');
    this.drawerEl.setAttribute('aria-hidden', 'true');
    this.drawerEl.setAttribute('inert', '');
    this.selectDrawerTab('actions');

    // 先注册监听，再交给 main.ts 启动 Phaser。
    window.addEventListener(CAMPUS_EVENTS.ready, this.handleCampusReady);
    window.addEventListener(CAMPUS_EVENTS.npc, this.handleCampusNpc);
    window.addEventListener(CAMPUS_EVENTS.exit, this.handleCampusExit);
    window.addEventListener(CAMPUS_EVENTS.object, this.handleCampusObject);
    window.addEventListener(CAMPUS_EVENTS.proximity, this.handleCampusProximity);
    window.addEventListener(CAMPUS_EVENTS.seat, this.handleCampusSeat);

    this.render();
    void this.withBusy(() => this.bootstrap());
    this.startClockTicker();
    this.syncDesktopFullscreenClass();
    window.addEventListener('resize', () => this.syncDesktopFullscreenClass());
  }

  /** 仅 Electron 桌面版：进入全屏时让 16:9 游戏画面铺满整个屏幕，避免大面积绿边。 */
  private syncDesktopFullscreenClass(): void {
    const platform = (window as unknown as { classDynasty?: { platform?: string } }).classDynasty?.platform;
    const fullscreen = platform === 'electron' && window.innerWidth >= window.screen.width && window.innerHeight >= window.screen.height;
    document.body.classList.toggle('is-desktop-fullscreen', fullscreen);
  }

  // -------------------------------------------------------------------------
  // 抽屉面板（人物 / 行动 / 记录 / 菜单）
  // -------------------------------------------------------------------------

  private onAdvance(): void {
    if (this.busy) return;
    if (this.state.finished && this.state.semester.status === 'completed') {
      this.openSemesterSummary();
      return;
    }
    void this.withBusy(() => this.onNextPeriod());
  }

  private openDrawer(tab: string): void {
    const wasOpen = this.drawerEl.classList.contains('is-open');
    if (!wasOpen) {
      const active = document.activeElement;
      this.drawerReturnFocus = active instanceof HTMLElement ? active : null;
    }
    this.drawerEl.classList.add('is-open');
    this.drawerEl.removeAttribute('inert');
    this.drawerEl.setAttribute('aria-hidden', 'false');
    this.selectDrawerTab(tab);
    if (!wasOpen) {
      const focusTarget = this.drawerEl.querySelector<HTMLElement>('.drawer-tab.is-active') ?? this.drawerEl;
      focusTarget.focus({ preventScroll: true });
    }
    if (tab === 'guide') this.markTutorialStep('open_guide');
    if (tab === 'class') this.queueTutorialTopic('campaign');
  }

  private markTutorialStep(stepId: string): void {
    const before = this.state;
    this.state = completeTutorialStep(this.state, stepId);
    if (this.state === before) return;
    this.render();
    void this.persistAuto(false);
  }

  private onTutorialSkip(): void {
    const before = this.state;
    this.state = skipTutorial(this.state);
    if (this.state === before) return;
    this.render();
    void this.persistAuto(false);
  }

  private onTutorialReview(): void {
    const before = this.state;
    this.state = reopenTutorial(this.state);
    this.openDrawer('guide');
    this.render();
    if (this.state !== before) void this.persistAuto(false);
  }

  private closeDrawer(): void {
    const wasOpen = this.drawerEl.classList.contains('is-open');
    this.drawerEl.classList.remove('is-open');
    this.drawerEl.setAttribute('aria-hidden', 'true');
    this.drawerEl.setAttribute('inert', '');
    this.cancelConfirm();
    if (wasOpen) {
      const returnTo = this.drawerReturnFocus;
      this.drawerReturnFocus = null;
      if (returnTo !== null && returnTo.isConnected) returnTo.focus({ preventScroll: true });
    }
  }

  private selectDrawerTab(tab: string): void {
    if (tab !== 'menu') this.cancelConfirm();
    this.drawerEl.dataset.tab = tab;
    for (const tabButton of document.querySelectorAll<HTMLElement>('[data-drawer-tab]')) {
      tabButton.classList.toggle('is-active', tabButton.dataset.drawerTab === tab);
      if (tabButton.classList.contains('drawer-tab')) {
        const selected = tabButton.dataset.drawerTab === tab;
        tabButton.setAttribute('aria-selected', selected ? 'true' : 'false');
        tabButton.tabIndex = selected ? 0 : -1;
      }
    }
    for (const pane of document.querySelectorAll<HTMLElement>('.drawer-pane')) {
      const active = pane.dataset.pane === tab;
      pane.classList.toggle('is-active', active);
      pane.setAttribute('role', 'tabpanel');
      pane.setAttribute('aria-hidden', active ? 'false' : 'true');
    }
  }

  // -------------------------------------------------------------------------
  // 启动与异步操作互斥
  // -------------------------------------------------------------------------

  private async bootstrap(): Promise<void> {
    if (!this.saveLockHeld) {
      this.saveLockHeld = await this.acquireSaveLock();
      if (!this.saveLockHeld) {
        this.showSaveLockOverlay();
        this.setSaveStatus('只读：另一个标签页正在使用存档');
        return;
      }
    }
    const loaded = await this.repo.load(AUTO_SLOT);
    if (loaded.ok) {
      this.state = reconcileState(loaded.state, this.content);
      this.playerSeatId = null;
      this.lastSavedSnapshot = JSON.stringify(this.state);
      this.setSaveStatus(`自动档 第 ${loaded.seq} 代 · ${this.formatSavedAt(loaded.savedAt)}`);
      this.pushLog(`启动时读取自动档（第 ${loaded.seq} 代）`);
      if (loaded.migratedFrom !== null) {
        this.pushLog(`存档已从 v${loaded.migratedFrom} 迁移到 v${loaded.state.schemaVersion}`);
      }
      if (loaded.attempts.length > 0) {
        this.pushLog(`跳过 ${loaded.attempts.length} 个损坏代`);
      }
    } else if (loaded.attempts.length > 0) {
      this.showError(`自动档读取失败：${loaded.error}`);
      this.setSaveStatus(`⚠ 自动档读取失败：${loaded.error}`);
    } else if (loaded.error !== '该槽位没有存档') {
      this.showError(`自动档读取失败：${loaded.error}`);
      this.setSaveStatus(`⚠ 自动档读取失败：${loaded.error}`);
    } else {
      this.lastSavedSnapshot = JSON.stringify(this.state);
      this.setSaveStatus('尚无自动档；跨过下一个时间检查点后会自动保存');
    }
    this.render();
    if (!loaded.ok && loaded.error === '该槽位没有存档') {
      this.openDrawer('guide');
    }
  }

  /** 存档相关操作串行执行，避免「读档/导入尚未完成又推进状态」的竞态。 */
  private async withBusy(task: () => Promise<void>): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.updateNextButton();
    try {
      await task();
    } catch (error) {
      this.showError(`操作失败：${errorMessage(error)}`);
    } finally {
      this.busy = false;
      this.updateNextButton();
    }
  }

  // -------------------------------------------------------------------------
  // 规则操作
  // -------------------------------------------------------------------------

  private async onNextPeriod(): Promise<void> {
    const before = this.state;
    const result = advancePeriod(this.state, this.content, { playerSeated: this.playerSeatId !== null });
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.dialogueNpcId = null;

    const bell = getClassBell(before, this.state);
    if (bell !== null) {
      this.pushLog(bell.text);
      this.showClassBanner(bell.title, bell.text);
      this.audio.play('event');
    }

    for (const event of result.events) {
      if (event.type === 'day-ended') {
        this.pushLog(`第 ${event.day} 天结束。`);
      } else if (event.type === 'event-available') {
        const title = this.content.events.find((item) => item.id === event.eventId)?.title ?? event.eventId;
        this.pushLog(`出现事件：${title}`);
        this.toast(`出现事件：${title}`);
        this.audio.play('event');
        this.closeDrawer();
      } else if (event.type === 'period-advanced') {
        const weekday = getWeekdayLabel(getWeekdayIndex(this.state, this.content));
        this.pushLog(
          `时间来到第 ${event.day} 天 · ${weekday} · ${PERIOD_LABELS[event.period]}`,
        );
      } else if (event.type === 'semester-completed') {
        this.pushLog(`第 ${event.index} 学期结束，学期评价已生成。`);
      }
    }
    if (this.state.social.invitations.some((invitation) => invitation.createdDay === this.state.day && (invitation.status === 'pending' || invitation.status === 'accepted'))) {
      this.queueTutorialTopic('invitation');
    }
    if (this.state.quests.some((quest) => quest.status === 'active')) this.queueTutorialTopic('quest');
    this.announceChanges(before, this.state);
    await this.persistAuto(true);
    this.render();
    if (this.state.finished && this.state.semester.status === 'completed') {
      this.openSemesterSummary();
    }
  }

  private onMove(locationId: string): void {
    if (locationId === this.state.locationId) return;
    const before = this.state;
    const target = this.content.locations[locationId];
    const result = moveToLocation(this.state, this.content, locationId);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.dialogueNpcId = null;
    this.playerSeatId = null;
    this.nearbyObjectId = null;
    if (locationId === 'library') this.queueTutorialTopic('library');
    if (locationId === 'cafeteria') this.queueTutorialTopic('cafeteria');
    let arrivalNpcId: string | null = null;
    if (this.state.period === 'afterSchool') {
      const arrival = resolveInvitationArrival(this.state, this.content);
      if (arrival.npcId !== null) {
        this.state = arrival.state;
        arrivalNpcId = arrival.npcId;
      }
    }
    this.pushLog(`你来到了「${target?.name ?? locationId}」。`);
    this.audio.setScene(target?.theme ?? 'classroom');
    this.announceChanges(before, this.state);
    this.render();
    if (arrivalNpcId !== null) this.openDialogue(arrivalNpcId);
    if (JSON.stringify(before.tutorial) !== JSON.stringify(this.state.tutorial)) {
      void this.persistAuto(false);
    }
  }

  private onAction(actionId: string): void {
    const before = this.state;
    const action = this.content.actions.find((item) => item.id === actionId);
    const result = performAction(this.state, this.content, actionId);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.pushLog(action?.resultText ?? '行动完成');
    this.audio.play('success');
    this.announceChanges(before, this.state);
    this.render();
    if (JSON.stringify(before.tutorial) !== JSON.stringify(this.state.tutorial)) {
      void this.persistAuto(false);
    }
  }

  private onEventChoice(choiceId: string): void {
    const before = this.state;
    const pending = getPendingEvent(this.state, this.content);
    const choice = pending?.choices.find((item) => item.id === choiceId);
    const result = resolveEventChoice(this.state, this.content, choiceId);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.pushLog(choice?.resultText ?? '事件已处理');
    this.audio.play('success');
    for (const event of result.events) {
      if (event.type === 'event-available') {
        const title = this.content.events.find((item) => item.id === event.eventId)?.title ?? event.eventId;
        this.pushLog(`出现事件：${title}`);
      }
    }
    this.announceChanges(before, this.state);
    this.render();
  }

  private openDialogue(npcId: string): void {
    this.dialogueNpcId = npcId;
    this.teacherDialogueOpen = false;
    this.closeDrawer();
    this.renderDialogue();
    this.dialoguePanel.querySelector<HTMLElement>('.close-btn')?.focus({ preventScroll: true });
    const view = getDialogue(this.state, this.content, npcId);
    if (!view.available && view.reason !== null) {
      this.toast(view.reason);
    }
  }

  private closeDialogue(): void {
    this.dialogueNpcId = null;
    this.teacherDialogueOpen = false;
    this.renderDialogue();
  }

  private onDialogueChoice(npcId: string, choiceId: string): void {
    const beforeState = this.state;
    const before = getDialogue(this.state, this.content, npcId);
    const choice = before.dialogue?.choices.find((item) => item.id === choiceId);
    const result = resolveDialogueChoice(this.state, this.content, npcId, choiceId);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.dialogueNpcId = null;
    this.pushLog(choice?.resultText ?? '对话结束');
    this.audio.play('success');
    this.announceChanges(beforeState, this.state);
    if (this.state.quests.some((quest) => quest.status === 'active')) this.queueTutorialTopic('quest');
    this.render();
  }

  /** 班级面板与每日结算产生的额外动态：只把“新增”的班级动态写入记录并提示。 */
  private announceChanges(before: GameState, after: GameState): void {
    const added = newChronicleEntries(before, after);
    for (const entry of added) this.pushLog(entry.text);
    if (added.length > 0) this.toast(added[added.length - 1]!.text);
    if (after.politics.lastElection !== before.politics.lastElection && after.politics.lastElection !== null) {
      this.openDrawer('class');
      this.toast(after.politics.lastElection.summary);
    }
  }

  private applyPoliticsResult(before: GameState, result: { state: GameState; error: string | null; notices: string[] }): void {
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    for (const notice of result.notices) this.pushLog(notice);
    if (result.notices.length > 0) this.toast(result.notices[result.notices.length - 1]!);
    this.audio.play('success');
    this.announceChanges(before, this.state);
    this.render();
  }

  private onDeclare(platform: PlatformId): void {
    this.applyPoliticsResult(this.state, declareCandidacy(this.state, this.content, platform));
  }

  private onPromise(npcId: string): void {
    const before = this.state;
    const result = makeCampaignPromise(this.state, this.content, npcId);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.pushLog(result.notices[0] ?? '已许下竞选承诺');
    this.audio.play('success');
    this.announceChanges(before, this.state);
    this.render();
    void this.persistAuto(false);
  }

  private onPromiseResponse(npcId: string): void {
    const before = this.state;
    const result = respondToPromiseChallenge(this.state, this.content, npcId);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.pushLog(result.notices[0] ?? '已经在班里公开回应了质疑');
    this.audio.play('success');
    this.announceChanges(before, this.state);
    this.render();
    void this.persistAuto(false);
  }

  private onSpeech(): void {
    this.applyPoliticsResult(this.state, giveCampaignSpeech(this.state, this.content));
  }

  private onSmear(): void {
    this.applyPoliticsResult(this.state, spreadSmear(this.state, this.content));
  }

  private onService(): void {
    this.applyPoliticsResult(this.state, performClassService(this.state, this.content));
  }

  private onApplyRole(role: CommitteeRole): void {
    this.applyPoliticsResult(this.state, applyForCommittee(this.state, this.content, role));
  }

  private onDuty(): void {
    this.applyPoliticsResult(this.state, performCommitteeDuty(this.state, this.content));
  }

  private onProposal(id: ProposalId, compromised = false): void {
    this.applyPoliticsResult(this.state, proposePolicy(this.state, this.content, id, compromised));
  }

  private onRecall(): void {
    this.applyPoliticsResult(this.state, proposeRecall(this.state, this.content));
  }

  private onConsultTeacher(): void {
    this.applyPoliticsResult(this.state, consultTeacher(this.state, this.content));
  }

  private onOpenShoot(): void {
    if (this.shootOverlay.isOpen) return;
    const start = startShoot(this.state);
    if (!start.ok || start.session === null) {
      this.showError(start.error ?? '现在无法开始定点投篮');
      return;
    }
    this.closeDrawer();
    this.toast('定点投篮开始：选择出手位置，在力度条进入目标区时出手。');
    this.shootOverlay.open(start.session, (session) => this.onShootFinished(session));
  }

  private onShootFinished(session: ShootSession): void {
    const before = this.state;
    const result = finishShoot(before, this.content, session);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    for (const notice of result.notices) this.pushLog(notice);
    if (result.notices.length > 0) this.toast(result.notices[result.notices.length - 1]!);
    this.audio.play(result.notices[0]?.includes('S 级') || result.notices[0]?.includes('A 级') ? 'win' : 'success');
    this.announceChanges(before, this.state);
    this.render();
  }

  private onOpenDebate(): void {
    if (this.debateOverlay.isOpen) return;
    const start = startDebate(this.state);
    if (!start.ok || start.session === null) {
      this.showError(start.error ?? '现在无法开始课堂发言');
      return;
    }
    this.closeDrawer();
    this.toast('课堂发言开始：读懂每位同学的关切，选一张牌说出口。');
    this.debateOverlay.open(start.session, (session) => this.onDebateFinished(session));
  }

  private onDebateFinished(session: Parameters<typeof finishDebate>[2]): void {
    const before = this.state;
    const result = finishDebate(before, this.content, session);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    for (const notice of result.notices) this.pushLog(notice);
    if (result.notices.length > 0) this.toast(result.notices[result.notices.length - 1]!);
    this.audio.play(result.notices[0]?.includes('S 级') || result.notices[0]?.includes('A 级') || result.notices[0]?.includes('评级 S') || result.notices[0]?.includes('评级 A') ? 'win' : 'success');
    this.announceChanges(before, this.state);
    this.render();
  }

  private onNewGame(): void {
    if (!this.saveLockHeld) {
      this.showError('本页只读：请先取得存档锁，避免覆盖另一个标签页的进度。');
      return;
    }
    if (this.busy) {
      this.toast('正在处理存档，请稍候再开始新游戏。');
      return;
    }
    this.requestConfirm('开始新游戏会替换当前进度（已有自动档/手动档不会被删除）。确定开始吗？', () => this.resetToNewGame());
  }

  private resetToNewGame(): void {
    if (this.busy) return;
    this.debateOverlay.close();
    this.shootOverlay.close();
    this.state = createInitialState(this.content);
    this.dialogueNpcId = null;
    this.playerSeatId = null;
    this.lastSavedSnapshot = JSON.stringify(this.state);
    this.pushLog('已开始新游戏（不会删除已有存档）');
    this.setSaveStatus('当前进度尚未存档；跨过下一个时间检查点后会自动保存');
    const openingSession = classSessionFor(getWeekdayIndex(this.state, this.content), this.state.period);
    const openingTeacher = openingSession === null ? null : getTeacher(openingSession.teacherId);
    this.showClassBanner('上课中', `${openingTeacher?.name ?? '老师'}已经走进教室，站到讲台前。先找一把空椅子坐好——下课时仍未就座会记课堂纪律提醒（纪律 -1、担当 -1）。`);
    this.render();
    this.openDrawer('guide');
  }

  // -------------------------------------------------------------------------
  // 存档
  // -------------------------------------------------------------------------

  private async saveTo(slot: string, label: string): Promise<void> {
    if (!this.saveLockHeld) {
      this.showError('本页只读：请先关闭另一个正在游玩《班级王朝》的标签页并重新检测存档锁。');
      return;
    }
    const saved = await this.repo.save(slot, this.state);
    if (!saved.ok) {
      this.showError(`${label}失败：${saved.error}`);
      return;
    }
    this.lastSavedSnapshot = JSON.stringify(this.state);
    this.setSaveStatus(`${label} 第 ${saved.seq} 代 · ${this.formatSavedAt(saved.savedAt)}`);
    this.pushLog(`${label}成功（第 ${saved.seq} 代）`);
    this.toast(`${label}成功（第 ${saved.seq} 代）`);
  }

  private async onLoad(slot: string, label: string): Promise<void> {
    const loaded = await this.repo.load(slot);
    if (!loaded.ok) {
      this.showError(`${label}读取失败：${loaded.error}`);
      return;
    }
    this.requestConfirm(
      `读取${label}（第 ${loaded.seq} 代，${this.formatSavedAt(loaded.savedAt)}）会替换当前进度；自动档仍保留最近几代。确定读取吗？`,
      () => {
        this.state = reconcileState(loaded.state, this.content);
        this.dialogueNpcId = null;
        this.playerSeatId = null;
        this.lastSavedSnapshot = JSON.stringify(this.state);
        this.pushLog(`读取${label}（第 ${loaded.seq} 代）`);
        if (loaded.migratedFrom !== null) {
          this.pushLog(`存档已从 v${loaded.migratedFrom} 迁移到 v${loaded.state.schemaVersion}`);
        }
        if (loaded.attempts.length > 0) {
          this.pushLog(`有 ${loaded.attempts.length} 代损坏，已回退并读取第 ${loaded.seq} 代`);
        }
        this.setSaveStatus(`读取${label} 第 ${loaded.seq} 代 · ${this.formatSavedAt(loaded.savedAt)}`);
        this.toast(`已读取${label}（第 ${loaded.seq} 代）`);
        this.render();
      },
    );
  }

  /** 每次时段推进自动保存；手动保存/导出也用同一份状态生成新代。 */
  private autoSaveChain: Promise<void> = Promise.resolve();

  private async persistAuto(logSuccess: boolean): Promise<void> {
    if (!this.saveLockHeld) {
      this.setSaveStatus('只读：另一个标签页正在使用存档，改动不会保存');
      return;
    }
    // 教程进度/行动提示等可能在同一次渲染里连续触发自动存档；
    // 串行化，避免同一代 seq 并发写入被存储层拒绝。
    this.autoSaveChain = this.autoSaveChain.then(async () => {
      try {
        if (!this.saveLockHeld) return;
        const saved = await this.repo.save(AUTO_SLOT, this.state);
        if (!saved.ok) {
          this.showError(`自动存档失败：${saved.error}`);
          this.setSaveStatus(`⚠ 自动存档失败：${saved.error}`);
          return;
        }
        this.lastSavedSnapshot = JSON.stringify(this.state);
        this.setSaveStatus(`自动档 第 ${saved.seq} 代 · ${this.formatSavedAt(saved.savedAt)}`);
        if (logSuccess) this.pushLog(`自动存档成功（第 ${saved.seq} 代）`);
      } catch (error) {
        this.showError(`自动存档失败：${errorMessage(error)}`);
        this.setSaveStatus(`⚠ 自动存档失败：${errorMessage(error)}`);
      }
    });
    return this.autoSaveChain;
  }

  /** 关闭/切后台时只在状态确实变化后保存，避免无意义地产生新代。 */
  private async saveCurrentIfChanged(): Promise<void> {
    if (!this.saveLockHeld) return;
    if (this.busy) return;
    if (JSON.stringify(this.state) === this.lastSavedSnapshot) return;
    const saved = await this.repo.save(AUTO_SLOT, this.state);
    if (saved.ok) {
      this.lastSavedSnapshot = JSON.stringify(this.state);
      this.setSaveStatus(`自动档 第 ${saved.seq} 代 · ${this.formatSavedAt(saved.savedAt)}（离开页面时）`);
    }
  }

  private formatSavedAt(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }

  private setSaveStatus(text: string): void {
    this.saveStatusEl.textContent = text;
  }

  private requestConfirm(text: string, action: () => void): void {
    this.pendingConfirm = action;
    this.confirmTextEl.textContent = text;
    this.confirmBarEl.hidden = false;
    this.confirmBarEl.classList.add('is-open');
    this.confirmNoBtn.focus();
  }

  private cancelConfirm(): void {
    if (this.pendingConfirm === null && this.confirmBarEl.hidden) return;
    this.pendingConfirm = null;
    this.confirmBarEl.hidden = true;
    this.confirmBarEl.classList.remove('is-open');
  }

  private resolveConfirm(): void {
    const action = this.pendingConfirm;
    this.pendingConfirm = null;
    this.confirmBarEl.hidden = true;
    this.confirmBarEl.classList.remove('is-open');
    if (action !== null) action();
  }

  private async onExport(): Promise<void> {
    // 导出前先保存当前状态为自动档，保证导出的是“现在”的进度，而不是上一次日终的旧进度。
    const saved = await this.repo.save(AUTO_SLOT, this.state);
    if (!saved.ok) {
      this.showError(`导出前自动保存失败：${saved.error}`);
      return;
    }
    this.lastSavedSnapshot = JSON.stringify(this.state);
    this.setSaveStatus(`自动档 第 ${saved.seq} 代 · ${this.formatSavedAt(saved.savedAt)}`);
    const exported = await this.repo.exportLatest(AUTO_SLOT);
    if (!exported.ok) {
      this.showError(`导出失败：${exported.error}`);
      return;
    }
    const blob = new Blob([exported.text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `class-dynasty-auto-${exported.seq}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.pushLog(`已导出自动档第 ${exported.seq} 代（${exported.text.length} 字符）`);
    this.toast(`已导出自动档第 ${exported.seq} 代`);
  }

  private async onCopySave(): Promise<void> {
    // 先把当前状态保存为自动档；导出的就是“此刻”的进度。复制文本可在 Android WebView
    // 或 iOS PWA 中作为不依赖下载文件的最小备份方式。
    const saved = await this.repo.save(AUTO_SLOT, this.state);
    if (!saved.ok) {
      this.showError(`复制前自动保存失败：${saved.error}`);
      return;
    }
    this.lastSavedSnapshot = JSON.stringify(this.state);
    this.setSaveStatus(`自动档 第 ${saved.seq} 代 · ${this.formatSavedAt(saved.savedAt)}`);
    const exported = await this.repo.exportLatest(AUTO_SLOT);
    if (!exported.ok) {
      this.showError(`复制失败：${exported.error}`);
      return;
    }
    try {
      await navigator.clipboard.writeText(exported.text);
      this.toast('已复制存档文本，请粘贴到安全的地方保存');
      this.pushLog(`已复制存档（第 ${exported.seq} 代，${exported.text.length} 字符）`);
    } catch {
      this.toast('复制失败：请允许剪贴板权限，或改用「导出当前进度」');
      this.pushLog('复制存档失败（剪贴板不可用）');
    }
  }

  private async onImportFile(): Promise<void> {
    const file = this.fileInput.files?.[0];
    if (file === undefined) return;
    let text = '';
    try {
      text = await file.text();
    } catch (error) {
      this.showError(`导入失败：无法读取文件（${errorMessage(error)}）`);
      return;
    } finally {
      this.fileInput.value = '';
    }
    this.requestConfirm('导入会用该文件的内容写入自动档并替换当前进度（旧的自动档代仍会尽量保留）。确定导入吗？', () => {
      void this.withBusy(() => this.importFromText(text));
    });
  }

  private async importFromText(text: string): Promise<void> {
    if (!this.saveLockHeld) {
      this.showError('本页只读：请先取得存档锁，再导入存档。');
      return;
    }
    const imported = await this.repo.importText(text, AUTO_SLOT);
    if (!imported.ok) {
      this.showError(imported.error);
      return;
    }
    this.pushLog(`导入成功，已写入自动档第 ${imported.seq} 代`);

    const loaded = await this.repo.load(AUTO_SLOT);
    if (!loaded.ok) {
      this.showError(`导入后读取自动档失败：${loaded.error}`);
      return;
    }
    this.state = reconcileState(loaded.state, this.content);
    this.dialogueNpcId = null;
    this.playerSeatId = null;
    this.lastSavedSnapshot = JSON.stringify(this.state);
    this.pushLog(`读取自动档（第 ${loaded.seq} 代）`);
    this.setSaveStatus(`导入并读取 第 ${loaded.seq} 代 · ${this.formatSavedAt(loaded.savedAt)}`);
    this.toast(`导入成功（第 ${loaded.seq} 代）`);
    this.render();
  }

  // -------------------------------------------------------------------------
  // 渲染
  // -------------------------------------------------------------------------

  private render(): void {
    const state = this.state;
    const weekday = getWeekdayLabel(getWeekdayIndex(state, this.content));
    const maxAp = this.content.config.actionPoints[state.period] ?? state.actionPoints;
    const locationName = this.content.locations[state.locationId]?.name ?? state.locationId;

    this.dayEl.textContent = `第 ${state.day} 天`;
    this.weekdayEl.textContent = weekday;
    this.periodEl.textContent = PERIOD_LABELS[state.period];
    this.locationNameEl.textContent = locationName;
    this.apEl.textContent = `${state.actionPoints}/${maxAp}`;
    this.energyEl.textContent = String(state.player.energy);
    this.knowledgeEl.textContent = String(state.player.knowledge);
    this.influenceEl.textContent = String(state.player.influence);
    this.weekEl.textContent = `第 ${getWeekNumber(state, this.content)} 周`;
    this.classStateEl.textContent = this.manualMode ? classPhaseLabel(state.period) : scheduleLabelAt(getClockMinutes(state));
    this.clockEl.textContent = clockLabel(getClockMinutes(state));
    this.renderTeacherMarker();
    this.versionEl.textContent = `版本 ${this.content.config.version}`;
    const theme = this.content.locations[state.locationId]?.theme ?? '';
    const badge = SCENE_BADGES[theme];
    this.artBadgeEl.textContent = badge ?? '场景美术待重做';
    this.artBadgeEl.classList.toggle('is-pending', badge === undefined);

    this.renderPower();
    this.renderLocation();
    this.renderEvent();
    this.renderDialogue();
    this.updateNextButton();
    renderClassView(this.classPanelEl, state, this.content, {
      onDeclare: (platform) => this.onDeclare(platform),
      onPromise: (npcId) => this.onPromise(npcId),
      onPromiseResponse: (npcId) => this.onPromiseResponse(npcId),
      onSpeech: () => this.onSpeech(),
      onSmear: () => this.onSmear(),
      onService: () => this.onService(),
      onOpenDebate: () => this.onOpenDebate(),
    });
    renderGuideView(this.guidePanelEl, state, this.content, {
      onOpenTab: (tab) => this.openDrawer(tab),
      onMove: (locationId) => this.onMove(locationId),
      onAdvance: () => this.onAdvance(),
      onInvitation: (invitationId, action) => this.onInvitation(invitationId, action),
      onTutorialSkip: () => this.onTutorialSkip(),
    });
    renderQuestView(this.questPanelEl, state, this.content);
    renderCouncilView(this.councilPanelEl, state, this.content, {
      onApplyRole: (role) => this.onApplyRole(role),
      onDuty: () => this.onDuty(),
      onProposal: (id, compromised) => this.onProposal(id, compromised),
      onRecall: () => this.onRecall(),
      onConsultTeacher: () => this.onConsultTeacher(),
      onOpenShoot: () => this.onOpenShoot(),
    });
    this.audio.setScene(theme);
    this.dispatchView();
    this.showNextTutorialTip();
  }

  private renderPower(): void {
    const power = getPowerSummary(this.state, this.content);
    const counts = el('p', {
      className: 'power-counts',
      text: `支持者 ${power.supporterCount} · 观望者 ${power.neutralCount} · 反对者 ${power.opponentCount}`,
    });
    const groups = [
      { label: '支持者', faction: 'supporter', members: power.supporters },
      { label: '观望者', faction: 'neutral', members: power.neutrals },
      { label: '反对者', faction: 'opponent', members: power.opponents },
    ];
    const list = el('ul', { className: 'power-groups' });
    for (const group of groups) {
      const names = group.members.length === 0 ? '—' : group.members.map((npc) => npc.name).join('、');
      list.append(
        el('li', { className: `power-group ${group.faction}` }, [
          el('span', { className: `faction-tag ${group.faction}`, text: group.label }),
          el('span', { className: 'power-names', text: names }),
        ]),
      );
    }
    const clout = el('p', {
      className: 'power-clout',
      text: `支持者话事权合计 ${power.supporterClout}`,
    });
    this.powerEl.replaceChildren(counts, list, clout);
  }

  private renderLocation(): void {
    const state = this.state;
    const location = this.content.locations[state.locationId];
    const lesson = state.locationId === 'classroom' ? this.currentClassSession(state) : null;
    const seatHint =
      lesson !== null && lesson !== undefined && this.playerSeatId === null
        ? '【课堂】你还没有坐下：点击空椅子（或靠近按 E）坐下；下课仍未就座会记一次课堂纪律提醒。'
        : '';
    const lessonTeacher = lesson === null ? null : getTeacher(lesson.teacherId);
    const lessonSubject = lesson === null
      ? ''
      : lesson.sessionKind === 'homeroom'
        ? '班会'
        : lesson.sessionKind === 'activity'
          ? '科学活动'
          : `${lesson.subject}课`;
    const lessonText = lesson === null || lessonTeacher === null
      ? ''
      : `现在是${getWeekdayLabel(getWeekdayIndex(state, this.content))}${state.period === 'morning' ? '上午' : '下午'}的${lessonSubject}，${lessonTeacher.name}（${lessonTeacher.roleLabel}）在讲台上。${lesson.teacherLine}`;
    this.locationDescriptionEl.textContent = `${seatHint}${lessonText}${location?.description ?? '地点信息缺失。'}`;

    // 出口
    const exitButtons: HTMLButtonElement[] = [];
    for (const exitId of location?.exits ?? []) {
      const target = this.content.locations[exitId];
      const name = target?.name ?? exitId;
      const exitBtn = button(name, {
        className: 'exit-btn',
        dataset: { locationId: exitId },
        attrs: { title: `前往${name}` },
      });
      exitBtn.disabled = state.finished;
      exitBtn.addEventListener('click', () => this.onMove(exitId));
      exitButtons.push(exitBtn);
    }
    this.exitsEl.replaceChildren(
      ...(exitButtons.length > 0
        ? exitButtons
        : [el('p', { className: 'muted empty', text: '这里没有出口。' })]),
    );

    // 在场 NPC
    const npcItems: HTMLLIElement[] = [];
    for (const npcId of getPresentNpcIds(state, this.content)) {
      const npc = state.npcs.find((item) => item.id === npcId);
      if (npc === undefined) continue;
      const dialogue = getDialogue(state, this.content, npcId);
      const plan = planForNpc(state, this.content, npcId);
      const info = el('div', { className: 'npc-info' }, [
        el('span', { className: 'npc-name', text: npc.name }),
        el('span', {
          className: 'npc-stats',
          text: `好感 ${npc.affinity} · 信任 ${npc.trust} · 认可 ${npc.respect} · 心情 ${getMood(state, npcId)}（${describeMood(getMood(state, npcId))}）`,
        }),
        ...(plan === null
          ? []
          : [el('span', { className: 'npc-stats npc-plan', text: `此刻：${activityLabel(plan.activity)} — ${plan.reason}` })]),
      ]);
      const talk = button('交谈', {
        className: 'talk-btn',
        dataset: { npcId },
        attrs: dialogue.reason === null ? {} : { title: dialogue.reason },
      });
      talk.disabled = !dialogue.available;
      talk.addEventListener('click', () => this.openDialogue(npcId));
      const side = el('div', { className: 'npc-side' }, [talk]);
      if (!dialogue.available && dialogue.reason !== null) {
        side.append(el('span', { className: 'reason', text: dialogue.reason }));
      }
      npcItems.push(el('li', { className: 'npc-item', dataset: { npcId } }, [info, side]));
    }
    this.presentNpcsEl.replaceChildren(
      ...(npcItems.length > 0
        ? npcItems
        : [el('li', { className: 'muted empty', text: '这里暂时没有同学。' })]),
    );

    // 当前地点可执行/不可执行行动
    const actionItems = getAvailableActions(state, this.content).map((view) => {
      const actionBtn = button(view.action.name, {
        className: 'action-btn',
        dataset: { actionId: view.action.id },
      });
      actionBtn.disabled = !view.available;
      actionBtn.addEventListener('click', () => this.onAction(view.action.id));
      const head = el('div', { className: 'action-head' }, [
        actionBtn,
        el('span', { className: 'cost', text: `AP ${view.cost}` }),
      ]);
      const parts: Array<Node | string> = [head];
      if (view.action.description.length > 0) {
        parts.push(el('p', { className: 'action-desc', text: view.action.description }));
      }
      if (!view.available && view.reason !== null) {
        parts.push(el('p', { className: 'reason', text: view.reason }));
      }
      return el(
        'li',
        {
          className: `action-item${view.available ? '' : ' unavailable'}`,
          dataset: { actionId: view.action.id },
        },
        parts,
      );
    });
    this.actionsEl.replaceChildren(
      ...(actionItems.length > 0
        ? actionItems
        : [el('li', { className: 'muted empty', text: '当前地点没有可执行的行动。' })]),
    );
  }

  private renderEvent(): void {
    const pending = getPendingEvent(this.state, this.content);
    this.eventBoxEl.classList.toggle('is-open', pending !== null);

    if (pending === null) {
      this.eventPanel.replaceChildren();
      return;
    }

    const title = el('h3', { className: 'event-title', text: pending.title });
    const text = el('p', { className: 'event-text', text: pending.text });
    const list = el('div', { className: 'choice-list' });
    for (const choice of pending.choices) {
      const available = (choice.requires ?? []).every((condition) =>
        evaluateCondition(condition, this.state, this.content, {}),
      );
      const choiceBtn = button(choice.label, {
        className: 'choice-btn event-choice',
        dataset: { choiceId: choice.id },
      });
      choiceBtn.disabled = !available;
      choiceBtn.addEventListener('click', () => this.onEventChoice(choice.id));
      const row = el('div', { className: 'choice-row' }, [choiceBtn]);
      if (!available) row.append(el('span', { className: 'reason', text: '条件未满足' }));
      list.append(row);
    }
    this.eventPanel.replaceChildren(title, text, list);
  }

  private renderDialogue(): void {
    const npcId = this.dialogueNpcId;
    const teacherOpen = this.teacherDialogueOpen && teacherAtPodium(this.state) && this.currentClassSession() !== null;
    if (!teacherOpen) this.teacherDialogueOpen = false;
    this.dialogueBoxEl.classList.toggle('is-open', npcId !== null || teacherOpen);
    if (teacherOpen && npcId === null) {
      this.renderTeacherCard();
      return;
    }
    if (npcId === null) {
      this.dialoguePanel.replaceChildren();
      return;
    }

    const view = getDialogue(this.state, this.content, npcId);
    const name = view.npc?.name ?? view.def?.name ?? npcId;
    const closeBtn = button('×', {
      className: 'close-btn',
      attrs: { 'aria-label': '关闭对话' },
    });
    closeBtn.addEventListener('click', () => this.closeDialogue());
    const header = el('div', { className: 'dialogue-head' }, [
      el('h3', { className: 'dialogue-title', text: name }),
      closeBtn,
    ]);
    const main = el('div', { className: 'dialogue-main' }, [header]);
    if (view.def !== null && view.def.role.length > 0) {
      main.append(el('p', { className: 'dialogue-role', text: view.def.role }));
    }
    if (view.dialogue !== null) {
      main.append(el('p', { className: 'dialogue-text', text: view.greeting ?? view.dialogue.text }));
    }
    if (view.npc !== null) {
      const plan = planForNpc(this.state, this.content, npcId);
      const memories = getMemoriesFor(this.state, npcId).slice(-3).reverse();
      main.append(
        el('p', {
          className: 'dialogue-attitude',
          text: `${view.npc.name}对你的态度：好感 ${view.npc.affinity} · 信任 ${view.npc.trust} · 认可 ${view.npc.respect} · 心情 ${getMood(this.state, npcId)}${plan === null ? '' : ` · 此刻${activityLabel(plan.activity)}`}`,
        }),
      );
      if (memories.length > 0) {
        main.append(
          el('p', {
            className: 'dialogue-memories',
            text: `记忆：${memories.map((memory) => memory.summary).join('；')}`,
          }),
        );
      }
    }
    if (!view.available && view.reason !== null) {
      main.append(el('p', { className: 'reason dialogue-reason', text: `暂时无法交谈：${view.reason}` }));
    }

    const list = el('div', { className: 'choice-list' });
    for (const item of view.choices) {
      const choiceBtn = button(item.choice.label, {
        className: 'choice-btn dialogue-choice',
        dataset: { choiceId: item.choice.id },
      });
      choiceBtn.disabled = !item.available;
      choiceBtn.addEventListener('click', () => this.onDialogueChoice(npcId, item.choice.id));
      const row = el('div', { className: 'choice-row' }, [
        choiceBtn,
        el('span', { className: 'cost', text: `AP ${item.cost}` }),
      ]);
      if (!item.available && item.reason !== null) {
        row.append(el('span', { className: 'reason', text: item.reason }));
      }
      list.append(row);
    }
    if (view.choices.length > 0) main.append(list);

    // 对话头像：角色 PNG 均在本地 assets/art/portraits/ 下；未知角色回退到玩家头像。
    const portraitId = this.content.npcs[npcId] !== undefined ? npcId : 'player';
    const portraitImg = el('img', {
      attrs: {
        src: `assets/art/portraits/${portraitId}.png`,
        alt: `${name} 头像`,
        draggable: 'false',
      },
    });
    portraitImg.addEventListener('error', () => {
      portraitImg.style.visibility = 'hidden';
    });
    const portrait = el('div', { className: 'dialogue-portrait' }, [portraitImg]);
    const layout = el('div', { className: 'dialogue-layout' }, [portrait, main]);
    this.dialoguePanel.replaceChildren(layout);
  }

  private teacherStatusLabel(session: ClassSession | null, seated: boolean): string {
    if (session === null) return '课堂';
    if (session.sessionKind === 'homeroom') return '班会';
    if (session.sessionKind === 'activity') return '活动课';
    return seated ? '讲课中' : '请回座位';
  }

  // -------------------------------------------------------------------------
  // Stage 10：学期总结（modal；关闭后 finished 保持，可通过“查看学期总结”重开）
  // -------------------------------------------------------------------------

  private openSemesterSummary(): void {
    this.queueTutorialTopic('semester');
    const sem = this.state.semester;
    const evaluation = sem.evaluation;
    if (sem.status !== 'completed' || evaluation === null) return;
    this.dialogueNpcId = null;
    this.teacherDialogueOpen = false;
    this.renderDialogue();
    this.closeDrawer();
    this.semesterBoxEl.hidden = false;
    this.semesterBoxEl.setAttribute('aria-hidden', 'false');
    this.renderSemesterSummary();
    this.semesterPanelEl.querySelector<HTMLElement>('.semester-close')?.focus({ preventScroll: true });
  }

  private closeSemesterSummary(): void {
    if (this.semesterBoxEl.hidden) return;
    this.semesterBoxEl.hidden = true;
    this.semesterBoxEl.setAttribute('aria-hidden', 'true');
    if (!this.busy && !this.nextBtn.disabled) this.nextBtn.focus({ preventScroll: true });
    this.showNextTutorialTip();
  }

  private renderSemesterSummary(): void {
    const finalReport = buildFinalReport(this.state);
    if (finalReport !== null) {
      this.renderFinalReport(finalReport);
      return;
    }
    const yearReport = buildYearReport(this.state);
    if (yearReport !== null) {
      this.renderYearReport(yearReport);
      return;
    }
    const sem = this.state.semester;
    const evaluation = sem.evaluation;
    if (evaluation === null) return;
    const closeBtn = button('×', {
      className: 'close-btn semester-close',
      attrs: { 'aria-label': '关闭学期总结' },
    });
    closeBtn.addEventListener('click', () => this.closeSemesterSummary());

    const head = el('div', { className: 'semester-head' }, [
      el('div', {}, [
        el('p', { className: 'semester-kicker', text: `第 ${sem.index} 学期 · 学期总结` }),
        el('h2', { className: 'semester-title', text: '这学期的成长记录' }),
        el('p', { className: 'semester-range', text: `第 ${sem.startDay}–${sem.endDay} 校日 · 共 20 个校日` }),
      ]),
      closeBtn,
    ]);

    const extraTitles = evaluation.titles.slice(1);
    const verdict = el('div', { className: 'semester-verdict' }, [
      el('span', { className: `semester-grade grade-${evaluation.grade.toLowerCase()}`, text: evaluation.grade }),
      el('div', { className: 'semester-verdict-copy' }, [
        el('p', { className: 'semester-verdict-label', text: `综合评级 ${evaluation.grade} · ${evaluation.score} 分` }),
        el('h3', { className: 'semester-main-title', text: evaluation.titles[0] ?? '稳步成长' }),
        ...(extraTitles.length > 0
          ? [el('p', { className: 'semester-extra-titles', text: `附加称号：${extraTitles.join('、')}` })]
          : []),
      ]),
    ]);
    const scoreRow = el('div', { className: 'semester-score-row' }, [
      el('div', { className: 'semester-score' }, [
        el('span', { className: 'semester-score-number', text: String(evaluation.score) }),
        el('span', { className: 'semester-score-unit', text: '分' }),
      ]),
      verdict,
    ]);

    const dims: Array<[keyof typeof evaluation.dimensions, string]> = [
      ['academic', '学习表现'],
      ['influence', '班级影响'],
      ['responsibility', '责任担当'],
      ['reliability', '诚实守信'],
      ['empathy', '友善互助'],
      ['discipline', '课堂纪律'],
    ];
    const dimsWrap = el('div', { className: 'semester-dims' });
    for (const [key, label] of dims) {
      const value = evaluation.dimensions[key];
      const bar = el('div', { className: 'semester-bar' }, [el('span', { className: `semester-bar-fill grade-${evaluation.grade.toLowerCase()}` })]);
      const fill = bar.firstElementChild as HTMLElement | null;
      if (fill !== null) fill.style.width = `${Math.max(0, Math.min(100, value))}%`;
      dimsWrap.append(
        el('div', { className: 'semester-dim' }, [
          el('span', { className: 'semester-dim-label', text: label }),
          bar,
          el('span', { className: 'semester-dim-score', text: String(value) }),
        ]),
      );
    }

    const evidence = el(
      'div',
      { className: 'semester-evidence-block' },
      [
        el('h3', { className: 'semester-section-title', text: '老师看到的依据' }),
        el('ul', { className: 'semester-evidence' }, evaluation.evidence.map((text) => el('li', { text }))),
      ],
    );

    const continueBtn = button('继续下一学期', { className: 'semester-continue' });
    continueBtn.addEventListener('click', () => this.onContinueSemester());
    const restartBtn = button('重新开始', { className: 'semester-restart' });
    restartBtn.addEventListener('click', () => this.onRestartFromSemester());
    const actions = el('div', { className: 'semester-actions' }, [continueBtn, restartBtn]);
    const note = el('p', {
      className: 'semester-note',
      text: '关闭总结后会保持“学期已结束”状态，可再点“查看学期总结”重新打开。继续下一学期会保留你的成长、关系和已通过政策。',
    });

    this.semesterPanelEl.replaceChildren(
      head,
      scoreRow,
      el('p', { className: 'semester-comment', text: semesterComment(evaluation) }),
      el('div', { className: 'semester-section-title', text: '六项表现' }),
      dimsWrap,
      evidence,
      actions,
      note,
    );
  }

  private renderYearReport(report: YearReport): void {
    const closeBtn = button('×', {
      className: 'close-btn semester-close',
      attrs: { 'aria-label': `关闭第 ${report.year} 学年小评` },
    });
    closeBtn.addEventListener('click', () => this.closeSemesterSummary());

    const head = el('div', { className: 'semester-head' }, [
      el('div', {}, [
        el('p', { className: 'semester-kicker', text: `第 ${report.year} 学年 · 学年小评` }),
        el('h2', { className: 'semester-title', text: `第 ${report.year} 学年的成长` }),
        el('p', { className: 'semester-range', text: `第 ${report.startSemester}–${report.endSemester} 学期 · 共 ${report.totalDays} 校日` }),
      ]),
      closeBtn,
    ]);

    const verdict = el('div', { className: 'semester-verdict' }, [
      el('span', { className: `semester-grade grade-${report.overallGrade.toLowerCase()}`, text: report.overallGrade }),
      el('div', { className: 'semester-verdict-copy' }, [
        el('p', { className: 'semester-verdict-label', text: `学年小评 ${report.overallGrade} · ${report.overallScore} 分` }),
        el('h3', { className: 'semester-main-title', text: report.overallTitle }),
        el('p', { className: 'semester-extra-titles', text: '这是一次学年小评；六年级毕业时还会有一次六年毕业大评。' }),
      ]),
    ]);
    const scoreRow = el('div', { className: 'semester-score-row' }, [
      el('div', { className: 'semester-score' }, [
        el('span', { className: 'semester-score-number', text: String(report.overallScore) }),
        el('span', { className: 'semester-score-unit', text: '分' }),
      ]),
      verdict,
    ]);

    const dims: Array<[keyof YearReport['dimensions'], string]> = [
      ['academic', '学习表现'],
      ['influence', '班级影响'],
      ['responsibility', '责任担当'],
      ['reliability', '诚实守信'],
      ['empathy', '友善互助'],
      ['discipline', '课堂纪律'],
    ];
    const dimsWrap = el('div', { className: 'semester-dims' });
    for (const [key, label] of dims) {
      const value = report.dimensions[key];
      const bar = el('div', { className: 'semester-bar' }, [el('span', { className: `semester-bar-fill grade-${report.overallGrade.toLowerCase()}` })]);
      const fill = bar.firstElementChild as HTMLElement | null;
      if (fill !== null) fill.style.width = `${Math.max(0, Math.min(100, value))}%`;
      dimsWrap.append(
        el('div', { className: 'semester-dim' }, [
          el('span', { className: 'semester-dim-label', text: label }),
          bar,
          el('span', { className: 'semester-dim-score', text: String(value) }),
        ]),
      );
    }

    const evidence = el(
      'div',
      { className: 'semester-evidence-block' },
      [
        el('h3', { className: 'semester-section-title', text: '小评依据' }),
        el('ul', { className: 'semester-evidence' }, report.evidence.map((text) => el('li', { text }))),
      ],
    );

    const continueBtn = button(`进入第 ${report.year + 1} 学年`, { className: 'semester-continue' });
    continueBtn.addEventListener('click', () => this.onContinueSemester());
    const restartBtn = button('重新开始', { className: 'semester-restart' });
    restartBtn.addEventListener('click', () => this.onRestartFromSemester());
    const actions = el('div', { className: 'semester-actions' }, [continueBtn, restartBtn]);
    const note = el('p', {
      className: 'semester-note',
      text: `第 ${report.year} 学年结束，先做一次学年小评。继续后会进入第 ${report.year + 1} 学年；第 6 学年结束时进行六年毕业大评。`,
    });

    this.semesterPanelEl.replaceChildren(
      head,
      scoreRow,
      el('div', { className: 'semester-section-title', text: `第 ${report.year} 学年的故事` }),
      el('p', { className: 'semester-comment', text: report.teacherComment }),
      el('div', { className: 'semester-section-title', text: '六项学年表现' }),
      dimsWrap,
      evidence,
      actions,
      note,
    );
  }

  private renderFinalReport(report: FinalReport): void {
    const closeBtn = button('×', {
      className: 'close-btn semester-close',
      attrs: { 'aria-label': '关闭学年总评' },
    });
    closeBtn.addEventListener('click', () => this.closeSemesterSummary());

    const head = el('div', { className: 'semester-head' }, [
      el('div', {}, [
        el('p', { className: 'semester-kicker', text: '六年毕业 · 总评' }),
        el('h2', { className: 'semester-title', text: report.endingTitle }),
        el('p', { className: 'semester-range', text: `第 1–${report.totalDays} 校日 · ${report.years.length} 个学年 · ${report.semesters.length} 个学期` }),
      ]),
      closeBtn,
    ]);

    const verdict = el('div', { className: 'semester-verdict' }, [
      el('span', { className: `semester-grade grade-${report.overallGrade.toLowerCase()}`, text: report.overallGrade }),
      el('div', { className: 'semester-verdict-copy' }, [
        el('p', { className: 'semester-verdict-label', text: `毕业总评 ${report.overallGrade} · ${report.overallScore} 分` }),
        el('h3', { className: 'semester-main-title', text: report.overallTitle }),
        el('p', { className: 'semester-extra-titles', text: report.endingSubtitle }),
      ]),
    ]);
    const scoreRow = el('div', { className: 'semester-score-row' }, [
      el('div', { className: 'semester-score' }, [
        el('span', { className: 'semester-score-number', text: String(report.overallScore) }),
        el('span', { className: 'semester-score-unit', text: '分' }),
      ]),
      verdict,
    ]);

    const dims: Array<[keyof FinalReport['dimensions'], string]> = [
      ['academic', '学习表现'],
      ['influence', '班级影响'],
      ['responsibility', '责任担当'],
      ['reliability', '诚实守信'],
      ['empathy', '友善互助'],
      ['discipline', '课堂纪律'],
    ];
    const dimsWrap = el('div', { className: 'semester-dims' });
    for (const [key, label] of dims) {
      const value = report.dimensions[key];
      const bar = el('div', { className: 'semester-bar' }, [el('span', { className: `semester-bar-fill grade-${report.overallGrade.toLowerCase()}` })]);
      const fill = bar.firstElementChild as HTMLElement | null;
      if (fill !== null) fill.style.width = `${Math.max(0, Math.min(100, value))}%`;
      dimsWrap.append(
        el('div', { className: 'semester-dim' }, [
          el('span', { className: 'semester-dim-label', text: label }),
          bar,
          el('span', { className: 'semester-dim-score', text: String(value) }),
        ]),
      );
    }

    const copies = el(
      'div',
      { className: 'ending-copy' },
      report.endingParagraphs.map((text) => el('p', { className: 'semester-comment', text })),
    );
    const evidence = el(
      'div',
      { className: 'semester-evidence-block' },
      [
        el('h3', { className: 'semester-section-title', text: '总评依据' }),
        el('ul', { className: 'semester-evidence' }, report.evidence.map((text) => el('li', { text }))),
      ],
    );

    const restartBtn = button('重新开始', { className: 'semester-restart' });
    restartBtn.addEventListener('click', () => this.onRestartFromSemester());
    const actions = el('div', { className: 'semester-actions' }, [restartBtn]);
    const note = el('p', {
      className: 'semester-note',
      text: '小学六年（12 个学期）已经结束，这个存档不能再继续下一学期。可以重新开始，体验另一条结局；也可以关闭后随时回来查看毕业总评。',
    });

    this.semesterPanelEl.replaceChildren(
      head,
      scoreRow,
      el('div', { className: 'semester-section-title', text: '六年的故事' }),
      copies,
      el('div', { className: 'semester-section-title', text: '班主任毕业总评' }),
      el('p', { className: 'semester-comment', text: report.teacherComment }),
      el('div', { className: 'semester-section-title', text: '六项毕业总评' }),
      dimsWrap,
      evidence,
      actions,
      note,
    );
  }

  private onContinueSemester(): void {
    if (this.busy) return;
    void this.withBusy(async () => {
      const before = this.state;
      const result = continueSemester(this.state, this.content);
      if (result.error !== null) {
        this.showError(result.error);
        return;
      }
      this.state = result.state;
      this.dialogueNpcId = null;
      this.teacherDialogueOpen = false;
      this.playerSeatId = null;
      this.closeSemesterSummary();
      this.pushLog(`进入第 ${this.state.semester.index} 学期（从第 ${this.state.day} 天开始）。`);
      for (const event of result.events) {
        if (event.type === 'period-advanced') {
          this.pushLog(`时间来到第 ${event.day} 天 · ${PERIOD_LABELS[event.period]}`);
        } else if (event.type === 'event-available') {
          const title = this.content.events.find((item) => item.id === event.eventId)?.title ?? event.eventId;
          this.pushLog(`出现事件：${title}`);
          this.toast(`出现事件：${title}`);
          this.audio.play('event');
        }
      }
      this.announceChanges(before, this.state);
      this.audio.play('event');
      this.render();
      await this.persistAuto(true);
    });
  }

  private onRestartFromSemester(): void {
    this.closeSemesterSummary();
    this.openDrawer('menu');
    this.onNewGame();
  }

  private renderTeacherMarker(): void {
    const session = this.currentClassSession();
    const visible = teacherAtPodium(this.state) && session !== null;
    this.teacherMarkerEl.hidden = !visible;
    if (!visible) {
      this.teacherDialogueOpen = false;
      return;
    }
    const teacher = session === null ? getTeacher('teacher_math') : getTeacher(session.teacherId);
    const seated = this.playerSeatId !== null;
    this.teacherMarkerNameEl.textContent = teacher.name;
    this.teacherMarkerDetailEl.textContent = `${session?.subject ?? '课堂'} · ${teacher.roleLabel} · ${this.teacherStatusLabel(session, seated)}`;
    this.teacherMarkerEl.title = session?.teacherLine ?? `${teacher.name}在讲台上`;
    this.teacherMarkerEl.setAttribute('aria-label', `查看${teacher.name}的课堂信息`);
  }

  /** 点击/键盘激活讲台状态牌：复用 dialogue-box 显示任课老师与课堂台词。 */
  private openTeacherCard(): void {
    if (!teacherAtPodium(this.state) || this.currentClassSession() === null) return;
    this.dialogueNpcId = null;
    this.teacherDialogueOpen = true;
    this.closeDrawer();
    this.renderDialogue();
    this.dialoguePanel.querySelector<HTMLElement>('.close-btn')?.focus({ preventScroll: true });
  }

  private renderTeacherCard(): void {
    const session = this.currentClassSession();
    const teacher = session === null ? getTeacher('teacher_math') : getTeacher(session.teacherId);
    const closeBtn = button('×', {
      className: 'close-btn',
      attrs: { 'aria-label': '关闭老师信息' },
    });
    closeBtn.addEventListener('click', () => this.closeDialogue());
    const header = el('div', { className: 'dialogue-head' }, [
      el('h3', { className: 'dialogue-title', text: teacher.name }),
      closeBtn,
    ]);
    const main = el('div', { className: 'dialogue-main' }, [header]);
    main.append(
      el('p', {
        className: 'dialogue-role',
        text: `${teacher.roleLabel} · ${session?.subject ?? '课堂'} · ${this.teacherStatusLabel(session, this.playerSeatId !== null)}`,
      }),
    );
    main.append(el('p', { className: 'dialogue-text', text: session?.teacherLine ?? '老师正在讲台上。' }));
    if (session?.sessionKind === 'lesson' && this.playerSeatId === null) {
      main.append(el('p', { className: 'reason dialogue-reason', text: '你还没有坐到座位上；下课时若仍未就座，会记一次课堂纪律提醒。' }));
    }
    this.dialoguePanel.replaceChildren(main);
  }

  // -------------------------------------------------------------------------
  // Stage 10：多标签存档锁（Web Locks；不支持时退回 localStorage 租约）
  // -------------------------------------------------------------------------

  private async acquireSaveLock(): Promise<boolean> {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    if (locks !== undefined && typeof locks.request === 'function') {
      try {
        return await new Promise<boolean>((resolve) => {
          void locks.request(this.saveLockName, { mode: 'exclusive', ifAvailable: true }, (lock) => {
            if (lock === null) {
              resolve(false);
              return Promise.resolve();
            }
            resolve(true);
            // 持有锁直到页面关闭；浏览器会在文档卸载时自动释放。
            return new Promise<void>(() => {});
          });
        });
      } catch {
        // 个别环境不支持 Web Locks（如旧 WebView），退回 localStorage 租约。
      }
    }
    return this.acquireSaveLockLease();
  }

  private acquireSaveLockLease(): boolean {
    try {
      const now = Date.now();
      const raw = window.localStorage.getItem(this.saveLockLeaseKey);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as { tabId?: string; expiresAt?: number };
        if (
          parsed.tabId !== this.saveLockTabId &&
          typeof parsed.expiresAt === 'number' &&
          parsed.expiresAt > now
        ) {
          return false;
        }
      }
      window.localStorage.setItem(
        this.saveLockLeaseKey,
        JSON.stringify({ tabId: this.saveLockTabId, expiresAt: now + 8000 }),
      );
      if (this.saveLockHeartbeatTimer === undefined) {
        this.saveLockHeartbeatTimer = window.setInterval(() => {
          try {
            const currentRaw = window.localStorage.getItem(this.saveLockLeaseKey);
            const current = currentRaw === null
              ? null
              : (JSON.parse(currentRaw) as { tabId?: string; expiresAt?: number });
            if (current !== null && current.tabId === this.saveLockTabId) {
              window.localStorage.setItem(
                this.saveLockLeaseKey,
                JSON.stringify({ tabId: this.saveLockTabId, expiresAt: Date.now() + 8000 }),
              );
            } else if (this.saveLockHeld) {
              this.saveLockHeld = false;
              this.showSaveLockOverlay();
            }
          } catch {
            // localStorage 不可用时忽略心跳失败；写入仍有“同代不可覆盖”的底层保护。
          }
        }, 2500);
      }
      window.addEventListener('pagehide', () => {
        try {
          const currentRaw = window.localStorage.getItem(this.saveLockLeaseKey);
          const current = currentRaw === null
            ? null
            : (JSON.parse(currentRaw) as { tabId?: string });
          if (current !== null && current.tabId === this.saveLockTabId) {
            window.localStorage.removeItem(this.saveLockLeaseKey);
          }
        } catch {
          // 忽略
        }
      });
      return true;
    } catch {
      // 环境不提供 localStorage（如受限 WebView）：沿用底层“代不可覆盖”保护。
      return true;
    }
  }

  private showSaveLockOverlay(): void {
    this.saveLockOverlayEl.hidden = false;
    this.saveLockRetryBtn.focus({ preventScroll: true });
    this.setSaveStatus('⚠ 只读：另一个标签页正在使用存档');
    this.tutorialTipEl.hidden = true;
    if (this.tutorialTipTimer !== undefined) {
      window.clearTimeout(this.tutorialTipTimer);
      this.tutorialTipTimer = undefined;
    }
  }

  private hideSaveLockOverlay(): void {
    this.saveLockOverlayEl.hidden = true;
  }

  private async onRetrySaveLock(): Promise<void> {
    if (this.saveLockHeld) {
      this.hideSaveLockOverlay();
      return;
    }
    const acquired = await this.acquireSaveLock();
    if (!acquired) {
      this.setSaveStatus('⚠ 只读：另一个标签页仍在使用存档');
      this.toast('另一个标签页仍在使用存档，请先关闭它。');
      return;
    }
    this.saveLockHeld = true;
    this.hideSaveLockOverlay();
    this.setSaveStatus('已取得存档锁，正在读取最新自动档…');
    await this.withBusy(async () => {
      await this.bootstrap();
    });
  }

  // -------------------------------------------------------------------------
  // Stage 10：首次遇到系统时的非阻断小贴士（Step 2/3 上下文教学）
  // -------------------------------------------------------------------------

  private queueTutorialTopic(topicId: string): void {
    if (this.state.tutorial.status === 'skipped') return;
    if (this.state.tutorial.seenTopics.includes(topicId)) return;
    if (this.tutorialQueue.includes(topicId)) return;
    this.tutorialQueue.push(topicId);
    this.showNextTutorialTip();
  }

  private showNextTutorialTip(): void {
    if (this.tutorialTipTimer !== undefined) return;
    const topicId = this.tutorialQueue[0];
    if (topicId === undefined) return;
    if (this.state.tutorial.status === 'skipped' || this.state.tutorial.seenTopics.includes(topicId)) {
      this.tutorialQueue.shift();
      this.showNextTutorialTip();
      return;
    }
    if (
      !this.semesterBoxEl.hidden ||
      this.state.currentEventId !== null ||
      this.dialogueNpcId !== null ||
      this.teacherDialogueOpen ||
      this.debateOverlay.isOpen ||
      this.shootOverlay.isOpen
    ) {
      return;
    }
    if (!this.classBannerEl.hidden) {
      if (this.tutorialTipRetryTimer === undefined) {
        this.tutorialTipRetryTimer = window.setTimeout(() => {
          this.tutorialTipRetryTimer = undefined;
          this.showNextTutorialTip();
        }, 5400);
      }
      return;
    }
    const topic = TUTORIAL_TOPICS.find((item) => item.id === topicId);
    if (topic === undefined) {
      this.tutorialQueue.shift();
      this.showNextTutorialTip();
      return;
    }
    this.tutorialQueue.shift();
    const before = this.state;
    this.state = markTutorialTopicSeen(this.state, topicId);
    this.tutorialTipTextEl.textContent = topic.text;
    this.tutorialTipEl.hidden = false;
    this.tutorialTipTimer = window.setTimeout(() => {
      this.tutorialTipEl.hidden = true;
      this.tutorialTipTimer = undefined;
      this.showNextTutorialTip();
    }, 8500);
    if (this.state !== before) void this.persistAuto(false);
  }

  private showClassBanner(title: string, text: string): void {
    this.classBannerTitleEl.textContent = title;
    this.classBannerTextEl.textContent = text;
    this.classBannerEl.hidden = false;
    this.classBannerEl.classList.add('show');
    if (this.classBannerTimer !== undefined) window.clearTimeout(this.classBannerTimer);
    this.classBannerTimer = window.setTimeout(() => {
      this.classBannerEl.classList.remove('show');
      this.classBannerEl.hidden = true;
    }, 5200);
  }

  private updateNextButton(): void {
    const completed = this.state.finished && this.state.semester.status === 'completed' && this.state.semester.evaluation !== null;
    if (this.manualMode) {
      this.sleepBtn.hidden = true;
      this.nextBtn.hidden = false;
      if (completed) {
        const final = buildFinalReport(this.state);
        const year = buildYearReport(this.state);
        this.nextBtn.textContent = final !== null ? '查看毕业总评' : year !== null ? '查看学年小评' : '查看学期总结';
        this.nextBtn.disabled = this.busy;
        this.nextBtn.title = final !== null ? '查看六年毕业结局与总评' : year !== null ? `查看第 ${year.year} 学年小评` : `查看第 ${this.state.semester.index} 学期总结`;
        return;
      }
      this.nextBtn.textContent = '下一时段 ▸';
      this.nextBtn.removeAttribute('title');
      this.nextBtn.disabled = this.busy || this.state.currentEventId !== null || this.state.finished;
      return;
    }
    if (completed) {
      const final = buildFinalReport(this.state);
      const year = buildYearReport(this.state);
      this.sleepBtn.hidden = true;
      this.nextBtn.hidden = false;
      this.nextBtn.textContent = final !== null ? '查看毕业总评' : year !== null ? '查看学年小评' : '查看学期总结';
      this.nextBtn.disabled = this.busy;
      this.nextBtn.title = final !== null ? '查看六年毕业结局与总评' : year !== null ? `查看第 ${year.year} 学年小评` : `查看第 ${this.state.semester.index} 学期总结`;
      return;
    }
    this.nextBtn.hidden = true;
    const clock = getClockMinutes(this.state);
    const atAfterSchool = this.state.period === 'afterSchool';
    const atBed = this.isAtBed();
    this.sleepBtn.hidden = !atAfterSchool;
    const hardBusy = this.busy || this.state.currentEventId !== null || this.state.finished;
    if (clock < 18 * 60) {
      this.sleepBtn.disabled = true;
      this.sleepBtn.textContent = '18:00 后可睡觉';
      this.sleepBtn.title = '18:00 放学后，走到家里的床边才能睡觉';
    } else if (!atBed) {
      this.sleepBtn.disabled = true;
      this.sleepBtn.textContent = '到床边才能睡觉';
      this.sleepBtn.title = '要走到家里的床旁边（床的 14 像素内）才能睡觉；22:00 也必须在床边';
    } else if (!canChooseSleep(clock)) {
      this.sleepBtn.disabled = true;
      this.sleepBtn.textContent = '22:00 到了，马上睡';
      this.sleepBtn.title = '到了宵禁时间，时钟停在 22:00；请在床边睡觉';
    } else {
      this.sleepBtn.disabled = hardBusy;
      this.sleepBtn.textContent = hardBusy ? '现在不能睡觉' : '睡觉，进入下一天 ▸';
      this.sleepBtn.title = '在床边提前结束今天，进入下一天';
    }
  }

  private isAtBed(): boolean {
    return this.state.locationId === 'home' && this.nearbyObjectId === 'home-bed';
  }

  // -------------------------------------------------------------------------
  // Stage 1.0.x：连续游戏时钟（默认自动；?manual=1 保留旧的手动推进供回归测试）
  // -------------------------------------------------------------------------

  private currentClassSession(state: GameState = this.state): ClassSession | null {
    if (this.manualMode) {
      return classSessionFor(getWeekdayIndex(state, this.content), state.period);
    }
    return classSessionAt(getWeekdayIndex(state, this.content), getClockMinutes(state));
  }

  private startClockTicker(): void {
    if (this.manualMode || this.clockTimer !== undefined) return;
    this.clockTimer = window.setInterval(() => this.tickClock(), Math.max(500, this.secondsPerGameMinute * 1000));
  }

  private clockPaused(): boolean {
    if (document.hidden || this.busy || this.clockTickRunning) return true;
    if (this.state.finished || this.state.currentEventId !== null) return true;
    if (this.dialogueNpcId !== null || this.teacherDialogueOpen) return true;
    if (this.debateOverlay.isOpen || this.shootOverlay.isOpen) return true;
    if (!this.semesterBoxEl.hidden || !this.saveLockOverlayEl.hidden) return true;
    if (this.drawerEl.classList.contains('is-open')) return true;
    if (!this.tutorialTipEl.hidden) return true;
    const confirm = document.getElementById('confirm-bar');
    if (confirm !== null && confirm.hidden === false) return true;
    return false;
  }

  private tickClock(): void {
    if (this.manualMode || this.clockTickRunning || this.clockPaused()) return;
    const before = this.state;
    const beforeClock = getClockMinutes(before);
    // 22:00 宵禁：不在床边时时钟停在 21:59/22:00，不自动睡；走到床边后才允许进入睡觉。
    if (beforeClock >= DAY_END_CLOCK - 1 && !this.isAtBed()) {
      if (!this.lateNightNoticeShown) {
        this.lateNightNoticeShown = true;
        this.toast('22:00 了，回到床旁边才能睡觉。');
        this.updateNextButton();
      }
      return;
    }
    this.lateNightNoticeShown = false;
    this.clockTickRunning = true;
    try {
      const result = advanceClockMinutes(before, this.content, 1);
      if (result.error !== null || result.state === before) return;
      this.state = result.state;
      this.dialogueNpcId = null;
      this.handleClockTransition(before, result.events);
      this.render();
      if (result.events.length > 0 || crossedScheduleCheckpoint(beforeClock, getClockMinutes(this.state))) {
        void this.persistAuto(false);
      }
      if (this.state.finished && this.state.semester.status === 'completed') this.openSemesterSummary();
    } finally {
      this.clockTickRunning = false;
    }
  }

  private handleClockTransition(before: GameState, events: ReadonlyArray<RuleEvent>): void {
    const bell = getClassBell(before, this.state);
    if (bell !== null) {
      this.pushLog(bell.text);
      this.showClassBanner(bell.title, bell.text);
      this.audio.play('event');
    }
    for (const event of events) {
      if (event.type === 'day-ended') {
        this.pushLog(`第 ${event.day} 天结束。`);
      } else if (event.type === 'event-available') {
        const title = this.content.events.find((item) => item.id === event.eventId)?.title ?? event.eventId;
        this.pushLog(`出现事件：${title}`);
        this.toast(`出现事件：${title}`);
        this.audio.play('event');
        this.closeDrawer();
      } else if (event.type === 'period-advanced') {
        const weekday = getWeekdayLabel(getWeekdayIndex(this.state, this.content));
        this.pushLog(`时间来到第 ${event.day} 天 · ${weekday} · ${PERIOD_LABELS[event.period]}`);
      } else if (event.type === 'semester-completed') {
        this.pushLog(`第 ${event.index} 学期结束，学期评价已生成。`);
      }
    }
    if (this.state.social.invitations.some((invitation) => invitation.createdDay === this.state.day && (invitation.status === 'pending' || invitation.status === 'accepted'))) this.queueTutorialTopic('invitation');
    if (this.state.quests.some((quest) => quest.status === 'active')) this.queueTutorialTopic('quest');
    this.announceChanges(before, this.state);
  }

  private onSleep(): void {
    if (this.manualMode) return;
    if (!this.isAtBed()) {
      this.showError('要走到家里的床边才能睡觉');
      return;
    }
    const before = this.state;
    const result = sleepToNextDay(this.state, this.content);
    if (result.error !== null) {
      this.showError(result.error);
      return;
    }
    this.state = result.state;
    this.dialogueNpcId = null;
    this.handleClockTransition(before, result.events);
    this.render();
    void this.persistAuto(true);
    if (this.state.finished && this.state.semester.status === 'completed') this.openSemesterSummary();
  }

  private renderLog(): void {
    this.logEl.replaceChildren(
      ...this.logLines.map((line) => el('li', { text: line })),
    );
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  private pushLog(message: string): void {
    this.logLines.push(message);
    if (this.logLines.length > MAX_LOG_LINES) {
      this.logLines.splice(0, this.logLines.length - MAX_LOG_LINES);
    }
    this.renderLog();
  }

  private showError(message: string): void {
    this.toast(message);
    this.pushLog(message);
    this.audio.play('error');
  }

  private toast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    if (this.toastTimer !== undefined) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, TOAST_MS);
  }

  // -------------------------------------------------------------------------
  // 向 Phaser 场景派发当前视图
  // -------------------------------------------------------------------------

  private currentView(): CampusView {
    const state = this.state;
    const location = this.content.locations[state.locationId];
    const npcs = getPresentNpcIds(state, this.content).flatMap((npcId) => {
      const npc = state.npcs.find((item) => item.id === npcId);
      const name = npc?.name ?? this.content.npcs[npcId]?.name;
      return name === undefined ? [] : [{ id: npcId, name }];
    });
    const exits = (location?.exits ?? []).flatMap((exitId) => {
      const target = this.content.locations[exitId];
      return target === undefined ? [] : [{ id: exitId, name: target.name }];
    });
    return {
      locationId: state.locationId,
      theme: location?.theme ?? 'classroom',
      locationName: location?.name ?? state.locationId,
      npcs,
      exits,
      playerSeatId: this.playerSeatId,
    };
  }

  private dispatchView(): void {
    window.dispatchEvent(
      new CustomEvent<CampusView>(CAMPUS_EVENTS.view, { detail: this.currentView() }),
    );
  }
}
