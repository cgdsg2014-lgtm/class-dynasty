import type { Period } from '../core/types';
import type { ClassSessionKind, TeacherId } from './teachers';

/**
 * 正式课程与课堂氛围内容：每周 5 天 × 上午/下午两节课。
 * 三师（数学兼班主任/语文/英语）的课堂状态随这些课程切换，让校园日常不只是数值结算；
 * 科学活动与班会由班主任陈老师组织，不新增第四位老师。
 */
export interface ClassSession {
  /** 0 = 周一 … 4 = 周五 */
  weekday: number;
  period: 'morning' | 'afternoon';
  subject: string;
  /** Stage 10：任课老师；科学活动与班会归班主任陈老师，不设第四位老师。 */
  teacherId: TeacherId;
  /** lesson=普通课程；activity=科学活动；homeroom=班会。 */
  sessionKind: ClassSessionKind;
  /** 任课老师在讲台上的一句课堂开场/提示。 */
  teacherLine: string;
}

export const CLASS_SESSIONS: ClassSession[] = [
  { weekday: 0, period: 'morning', subject: '语文', teacherId: 'teacher_chinese', sessionKind: 'lesson', teacherLine: '先默读一遍课文，把不懂的句子画出来，我们一句一句看。' },
  { weekday: 0, period: 'afternoon', subject: '数学', teacherId: 'teacher_math', sessionKind: 'lesson', teacherLine: '这道题的第二种解法，谁愿意来讲台上写给大家看？' },
  { weekday: 1, period: 'morning', subject: '英语', teacherId: 'teacher_english', sessionKind: 'lesson', teacherLine: '先跟着我读一遍单词，注意重音，别急着往下翻。' },
  { weekday: 1, period: 'afternoon', subject: '科学活动', teacherId: 'teacher_math', sessionKind: 'activity', teacherLine: '实验记录单先写好预测，再动手；别怕结果和你想的不一样。' },
  { weekday: 2, period: 'morning', subject: '数学', teacherId: 'teacher_math', sessionKind: 'lesson', teacherLine: '昨天错得最多的那道题，我们一起把它拆开看。' },
  { weekday: 2, period: 'afternoon', subject: '语文', teacherId: 'teacher_chinese', sessionKind: 'lesson', teacherLine: '这段文字不长，但每一句都有它的用处，我们慢慢读。' },
  { weekday: 3, period: 'morning', subject: '英语', teacherId: 'teacher_english', sessionKind: 'lesson', teacherLine: '听力开始前先看题，抓住关键词，不要被一两个生词绊住。' },
  { weekday: 3, period: 'afternoon', subject: '班会', teacherId: 'teacher_math', sessionKind: 'homeroom', teacherLine: '今天不急着讲课，先聊聊班里最近发生的事，每个人都有发言的机会。' },
  { weekday: 4, period: 'morning', subject: '科学活动', teacherId: 'teacher_math', sessionKind: 'activity', teacherLine: '今天的小组实验按值日表轮换，组长先检查器材，再开始。' },
  { weekday: 4, period: 'afternoon', subject: '班会', teacherId: 'teacher_math', sessionKind: 'homeroom', teacherLine: '这一周的班级情况我逐条说一遍，做得好的记住，没做好的下周补上。' },
];

export function classSessionFor(weekday: number, period: Period): ClassSession | null {
  if (period === 'afterSchool') return null;
  return CLASS_SESSIONS.find((item) => item.weekday === weekday && item.period === period) ?? null;
}
