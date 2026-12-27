import { describe, expect, it } from 'vitest';
import { CLASS_SESSIONS, classSessionAt, classSessionBySlot, classSessionFor } from '../src/content/classLife';
import { CLASS_SLOT_WINDOWS } from '../src/core/clock';
import { TEACHERS, getTeacher } from '../src/content/teachers';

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

  it('30 节课（每天六节）全部映射到三位老师；科学活动与班会由班主任组织', () => {
    expect(CLASS_SESSIONS).toHaveLength(30);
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

  it('六节课表：上午三节、下午三节，按真实课表读取教师', () => {
    const monday = [1, 2, 3, 4, 5, 6].map((slot) => classSessionBySlot(0, slot));
    expect(monday.map((item) => item?.subject)).toEqual(['语文', '数学', '英语', '数学', '语文', '班会']);
    expect(classSessionAt(0, 480)?.subject).toBe('语文');
    expect(classSessionAt(0, 500)?.subject).toBe('语文');
    expect(classSessionAt(0, 525)).toBeNull(); // 第一节课后课间
    expect(classSessionAt(0, 530)?.subject).toBe('数学');
    expect(classSessionAt(0, 810)?.subject).toBe('数学');
    expect(classSessionAt(0, 880)?.subject).toBe('语文');
    expect(classSessionAt(0, 955)).toBeNull(); // 第六节课后
    expect(CLASS_SLOT_WINDOWS).toHaveLength(6);
    expect(classSessionFor(0, 'morning')?.subject).toBe('语文');
    expect(classSessionFor(0, 'afternoon')?.subject).toBe('数学');
  });
});
