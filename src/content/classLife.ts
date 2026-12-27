import { classSlotAt } from '../core/clock';
import type { Period } from '../core/types';
import type { ClassSessionKind, TeacherId } from './teachers';

/**
 * 正式课程与课堂氛围内容（Stage 1.0.x：每天六节课）。
 * 上午：第 1/2/3 节（08:00–10:20，40 分钟一节 + 10 分钟课间）；
 * 下午：第 4/5/6 节（13:30–15:50，40 分钟一节 + 10 分钟课间）。
 * 三师：数学兼班主任陈老师 / 语文林老师 / 英语周老师；科学活动与班会由陈老师组织。
 */
export interface ClassSession {
  /** 0 = 周一 … 4 = 周五 */
  weekday: number;
  /** 第几节课（1–6） */
  slot: 1 | 2 | 3 | 4 | 5 | 6;
  period: 'morning' | 'afternoon';
  subject: string;
  teacherId: TeacherId;
  sessionKind: ClassSessionKind;
  teacherLine: string;
}

const SUBJECT_TEACHER: Record<string, TeacherId> = {
  语文: 'teacher_chinese',
  数学: 'teacher_math',
  英语: 'teacher_english',
  科学活动: 'teacher_math',
  班会: 'teacher_math',
};

const SUBJECT_LINES: Record<string, string> = {
  语文: '先默读一遍课文，把不懂的句子画出来，我们一句一句看。',
  数学: '这道题的第二种解法，谁愿意来讲台上写给大家看？',
  英语: '先跟着我读一遍单词，注意重音，别急着往下翻。',
  科学活动: '实验记录单先写好预测，再动手；别怕结果和你想的不一样。',
  班会: '今天不急着讲课，先聊聊班里最近发生的事，每个人都有发言的机会。',
};

/** 每周六节课的课程表（每个位置都读取同一套教师/活动类型，不新增第四位老师）。 */
const WEEK_SLOTS: ReadonlyArray<ReadonlyArray<string>> = [
  ['语文', '数学', '英语', '数学', '语文', '班会'], // 周一
  ['英语', '语文', '数学', '英语', '科学活动', '数学'], // 周二
  ['数学', '英语', '语文', '语文', '数学', '英语'], // 周三
  ['英语', '数学', '语文', '班会', '科学活动', '英语'], // 周四
  ['科学活动', '语文', '数学', '班会', '英语', '语文'], // 周五
];

function kindOf(subject: string): ClassSessionKind {
  if (subject === '科学活动') return 'activity';
  if (subject === '班会') return 'homeroom';
  return 'lesson';
}

export const CLASS_SESSIONS: ClassSession[] = WEEK_SLOTS.flatMap((subjects, weekday) =>
  subjects.map((subject, index) => {
    const slot = (index + 1) as ClassSession['slot'];
    return {
      weekday,
      slot,
      period: slot <= 3 ? 'morning' : 'afternoon',
      subject,
      teacherId: SUBJECT_TEACHER[subject] ?? 'teacher_math',
      sessionKind: kindOf(subject),
      teacherLine: SUBJECT_LINES[subject] ?? '大家把书翻开，我们开始上课。',
    };
  }),
);

/** 兼容旧调用：按规则时段取该时段第一节（导入/旧测试/手动模式）。 */
export function classSessionFor(weekday: number, period: Period): ClassSession | null {
  if (period === 'afterSchool') return null;
  return CLASS_SESSIONS.find((item) => item.weekday === weekday && item.period === period) ?? null;
}

/** 按游戏内分钟取当前正式课（课间/自由活动返回 null）。 */
export function classSessionAt(weekday: number, clockMinutes: number): ClassSession | null {
  const slot = classSlotAt(clockMinutes);
  if (slot === null) return null;
  return CLASS_SESSIONS.find((item) => item.weekday === weekday && item.slot === slot.slot) ?? null;
}

/** 按节次取课程（教师状态牌/测试用）。 */
export function classSessionBySlot(weekday: number, slot: number): ClassSession | null {
  return CLASS_SESSIONS.find((item) => item.weekday === weekday && item.slot === slot) ?? null;
}
