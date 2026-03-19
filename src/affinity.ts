/**
 * 关系等级系统 - 亲密闯关
 *
 * 等级从低到高：陌生 → 熟悉 → 心动 → 喜欢 → 爱慕 → 热恋
 * 通过消息数量 + 记忆热度综合计算经验值
 */

export type AffinityLevel = {
  key: string;
  label: string;
  emoji: string;       // 用 emoji 做图标，简洁
  color: string;
  minExp: number;      // 升到该等级需要的最低经验
  maxExp: number;      // 该等级的上限
  description: string;
};

/** 等级定义（从低到高）—— 难度很高，需要长期陪伴才能升级 */
export const AFFINITY_LEVELS: AffinityLevel[] = [
  {
    key: 'stranger',
    label: '陌生人',
    emoji: '👋',
    color: '#9CA3AF',
    minExp: 0,
    maxExp: 50,
    description: '初次相遇，还不太了解',
  },
  {
    key: 'familiar',
    label: '熟悉',
    emoji: '😊',
    color: '#3B82F6',
    minExp: 50,
    maxExp: 150,
    description: '渐渐熟络，聊得来',
  },
  {
    key: 'crush',
    label: '心动',
    emoji: '💓',
    color: '#EC4899',
    minExp: 150,
    maxExp: 400,
    description: '有一点心动的感觉',
  },
  {
    key: 'like',
    label: '喜欢',
    emoji: '🥰',
    color: '#F59E0B',
    minExp: 400,
    maxExp: 900,
    description: '越来越喜欢和你聊天',
  },
  {
    key: 'adore',
    label: '爱慕',
    emoji: '😍',
    color: '#EF4444',
    minExp: 900,
    maxExp: 1800,
    description: '深深被你吸引',
  },
  {
    key: 'love',
    label: '热恋',
    emoji: '❤️‍🔥',
    color: '#DC2626',
    minExp: 1800,
    maxExp: Infinity,
    description: '满心都是你',
  },
];

/** 经验来源权重 */
const EXP_WEIGHTS = {
  /** 每条用户消息 */
  perMessage: 0.3,
  /** 每条 AI 回复 */
  perAiReply: 0.2,
  /** 每条记忆 */
  perMemory: 0.5,
  /** 每点平均热度 */
  perAvgHeat: 0.05,
  /** 连续登录（每天） */
  perDayActive: 1,
};

const STORAGE_PREFIX = 'aigf-affinity';
const ACTIVITY_PREFIX = 'aigf-activity';

type AffinityData = {
  level: string;
  exp: number;
  lastUpdated: number;
};

type ActivityData = {
  days: string[];  // YYYY-MM-DD 格式的活跃日期
};

function affinityKey(personaId: string): string {
  return `${STORAGE_PREFIX}-${personaId}`;
}

function activityKey(personaId: string): string {
  return `${ACTIVITY_PREFIX}-${personaId}`;
}

/** 从 localStorage 读取（按人格） */
function loadAffinity(personaId: string): AffinityData {
  try {
    const raw = localStorage.getItem(affinityKey(personaId));
    if (raw) return JSON.parse(raw);
  } catch {}
  return { level: 'stranger', exp: 0, lastUpdated: Date.now() };
}

/** 保存到 localStorage（按人格） */
function saveAffinity(personaId: string, data: AffinityData): void {
  localStorage.setItem(affinityKey(personaId), JSON.stringify(data));
}

/** 读取活跃日期 */
function loadActivity(personaId: string): ActivityData {
  try {
    const raw = localStorage.getItem(activityKey(personaId));
    if (raw) return JSON.parse(raw);
  } catch {}
  return { days: [] };
}

/** 保存活跃日期 */
function saveActivity(personaId: string, data: ActivityData): void {
  localStorage.setItem(activityKey(personaId), JSON.stringify(data));
}

/** 记录今天活跃 */
function recordTodayActive(personaId: string): void {
  const today = new Date().toISOString().slice(0, 10);
  const activity = loadActivity(personaId);
  if (!activity.days.includes(today)) {
    activity.days.push(today);
    activity.days = activity.days.slice(-30);
    saveActivity(personaId, activity);
  }
}

/** 获取当前等级（按人格） */
export function getCurrentLevel(personaId: string): AffinityLevel {
  const data = loadAffinity(personaId);
  return AFFINITY_LEVELS.find((l) => data.exp >= l.minExp && data.exp < l.maxExp) ?? AFFINITY_LEVELS[0];
}

/** 获取当前经验（按人格） */
export function getCurrentExp(personaId: string): number {
  return loadAffinity(personaId).exp;
}

/** 获取下一等级（按人格） */
export function getNextLevel(personaId: string): AffinityLevel | null {
  const current = getCurrentLevel(personaId);
  const idx = AFFINITY_LEVELS.indexOf(current);
  return idx < AFFINITY_LEVELS.length - 1 ? AFFINITY_LEVELS[idx + 1] : null;
}

/** 计算当前进度（0-1，按人格） */
export function getProgress(personaId: string): number {
  const data = loadAffinity(personaId);
  const level = getCurrentLevel(personaId);
  if (level.maxExp === Infinity) return 1;
  return Math.min(1, (data.exp - level.minExp) / (level.maxExp - level.minExp));
}

/** 根据统计数据计算并更新经验（按人格） */
export function updateAffinity(
  personaId: string,
  messageCount: number,
  aiReplyCount: number,
  memoryCount: number,
  avgHeat: number
): { gained: number; level: AffinityLevel; leveled: boolean } {
  const data = loadAffinity(personaId);
  recordTodayActive(personaId);

  const oldLevel = getCurrentLevel(personaId);

  const gained =
    messageCount * EXP_WEIGHTS.perMessage +
    aiReplyCount * EXP_WEIGHTS.perAiReply +
    memoryCount * EXP_WEIGHTS.perMemory +
    avgHeat * EXP_WEIGHTS.perAvgHeat +
    loadActivity(personaId).days.length * EXP_WEIGHTS.perDayActive;

  data.exp = Math.round(gained);
  data.lastUpdated = Date.now();
  saveAffinity(personaId, data);

  const newLevel = getCurrentLevel(personaId);
  const leveled = newLevel.key !== oldLevel.key;

  return { gained: data.exp, level: newLevel, leveled };
}

/** 重置经验（按人格） */
export function resetAffinity(personaId: string): void {
  localStorage.removeItem(affinityKey(personaId));
  localStorage.removeItem(activityKey(personaId));
}
