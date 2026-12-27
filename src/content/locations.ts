import type { LocationDef } from '../core/types';

/**
 * 通用校园地点：教室、走廊（枢纽）、教师办公室、玩家家中、操场、图书馆、天台。
 * 出口必须双向存在；场景美术与布局均为项目既有成果，本轮玩法扩展不改动场景。
 */
export const LOCATIONS: Record<string, LocationDef> = {
  classroom: {
    id: 'classroom',
    name: '教室',
    description: '日常上课的教室。可以专心听讲、就班级事务发言，也可以在这里开始课堂发言挑战。',
    exits: ['corridor'],
    theme: 'classroom',
  },
  corridor: {
    id: 'corridor',
    name: '走廊',
    description: '连接教室、办公室、图书馆、操场、天台与家中的走廊。课间常有同学在这里，也适合发起竞选演讲之外的小动作。',
    exits: ['classroom', 'office', 'library', 'playground', 'cafeteria', 'rooftop', 'home'],
    theme: 'corridor',
  },
  office: {
    id: 'office',
    name: '教师办公室',
    description: '老师们批改作业、备课的办公室，可以在这里安静地整理思路，或感受一下老师们的节奏。',
    exits: ['corridor'],
    theme: 'office',
  },
  home: {
    id: 'home',
    name: '玩家家中',
    description: '玩家自己的小卧室，可以在这里休息、用电脑或安静地整理一天的思绪。',
    exits: ['corridor'],
    theme: 'home',
  },
  playground: {
    id: 'playground',
    name: '操场',
    description: '课间活动的操场，有跑道、球场和看台。放学后常有同学在这里活动。',
    exits: ['corridor'],
    theme: 'playground',
  },
  library: {
    id: 'library',
    name: '图书馆',
    description: '安静的图书馆，适合复习和查阅资料。同学A下午常在这里自习。',
    exits: ['corridor'],
    theme: 'library',
  },
  cafeteria: {
    id: 'cafeteria',
    name: '食堂',
    description: '学校食堂：午饭时间可以在这里取餐、吃饭，和同学同桌聊天；不吃饭也不会受罚。',
    exits: ['corridor'],
    theme: 'cafeteria',
  },
  rooftop: {
    id: 'rooftop',
    name: '天台',
    description: '能吹风醒神的学校天台，适合一个人整理思绪；心情不好的同学有时也会来这里静一静。',
    exits: ['corridor'],
    theme: 'rooftop',
  },
};
