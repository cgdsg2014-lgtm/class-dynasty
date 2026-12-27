/**
 * Stage 10 三师配置（开发默认值）。
 *
 * 教师归属集中在这里，课表只引用 teacherId；用户以后改名只改这一处。
 * 数学老师兼班主任，语文老师、英语老师各一人；科学活动与班会由班主任组织，
 * 不额外虚构第四位老师。教师立绘暂未接入（生图额度恢复后再补 visualAssetId）。
 */

export type TeacherId = 'teacher_math' | 'teacher_chinese' | 'teacher_english';

export type ClassSessionKind = 'lesson' | 'activity' | 'homeroom';

export interface TeacherDef {
  id: TeacherId;
  /** 显示名；当前为开发默认值，可统一替换。 */
  name: string;
  /** 讲台/状态牌上显示的身份。 */
  roleLabel: string;
  /** 该老师承担的课程/活动类型。 */
  subjects: readonly string[];
}

export const TEACHERS: Record<TeacherId, TeacherDef> = {
  teacher_math: {
    id: 'teacher_math',
    name: '陈老师',
    roleLabel: '班主任',
    subjects: ['数学', '科学活动', '班会'],
  },
  teacher_chinese: {
    id: 'teacher_chinese',
    name: '林老师',
    roleLabel: '语文老师',
    subjects: ['语文'],
  },
  teacher_english: {
    id: 'teacher_english',
    name: '周老师',
    roleLabel: '英语老师',
    subjects: ['英语'],
  },
};

export function getTeacher(id: TeacherId): TeacherDef {
  return TEACHERS[id];
}
