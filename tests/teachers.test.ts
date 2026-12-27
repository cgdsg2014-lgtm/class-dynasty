import { describe, expect, it } from 'vitest';
import { CLASS_SESSIONS, classSessionFor } from '../src/content/classLife';
import { TEACHERS, getTeacher, type TeacherId } from '../src/content/teachers';

describe('Stage 10 三师与课程映射', () => {
  it('只有三位老师：数学兼班主任、语文、英语；不设第四位科学老师', () => {
    expect(Object.keys(TEACHERS)).toHaveLength(3);
    expect(TEACHERS.teacher_math.name).toBe('陈老师');
    expect(TEACHERS.teacher_math.roleLabel).toBe('班主任');
    expect(TEACHERS.teacher_math.subjects).toContain('数学');
    expect(TEACHERS.teacher_math.subjects).toContain('科学活动');
    expect(TEACHERS.teacher_math.subjects).toContain('班会');
    expect(TEACHERS.teacher_chinese.name).toBe('林老师');
    expect(TEACHERS.teacher_english.name).toBe('周老师');
    expect(getTeacher('teacher_math')).toBe(TEACHERS.teacher_math);
  });

  it('10 节课全部映射到三位老师；科学活动与班会由班主任组织', () => {
    expect(CLASS_SESSIONS).toHaveLength(10);
    for (const session of CLASS_SESSIONS) {
      expect(Object.prototype.hasOwnProperty.call(TEACHERS, session.teacherId)).toBe(true);
      expect(session.sessionKind === 'lesson' || session.sessionKind === 'activity' || session.sessionKind === 'homeroom').toBe(true);
      if (session.subject === '科学活动') {
        expect(session.teacherId).toBe('teacher_math');
        expect(session.sessionKind).toBe('activity');
      }
      if (session.subject === '班会') {
        expect(session.teacherId).toBe('teacher_math');
        expect(session.sessionKind).toBe('homeroom');
      }
      if (session.subject === '语文') {
        expect(session.teacherId).toBe('teacher_chinese');
        expect(session.sessionKind).toBe('lesson');
      }
      if (session.subject === '数学') {
        expect(session.teacherId).toBe('teacher_math');
        expect(session.sessionKind).toBe('lesson');
      }
      if (session.subject === '英语') {
        expect(session.teacherId).toBe('teacher_english');
        expect(session.sessionKind).toBe('lesson');
      }
    }
  });

  it('保持原 10 节课表的科目分布，只调整教师归属', () => {
    const expected: Array<[number, 'morning' | 'afternoon', string, TeacherId, 'lesson' | 'activity' | 'homeroom']> = [
      [0, 'morning', '语文', 'teacher_chinese', 'lesson'],
      [0, 'afternoon', '数学', 'teacher_math', 'lesson'],
      [1, 'morning', '英语', 'teacher_english', 'lesson'],
      [1, 'afternoon', '科学活动', 'teacher_math', 'activity'],
      [2, 'morning', '数学', 'teacher_math', 'lesson'],
      [2, 'afternoon', '语文', 'teacher_chinese', 'lesson'],
      [3, 'morning', '英语', 'teacher_english', 'lesson'],
      [3, 'afternoon', '班会', 'teacher_math', 'homeroom'],
      [4, 'morning', '科学活动', 'teacher_math', 'activity'],
      [4, 'afternoon', '班会', 'teacher_math', 'homeroom'],
    ];
    for (const [weekday, period, subject, teacherId, sessionKind] of expected) {
      const session = classSessionFor(weekday, period);
      expect(session).not.toBeNull();
      expect(session?.subject).toBe(subject);
      expect(session?.teacherId).toBe(teacherId);
      expect(session?.sessionKind).toBe(sessionKind);
    }
  });
});
