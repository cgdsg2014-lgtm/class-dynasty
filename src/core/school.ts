/**
 * 日常校园循环：上午到班/迟到/缺席、班级纪律评价、班主任反馈与办公室谈话。
 * 全部为确定性规则；惩罚/奖励与学习委员、纪律委员等职务和竞选履职挂钩。
 */
import { clampValue } from './defaults';
import { recordSemesterAttendance } from './semester';
import { defaultLunch } from './defaults';
import { addChronicle, patchRelationships } from './social';
import type { AttendanceRecord, GameContent, GameState } from './types';

export interface SchoolResult {
  state: GameState;
  error: string | null;
  notices: string[];
}

/** 跨日进入新的上午：标记是否在教室开始一天。 */
export function beginSchoolDay(state: GameState, day: number, locationId: string): GameState {
  const inClass = locationId === 'classroom';
  const bagReady = state.flags[`bag-ready:${day}`] === true;
  const flags = { ...state.flags };
  if (bagReady) delete flags[`bag-ready:${day}`];
  return {
    ...state,
    player: bagReady
      ? { ...state.player, energy: clampValue(state.player.energy + 2) }
      : state.player,
    flags,
    school: {
      ...state.school,
      checkedInDay: inClass ? day : null,
      startedInClassroomDay: inClass ? day : null,
      lateDay: null,
      lunch: defaultLunch(day),
    },
  };
}

/** 玩家在上午移动到教室时登记到班；若不是一天开始在教室，则记为迟到。 */
export function onMoveForSchool(state: GameState, targetLocationId: string): GameState {
  const school = state.school;
  if (state.period !== 'morning' || targetLocationId !== 'classroom' || school.checkedInDay === state.day) return state;
  const late = school.startedInClassroomDay !== state.day;
  return {
    ...state,
    school: {
      ...school,
      checkedInDay: state.day,
      lateDay: late ? state.day : school.lateDay,
    },
  };
}

function pushTeacherNote(notes: string[], note: string): string[] {
  return [...notes, note].slice(-14);
}

/** 上午结束时结算出勤：准时/迟到/缺席 → 纪律分、班级评价、教师记录。 */
export function settleMorningAttendance(state: GameState): GameState {
  const school = state.school;
  const day = state.day;
  if (school.attendance.some((record) => record.day === day)) return state;
  let status: AttendanceRecord['status'];
  let note: string;
  if (school.checkedInDay === day) {
    if (school.lateDay === day) {
      status = 'late';
      note = `第 ${day} 天上午迟到：第一节课开始后才到教室`;
    } else {
      status = 'present';
      note = `第 ${day} 天上午按时到班`;
    }
  } else {
    status = 'absent';
    note = `第 ${day} 天上午缺席：整个上午都没有到教室`;
  }
  let next: GameState = state;
  let discipline = school.discipline;
  let notes = school.teacherNotes;
  const isDisciplineOfficer = next.council.playerRole === 'discipline';
  if (status === 'present') {
    discipline = clampValue(discipline + (isDisciplineOfficer ? 2 : 1));
    if (isDisciplineOfficer) {
      next = {
        ...next,
        reputation: { ...next.reputation, reliability: clampValue(next.reputation.reliability + 1) },
      };
      notes = pushTeacherNote(notes, `第 ${day} 天：你作为纪律委员按时到班并协助维持早读秩序。`);
    }
  } else if (status === 'late') {
    const penalty = isDisciplineOfficer ? -2 : -3;
    discipline = clampValue(discipline + penalty);
    next = {
      ...next,
      reputation: { ...next.reputation, leadership: clampValue(next.reputation.leadership - 1) },
    };
    notes = pushTeacherNote(notes, `第 ${day} 天：班主任提醒你上午迟到，作为${isDisciplineOfficer ? '纪律委员应以身作则，这次只扣 2 分纪律分' : '学生要调整好作息'}。`);
    next = patchRelationships(next, [{ npcId: 'npc-c', trust: isDisciplineOfficer ? 0 : -1 }]);
  } else {
    const penalty = isDisciplineOfficer ? -4 : -6;
    discipline = clampValue(discipline + penalty);
    next = {
      ...next,
      reputation: {
        ...next.reputation,
        reliability: clampValue(next.reputation.reliability - 2),
        leadership: clampValue(next.reputation.leadership - 1),
      },
      politics: next.politics.holder === 'player' && next.politics.mandate !== null
        ? { ...next.politics, approval: clampValue(next.politics.approval - 2) }
        : next.politics,
    };
    next = patchRelationships(next, [
      { npcId: 'npc-a', trust: -1 },
      { npcId: 'npc-c', trust: -1 },
    ]);
    notes = pushTeacherNote(notes, `第 ${day} 天：上午旷课，班主任已记录在案并会通知家长。`);
  }
  const record: AttendanceRecord = { day, status, note };
  const attendance = [...school.attendance, record].slice(-30);
  const schoolNext = { ...school, attendance, discipline, teacherNotes: notes };
  next = { ...next, school: schoolNext };
  next = recordSemesterAttendance(next, status);
  if (status !== 'present') {
    next = addChronicle(next, 'player', `出勤：${note}（纪律分 ${discipline}）。`);
  }
  return next;
}

export function attendanceSummary(state: GameState): string {
  const recent = state.school.attendance.slice(-5);
  if (recent.length === 0) return '尚无出勤记录';
  const map = { present: '准时', late: '迟到', absent: '缺席' } as const;
  return recent.map((record) => `第${record.day}天${map[record.status]}`).join(' · ');
}

/** 办公室「向班主任了解表现」：真正的教师反馈，按纪律/出勤/职务给出不同评语和少量奖惩。 */
export function consultTeacher(state: GameState, _content: GameContent): SchoolResult {
  if (state.finished) return { state, error: '本学期已结束', notices: [] };
  if (state.currentEventId !== null) return { state, error: '请先处理当前事件', notices: [] };
  if (state.locationId !== 'office') return { state, error: '需要到教师办公室才能找班主任谈话', notices: [] };
  if (state.actedThisPeriod.includes('teacher:consult')) return { state, error: '这个时段已经和班主任谈过了', notices: [] };
  if (state.actionPoints < 1) return { state, error: '行动点不足', notices: [] };
  const school = state.school;
  const recent = school.attendance.slice(-5);
  const absentCount = recent.filter((record) => record.status === 'absent').length;
  const lateCount = recent.filter((record) => record.status === 'late').length;
  const role = state.council.playerRole;
  const roleName = role === null ? null : ({ study: '学习委员', discipline: '纪律委员', labor: '劳动委员' } as const)[role];
  const parts: string[] = [];
  parts.push(`班主任翻开花名册：“${school.discipline >= 80 ? '班级纪律不错，你最近的表现也让老师放心。' : school.discipline >= 50 ? '近期纪律中规中矩，还有可以做得更好的地方。' : '课堂纪律有些松散，你要多把心思放回班级上。'}`);
  if (absentCount > 0) parts.push(`最近有 ${absentCount} 次缺席记录，班主任提醒你出勤是底线。`);
  else if (lateCount > 0) parts.push(`最近有 ${lateCount} 次迟到，班主任希望你注意按时到班。`);
  else parts.push('最近没有缺勤记录，出勤情况稳定。');
  if (roleName !== null) {
    const progress = state.council.dutyProgress[role!] ?? 0;
    const target = state.council.dutyTarget;
    parts.push(progress >= target ? `班主任肯定了你作为${roleName}的履职：“你确实为班级做了实事。”` : `班主任提醒你作为${roleName}，目前职责进度只有 ${progress}/${target}，要记得在班级面板里履职。`);
  } else if (state.politics.holder === 'player') {
    parts.push('班主任希望班长继续把班级凝聚起来。');
  } else if (state.politics.holder === 'npc-b') {
    parts.push('班主任让你多观察班长同学B的工作，也可以到办公室申请适合自己的委员岗位。');
  } else {
    parts.push('班主任鼓励你多参与班级事务。');
  }
  const feedback = parts.join('');
  let next: GameState = {
    ...state,
    actionPoints: state.actionPoints - 1,
    actedThisPeriod: [...state.actedThisPeriod, 'teacher:consult'],
    school: { ...school, teacherNotes: pushTeacherNote(school.teacherNotes, `教师反馈（第${state.day}天）：${feedback}`) },
  };
  let notices: string[] = [];
  if (school.discipline >= 80 && absentCount === 0 && state.reputation.reliability >= 55) {
    next = {
      ...next,
      reputation: { ...next.reputation, leadership: clampValue(next.reputation.leadership + 1) },
    };
    notices = ['班主任在班务记录上表扬了你：担当 +1。'];
  } else if (school.discipline < 45 || absentCount >= 2) {
    next = {
      ...next,
      reputation: { ...next.reputation, reliability: clampValue(next.reputation.reliability - 1) },
    };
    notices = ['班主任严肃地谈了纪律与出勤问题：守信 -1。'];
  } else {
    notices = ['班主任给了你针对近期表现的具体反馈（不改变数值，已记入教师反馈）。'];
  }
  next = addChronicle(next, 'player', `你到办公室找班主任了解表现。${feedback}`);
  return { state: next, error: null, notices: [`${feedback}${notices[0] ? ` ${notices[0]}` : ''}`] };
}
