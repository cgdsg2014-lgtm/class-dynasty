/**
 * 「三席说服」课堂发言小游戏弹窗：仅负责交互与展示，规则全部在 core/debate.ts。
 * 采用大号按钮与卡片布局，鼠标/触屏均可完成；Esc 或「先不发言」可随时退出（不扣 AP）。
 */
import {
  DEBATE_GRADES,
  DEBATE_ROUNDS,
  cardById,
  cardGainForRound,
  currentDebateRound,
  debateGrade,
  debateTotal,
  playDebateCard,
  redrawWeakestCard,
  type DebateAudience,
  type DebateSession,
} from '../core/debate';
import { button, el, mustGet } from './dom';

type FinishedHandler = (session: DebateSession) => void;

const AUDIENCE_LABEL: Record<DebateAudience, string> = {
  a: '同学A · 学风',
  c: '同学C · 公平',
  b: '同学B · 气氛',
};

export class DebateOverlay {
  private readonly root: HTMLElement;
  private session: DebateSession | null = null;
  private onFinished: FinishedHandler | null = null;

  constructor() {
    this.root = mustGet<HTMLElement>('minigame-box');
  }

  get isOpen(): boolean {
    return this.session !== null;
  }

  open(session: DebateSession, onFinished: FinishedHandler): void {
    this.session = session;
    this.onFinished = onFinished;
    this.root.classList.add('is-open');
    this.render();
  }

  close(): void {
    this.session = null;
    this.onFinished = null;
    this.root.classList.remove('is-open');
    this.root.replaceChildren();
  }

  private render(): void {
    const session = this.session;
    if (session === null) return;
    const prompt = currentDebateRound(session);
    const total = debateTotal(session);
    const grade = session.finished ? debateGrade(session) : null;

    const closeBtn = button('先不发言', { className: 'minigame-cancel', dataset: { action: 'cancel-debate' } });
    closeBtn.addEventListener('click', () => this.close());
    const head = el('div', { className: 'minigame-head' }, [
      el('div', {}, [
        el('span', { className: 'minigame-kicker', text: 'CLASS SPEECH · 课堂发言挑战' }),
        el('h2', { className: 'minigame-title', text: '三席说服' }),
      ]),
      closeBtn,
    ]);

    const intro = el('p', {
      className: 'minigame-desc',
      text: '三轮发言，三位同学各有各的关切。从手牌里选一张最应景的话说出口；切中当轮关切会额外加分。每局可以换掉一张最弱的牌。',
    });

    // 三位听众的支持度
    const meters = el('div', { className: 'minigame-meters' });
    for (const audience of ['a', 'c', 'b'] as DebateAudience[]) {
      const bar = el('div', { className: 'meter-fill' });
      bar.style.width = `${Math.min(100, (session.favor[audience] / 15) * 100)}%`;
      const isFocus = prompt?.audience === audience && !session.finished;
      meters.append(
        el('div', { className: `meter-row${isFocus ? ' is-focus' : ''}`, dataset: { audience } }, [
          el('div', { className: 'meter-top' }, [
            el('span', { className: 'meter-name', text: AUDIENCE_LABEL[audience] }),
            el('strong', { className: 'meter-value', text: `${session.favor[audience]} / 15` }),
          ]),
          el('div', { className: 'meter-track' }, [bar]),
        ]),
      );
    }

    const promptBlock = prompt === null
      ? el('div', { className: 'minigame-result' })
      : el('div', { className: 'minigame-prompt' }, [
          el('div', { className: 'prompt-meta', text: `第 ${session.round + 1} / ${DEBATE_ROUNDS.length} 轮 · ${prompt.speakerName} 关心「${prompt.topic}」` }),
          el('p', { className: 'prompt-text', text: prompt.prompt }),
        ]);

    if (prompt === null) {
      // 结束：展示评级、支持度与奖励
      const finalGrade = grade ?? 'C';
      const info = DEBATE_GRADES[finalGrade];
      const finishBtn = button('收下评价，离开讲台', { className: 'choice-btn minigame-finish', dataset: { action: 'finish-debate' } });
      finishBtn.addEventListener('click', () => {
        const current = this.session;
        const handler = this.onFinished;
        this.close();
        if (current !== null && handler !== null) handler(current);
      });
      promptBlock.append(
        el('div', { className: `grade-badge grade-${finalGrade.toLowerCase()}` }, [
          el('span', { className: 'grade-letter', text: finalGrade }),
          el('div', {}, [
            el('strong', { text: `「${info.title}」` }),
            el('p', { className: 'grade-comment', text: info.comment }),
          ]),
        ]),
        el('p', { className: 'grade-rewards', text: `总支持度 ${total} / 45 · ${info.rewards}` }),
        el('p', { className: 'grade-note', text: '结算将消耗 1 AP 与 3 精力；评价会真实影响学业、影响力、担当/体谅和三位同学对你的认可（进而影响竞选投票）。' }),
        finishBtn,
      );
    }

    // 手牌
    const hand = el('div', { className: 'debate-hand' });
    if (!session.finished) {
      session.hand.forEach((cardId, index) => {
        const card = cardById(cardId);
        const { gain, focusBonus } = cardGainForRound(card, session.round);
        const cardBtn = button('', { className: 'debate-card', dataset: { cardId, handIndex: String(index) } });
        const valueChips = el('div', { className: 'card-values' }, [
          el('span', { className: `card-chip${gain.a >= 3 ? ' strong' : ''}`, text: `A +${gain.a}` }),
          el('span', { className: `card-chip${gain.c >= 3 ? ' strong' : ''}`, text: `C +${gain.c}` }),
          el('span', { className: `card-chip${gain.b >= 3 ? ' strong' : ''}`, text: `B +${gain.b}` }),
        ]);
        cardBtn.append(
          el('span', { className: 'card-index', text: `${index + 1}` }),
          el('strong', { className: 'card-title', text: card.title }),
          el('span', { className: 'card-text', text: card.text }),
          valueChips,
          ...(focusBonus > 0 ? [el('span', { className: 'card-focus', text: '切中当轮关切 +1' })] : []),
        );
        cardBtn.addEventListener('click', () => this.play(index));
        hand.append(cardBtn);
      });
    }

    const redrawBtn = button(
      session.redrawUsed ? '已换过牌' : '换掉一张不太应景的牌（每局 1 次）',
      { className: 'minigame-redraw', dataset: { action: 'redraw-debate' } },
    );
    redrawBtn.disabled = session.redrawUsed || session.finished || session.deck.length === 0;
    redrawBtn.addEventListener('click', () => {
      if (this.session === null) return;
      this.session = redrawWeakestCard(this.session);
      this.render();
    });

    const feedback = el('ol', { className: 'debate-feedback' });
    for (const line of session.feedback.slice(-3)) feedback.append(el('li', { text: line }));

    const footer = el('div', { className: 'minigame-footer' }, [
      el('p', { className: 'minigame-total', text: `当前总支持度 ${total} / 45` }),
      redrawBtn,
    ]);

    this.root.replaceChildren(
      el('div', { className: 'minigame-frame' }, [
        head,
        el('div', { className: 'minigame-body' }, [intro, meters, promptBlock, hand, footer, feedback]),
      ]),
    );
  }

  private play(index: number): void {
    if (this.session === null) return;
    this.session = playDebateCard(this.session, index);
    this.render();
  }
}

export const DEBATE_KEYBOARD_HINT = '点击卡牌即可发言；PC/Android 操作一致';
export const _DEBATE_ROUNDS_FOR_UI = DEBATE_ROUNDS;
