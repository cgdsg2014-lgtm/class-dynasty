/**
 * 操场小游戏「定点投篮」实时弹窗：纯 core 规则 + requestAnimationFrame 力度条动画。
 * 5 次出手；选择罚球/中投/三分后在移动的力度条上出手，停在目标区即命中。
 * 退出（未结算）不扣 AP；结算由 App 调用 core/shoot.finishShoot。
 */
import {
  SHOOT_ATTEMPTS,
  SHOOT_ORDER,
  SHOOT_TYPES,
  resolveShot,
  shootGrade,
  shootGradeInfo,
  shootWindow,
  type ShootSession,
  type ShootType,
} from '../core/shoot';
import { button, el, mustGet } from './dom';

type FinishedHandler = (session: ShootSession) => void;

export class ShootOverlay {
  private readonly root: HTMLElement;
  private session: ShootSession | null = null;
  private onFinished: FinishedHandler | null = null;
  private raf = 0;
  private startAt = 0;
  private marker = 50;
  private markerEl: HTMLElement | null = null;
  private lastMessage = '选择你的出手位置，在力度条进入亮色目标区时点击「出手」。';

  constructor() {
    this.root = mustGet<HTMLElement>('minigame-box');
  }

  get isOpen(): boolean {
    return this.session !== null;
  }

  open(session: ShootSession, onFinished: FinishedHandler): void {
    this.session = session;
    this.onFinished = onFinished;
    this.startAt = performance.now();
    this.marker = 50;
    this.root.classList.add('is-open');
    this.render();
    this.raf = requestAnimationFrame((now) => this.tick(now));
  }

  close(): void {
    if (this.raf !== 0) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.session = null;
    this.onFinished = null;
    this.markerEl = null;
    this.root.classList.remove('is-open');
    this.root.replaceChildren();
  }

  private periodFor(session: ShootSession): number {
    return Math.max(760, 1550 - session.attempt * 110);
  }

  private tick(now: number): void {
    const session = this.session;
    if (session === null || session.finished) return;
    const phase = ((now - this.startAt) % this.periodFor(session)) / this.periodFor(session);
    const triangle = phase <= 0.5 ? phase * 2 : (1 - phase) * 2;
    this.marker = Math.round(triangle * 100);
    if (this.markerEl !== null) this.markerEl.style.left = `${this.marker}%`;
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  private resetMarkerClock(): void {
    this.startAt = performance.now();
    this.marker = 50;
  }

  private shoot(shot: ShootType): void {
    const session = this.session;
    if (session === null || session.finished) return;
    const result = resolveShot(session, shot, this.marker);
    if (result.error !== null || result.record === null) {
      this.lastMessage = result.error ?? '出手失败';
      this.render();
      return;
    }
    this.session = result.session;
    const r = result.record;
    const info = SHOOT_TYPES[shot];
    this.lastMessage = r.made
      ? `命中！${info.name} ${r.points} 分（出手 ${r.marker}，目标中心 ${r.center}）。`
      : `偏了——${info.name}出手点 ${r.marker}，目标区间 ${r.center - info.halfWidth}..${r.center + info.halfWidth}，这次没有得分。`;
    this.resetMarkerClock();
    this.render();
    if (!this.session.finished) {
      // 下一球重新计时
      if (this.raf !== 0) cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame((t) => this.tick(t));
    }
  }

  private render(): void {
    const session = this.session;
    if (session === null) return;
    const closeBtn = button('先不投了', { className: 'minigame-cancel', dataset: { action: 'cancel-shoot' } });
    closeBtn.addEventListener('click', () => this.close());
    const head = el('div', { className: 'minigame-head' }, [
      el('div', {}, [
        el('span', { className: 'minigame-kicker', text: 'PLAYGROUND · 操场定点投篮' }),
        el('h2', { className: 'minigame-title', text: '课间投篮' }),
      ]),
      closeBtn,
    ]);
    const intro = el('p', { className: 'minigame-desc', text: '五次出手。罚球 1 分、命中区最宽；中投 2 分；三分 3 分、命中区最窄。选好出手位置后，力度条的亮点会来回移动——看准目标区再按「出手」！' });

    const scoreRow = el('div', { className: 'shoot-status' }, [
      el('span', { className: 'pill pill-gold', text: `第 ${Math.min(session.attempt + 1, SHOOT_ATTEMPTS)} / ${SHOOT_ATTEMPTS} 次出手` }),
      el('strong', { className: 'minigame-total', text: `当前得分 ${session.total} / 15` }),
    ]);

    if (session.finished) {
      const grade = shootGrade(session.total);
      const info = shootGradeInfo(grade);
      const finishBtn = button('收下战绩，离开球场', { className: 'choice-btn minigame-finish', dataset: { action: 'finish-shoot' } });
      finishBtn.addEventListener('click', () => {
        const current = this.session;
        const handler = this.onFinished;
        this.close();
        if (current !== null && handler !== null) handler(current);
      });
      const shotList = el('ol', { className: 'debate-feedback' });
      for (const shot of session.shots) {
        shotList.append(el('li', { text: `第 ${shot.attempt + 1} 球 · ${SHOOT_TYPES[shot.shot].name}：出手点 ${shot.marker}（目标中心 ${shot.center}）→ ${shot.made ? `命中 +${shot.points}` : '未中'}` }));
      }
      this.root.replaceChildren(el('div', { className: 'minigame-frame' }, [
        head,
        el('div', { className: 'minigame-body' }, [
          intro,
          scoreRow,
          el('div', { className: 'minigame-result' }, [
            el('div', { className: `grade-badge grade-${grade.toLowerCase()}` }, [
              el('span', { className: 'grade-letter', text: grade }),
              el('div', {}, [el('strong', { text: `「${info.title}」 ${session.total}/15 分` }), el('p', { className: 'grade-comment', text: info.comment })]),
            ]),
            el('p', { className: 'grade-rewards', text: info.rewards }),
            el('p', { className: 'grade-note', text: '结算消耗 1 AP 与 3 精力。评价会真实影响影响力、担当、同学B的好感/认可与记忆（进而影响竞选与委托「给班级活动热场」）。' }),
            shotList,
            finishBtn,
          ]),
        ]),
      ]));
      return;
    }

    const body: Array<Node | string> = [intro, scoreRow];
    const actionArea = el('div', { className: 'shoot-action' });
    for (const shot of SHOOT_ORDER) {
      const info = SHOOT_TYPES[shot];
      const win = shootWindow(session, shot);
      const btn = button(`出手 · ${info.name}（${info.points}分）`, { className: 'choice-btn shoot-btn', dataset: { shot } });
      btn.title = info.hint;
      btn.addEventListener('click', () => this.shoot(shot));
      const minPct = Math.max(0, win.min);
      const maxPct = Math.min(100, win.max);
      const target = el('div', { className: 'shoot-target', dataset: { shot } });
      target.style.left = `${minPct}%`;
      target.style.width = `${maxPct - minPct}%`;
      const centerMark = el('div', { className: 'shoot-target-center' });
      centerMark.style.left = `${win.center}%`;
      const bar = el('div', { className: 'shoot-bar' }, [target, centerMark]);
      const lbl = el('div', { className: 'shoot-type-head' }, [
        el('strong', { text: `${info.name} · ${info.points} 分` }),
        el('span', { className: 'platform-target', text: `目标区间 ${win.min}..${win.max}（中心 ${win.center}）` }),
      ]);
      actionArea.append(el('div', { className: 'shoot-type-row', dataset: { shot } }, [lbl, bar, btn]));
    }
    // 当前力度条 + 上一次结果
    const marker = el('div', { className: 'shoot-marker', dataset: { action: 'shoot-marker' } });
    marker.style.left = `${this.marker}%`;
    this.markerEl = marker;
    body.push(
      el('div', { className: 'shoot-power' }, [
        el('div', { className: 'shoot-type-head' }, [el('strong', { text: '当前力度条' }), el('span', { className: 'platform-target', text: '亮点落在亮色区间内出手即命中' })]),
        el('div', { className: 'shoot-track' }, [marker]),
      ]),
      actionArea,
      el('p', { className: 'debate-feedback-inline', text: this.lastMessage }),
    );
    this.root.replaceChildren(el('div', { className: 'minigame-frame' }, [head, el('div', { className: 'minigame-body' }, body)]));
  }
}
