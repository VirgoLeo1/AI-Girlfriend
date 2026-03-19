import type { Message, MemoryItem, Settings } from './types';
import { isTauri } from './tauriClient';

// ==========================================
// 浏览器端内存存储（基于 localStorage）
// ==========================================

const MEMORY_STORAGE_KEY = 'aigf-memories';

/** 从 localStorage 读取所有记忆 */
export function loadMemories(): MemoryItem[] {
  try {
    const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as any[];
    // 兼容旧格式：补充新字段
    return parsed.map(migrateMemory);
  } catch {
    return [];
  }
}

/** 保存所有记忆到 localStorage */
function saveMemories(memories: MemoryItem[]): void {
  localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(memories));
}

/** 生成唯一 ID */
function genId(): string {
  return `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** 迁移旧记忆格式到新格式 */
function migrateMemory(m: any): MemoryItem {
  return {
    id: m.id,
    title: m.title || '',
    content: m.content || m.title || '',
    heat: m.heat ?? 50,
    emotion: m.emotion || 'neutral',
    emotionIntensity: m.emotionIntensity ?? 30,
    importance: m.importance ?? 40,
    frequency: m.frequency ?? 1,
    conversationId: m.conversationId || '',
    personaId: m.personaId || '',
    lastSeen: m.lastSeen ?? Date.now(),
    createdAt: m.createdAt ?? m.lastSeen ?? Date.now(),
    archived: m.archived ?? false,
    tags: m.tags ?? [],
  };
}

// ==========================================
// 情感系统
// ==========================================

/** 情感关键词 → 强度映射 */
const EMOTION_KEYWORDS: Record<string, { emotion: string; intensity: number }> = {
  '开心': { emotion: 'happy', intensity: 70 },
  '高兴': { emotion: 'happy', intensity: 65 },
  '兴奋': { emotion: 'excited', intensity: 85 },
  '快乐': { emotion: 'happy', intensity: 70 },
  '幸福': { emotion: 'happy', intensity: 90 },
  '感动': { emotion: 'moved', intensity: 80 },
  '难过': { emotion: 'sad', intensity: 70 },
  '伤心': { emotion: 'sad', intensity: 75 },
  '哭': { emotion: 'sad', intensity: 80 },
  '生气': { emotion: 'angry', intensity: 75 },
  '愤怒': { emotion: 'angry', intensity: 90 },
  '烦': { emotion: 'annoyed', intensity: 60 },
  '害怕': { emotion: 'scared', intensity: 70 },
  '担心': { emotion: 'worried', intensity: 65 },
  '焦虑': { emotion: 'anxious', intensity: 70 },
  '紧张': { emotion: 'nervous', intensity: 60 },
  '惊喜': { emotion: 'surprised', intensity: 80 },
  '失望': { emotion: 'disappointed', intensity: 65 },
  '孤独': { emotion: 'lonely', intensity: 70 },
  '想你': { emotion: 'missing', intensity: 85 },
  '爱': { emotion: 'love', intensity: 85 },
  '喜欢': { emotion: 'love', intensity: 65 },
  '讨厌': { emotion: 'dislike', intensity: 60 },
  '无聊': { emotion: 'bored', intensity: 40 },
  '累': { emotion: 'tired', intensity: 55 },
  '困': { emotion: 'sleepy', intensity: 50 },
  '饿': { emotion: 'hungry', intensity: 45 },
  '哈哈': { emotion: 'happy', intensity: 60 },
  '嘻嘻': { emotion: 'happy', intensity: 55 },
  '呜呜': { emotion: 'sad', intensity: 65 },
  '嗯嗯': { emotion: 'neutral', intensity: 20 },
  '好的': { emotion: 'neutral', intensity: 15 },
};

/** 从文本中分析情感和强度 */
export function analyzeEmotion(text: string): { emotion: string; intensity: number } {
  const lower = text.toLowerCase();
  let bestMatch: { emotion: string; intensity: number } = { emotion: 'neutral', intensity: 20 };

  for (const [keyword, { emotion, intensity }] of Object.entries(EMOTION_KEYWORDS)) {
    if (lower.includes(keyword)) {
      if (intensity > bestMatch.intensity) {
        bestMatch = { emotion, intensity };
      }
    }
  }

  // 感叹号增强强度
  const exclCount = (text.match(/[！!]/g) || []).length;
  const boost = Math.min(20, exclCount * 5);
  bestMatch.intensity = Math.min(100, bestMatch.intensity + boost);

  // 大写/重复字符增强
  if (/[A-Z]{3,}/.test(text) || /(.)\1{2,}/.test(text)) {
    bestMatch.intensity = Math.min(100, bestMatch.intensity + 10);
  }

  return bestMatch;
}

// ==========================================
// 重要性评估
// ==========================================

/** 评估一条消息的重要性 (0-100) */
export function evaluateImportance(text: string, speaker: 'user' | 'ai'): number {
  let score = speaker === 'user' ? 45 : 30; // 用户消息默认更重要

  // 个人信息关键词
  const personalPatterns = [
    /我的?名字|我叫|我姓/,
    /我住|我的家|我住在/,
    /我工作|我的职业|我在.*上班/,
    /我喜欢|我最爱|我讨厌|我恨/,
    /我的生日|我属|我今年.*岁/,
    /我有.*病|我.*过敏/,
    /我想要|我希望|我的梦想/,
    /我经历|我记得|我曾经/,
    /我们约好|我们说好|我们计划/,
    /我告诉过你|我跟你说过/,
  ];
  for (const p of personalPatterns) {
    if (p.test(text)) { score += 25; break; }
  }

  // 情感关键词加分
  const emotionResult = analyzeEmotion(text);
  if (emotionResult.intensity > 60) score += 15;
  if (emotionResult.intensity > 80) score += 10;

  // 长度加分（更长的消息可能包含更多信息）
  if (text.length > 50) score += 5;
  if (text.length > 100) score += 5;

  // 问号（提问通常重要）
  if (/[？?]/.test(text)) score += 5;

  // 感叹号（表达强烈情感）
  if (/[！!]/.test(text)) score += 5;

  return Math.min(100, Math.max(0, score));
}

// ==========================================
// 热度系统（指数衰减曲线）
// ==========================================

/** 热度等级定义（更精细） */
export const HEAT_LEVELS = [
  { key: 'frozen',  label: '冻结', min: 0,  max: 10,  color: '#9CA3AF' },
  { key: 'cold',    label: '冰冷', min: 10, max: 25,  color: '#6B7280' },
  { key: 'cool',    label: '微凉', min: 25, max: 40,  color: '#60A5FA' },
  { key: 'warm',    label: '温热', min: 40, max: 55,  color: '#3B82F6' },
  { key: 'hot',     label: '火热', min: 55, max: 75,  color: '#F59E0B' },
  { key: 'burning', label: '炽热', min: 75, max: 90,  color: '#EF4444' },
  { key: 'eternal', label: '永恒', min: 90, max: 101, color: '#DC2626' },
] as const;

/** 根据热度值获取等级 */
export function getHeatLevel(heat: number): typeof HEAT_LEVELS[number] {
  const h = Math.max(0, Math.min(100, heat));
  return HEAT_LEVELS.find((l) => h >= l.min && h < l.max) ?? HEAT_LEVELS[0];
}

/**
 * 热度衰减：指数衰减曲线
 * - 重要性越高，衰减越慢
 * - 高频记忆衰减更慢
 * - 重要记忆(重要性>80)有最低热度保障
 */
export function decayHeat(memories: MemoryItem[]): MemoryItem[] {
  const now = Date.now();
  return memories.map((m) => {
    if (m.archived) return m; // 归档记忆不衰减

    const hoursSinceAccess = (now - m.lastSeen) / (1000 * 60 * 60);

    // 衰减系数 λ：重要性越高、频率越高，衰减越慢
    // 基础 λ = 0.03，重要性每提高10分 λ 减少0.003，频率每增加1次减少0.002
    const importanceFactor = Math.max(0.005, 0.03 - (m.importance / 100) * 0.025);
    const frequencyFactor = Math.max(0, 0.001 * (10 - Math.min(10, m.frequency)));
    const lambda = Math.max(0.005, importanceFactor - frequencyFactor);

    // 指数衰减：heat = heat * exp(-λ * hours)
    const decayed = m.heat * Math.exp(-lambda * hoursSinceAccess);

    // 重要记忆最低热度保障
    const minHeat = m.importance > 80 ? 20 : (m.importance > 60 ? 10 : 0);

    // 情感强度高的记忆额外衰减减缓
    const emotionBoost = m.emotionIntensity > 70 ? 5 : 0;

    const finalHeat = Math.max(minHeat, Math.min(100, decayed + emotionBoost));
    return { ...m, heat: Math.round(finalHeat * 100) / 100 };
  });
}

/** 访问加热：被检索时增加热度 */
export function heatUp(memories: MemoryItem[], id: string, amount = 8): MemoryItem[] {
  return memories.map((m) =>
    m.id === id
      ? { ...m, heat: Math.min(100, m.heat + amount), lastSeen: Date.now(), frequency: m.frequency + 1 }
      : m
  );
}

// ==========================================
// 归档机制
// ==========================================

/** 检查并执行归档 */
export function checkArchive(memories: MemoryItem[]): MemoryItem[] {
  const now = Date.now();
  return memories.map((m) => {
    if (m.archived) return m;

    const hoursSinceAccess = (now - m.lastSeen) / (1000 * 60 * 60);

    // 归档条件：热度 < 10，频率 < 2，超过 72 小时未被访问
    if (m.heat < 10 && m.frequency < 2 && hoursSinceAccess > 72) {
      return { ...m, archived: true };
    }

    return m;
  });
}

/** 唤醒归档记忆（被引用时） */
export function wakeMemory(memories: MemoryItem[], id: string): MemoryItem[] {
  return memories.map((m) =>
    m.id === id ? { ...m, archived: false, heat: 30, lastSeen: Date.now(), frequency: m.frequency + 1 } : m
  );
}

// ==========================================
// 记忆 CRUD
// ==========================================

/** 添加一条新记忆（智能评估） */
export function addMemory(
  memories: MemoryItem[],
  title: string,
  content: string,
  emotion: string,
  emotionIntensity: number,
  importance: number,
  conversationId: string,
  personaId: string,
  tags: string[] = []
): MemoryItem[] {
  const newMemory: MemoryItem = {
    id: genId(),
    title,
    content,
    heat: Math.min(100, 40 + importance * 0.4 + emotionIntensity * 0.2), // 初始热度与重要性和情感强度关联
    emotion,
    emotionIntensity,
    importance,
    frequency: 1,
    conversationId,
    personaId,
    lastSeen: Date.now(),
    createdAt: Date.now(),
    archived: false,
    tags,
  };
  return [newMemory, ...memories];
}

/** 删除记忆 */
export function removeMemory(memories: MemoryItem[], id: string): MemoryItem[] {
  return memories.filter((m) => m.id !== id);
}

/** 更新已有记忆的频率和热度 */
export function touchMemory(
  memories: MemoryItem[],
  id: string,
  emotion?: string,
  emotionIntensity?: number
): MemoryItem[] {
  return memories.map((m) => {
    if (m.id !== id) return m;
    const newFrequency = m.frequency + 1;
    const heatBoost = Math.min(15, newFrequency * 3);
    return {
      ...m,
      frequency: newFrequency,
      heat: Math.min(100, m.heat + heatBoost),
      lastSeen: Date.now(),
      emotion: emotion ?? m.emotion,
      emotionIntensity: emotionIntensity ?? m.emotionIntensity,
      importance: Math.min(100, m.importance + (newFrequency > 3 ? 5 : 0)),
      archived: false, // 被引用时解除归档
    };
  });
}

/** 搜索记忆（多维度评分：关键词 + 热度 + 重要性 + 情感） */
export function searchMemoriesLocal(
  memories: MemoryItem[],
  query: string,
  conversationId?: string,
  personaId?: string,
  topK = 6,
  includeArchived = false
): MemoryItem[] {
  const filtered = memories
    .filter((m) => (!conversationId || m.conversationId === conversationId))
    .filter((m) => (!personaId || m.personaId === personaId))
    .filter((m) => includeArchived || !m.archived);

  if (!query.trim()) {
    return filtered
      .sort((a, b) => b.heat - a.heat || b.importance - a.importance)
      .slice(0, topK);
  }

  const keywords = query.toLowerCase().split(/\s+/).filter(Boolean);

  return filtered
    .map((m) => {
      const titleLower = (m.title + ' ' + m.content).toLowerCase();
      let score = 0;

      // 关键词匹配 (0-40)
      for (const kw of keywords) {
        if (titleLower.includes(kw)) score += 15;
        // 部分匹配（中文子串）
        if (kw.length > 1 && titleLower.includes(kw.slice(0, -1))) score += 5;
      }

      // 热度加权 (0-25)
      score += m.heat / 4;

      // 重要性加权 (0-20)
      score += m.importance / 5;

      // 情感强度加权 (0-15)
      score += m.emotionIntensity / 7;

      // 频率加权
      score += Math.min(10, m.frequency * 2);

      return { ...m, _score: score } as MemoryItem & { _score: number };
    })
    .filter((m) => m._score > 0)
    .sort((a, b) => (b as any)._score - (a as any)._score)
    .slice(0, topK);
}

/** 获取高重要性记忆（永不遗忘的核心记忆） */
export function getCoreMemories(memories: MemoryItem[], personaId?: string): MemoryItem[] {
  return memories
    .filter((m) => m.importance >= 70)
    .filter((m) => !personaId || m.personaId === personaId)
    .sort((a, b) => b.importance - a.importance || b.frequency - a.frequency)
    .slice(0, 10);
}

/** 获取活跃记忆（热度 > 30 的非归档记忆） */
export function getActiveMemories(memories: MemoryItem[], personaId?: string): MemoryItem[] {
  return memories
    .filter((m) => !m.archived && m.heat > 30)
    .filter((m) => !personaId || m.personaId === personaId)
    .sort((a, b) => b.heat - a.heat)
    .slice(0, 20);
}

// ==========================================
// 自动提取记忆（从对话中）——增强版
// ==========================================

/** 增强的记忆提取模式 */
const MEMORY_PATTERNS: { pattern: RegExp; tag: string; importance: number }[] = [
  { pattern: /我(?:的?)(?:名字|姓名|叫|姓)\s*[是叫为]?\s*(.{2,10})/, tag: '个人信息', importance: 85 },
  { pattern: /我(?:在|住|位于)\s*(.{2,20})(?:工作|上学|生活|居住|上班)/, tag: '居住/工作', importance: 75 },
  { pattern: /我(?:的?)(?:喜欢|爱好|最爱|热爱)\s*[是为]?\s*(.{2,30})/, tag: '喜好', importance: 60 },
  { pattern: /我(?:的?)(?:讨厌|不喜欢|厌恶)\s*[是为]?\s*(.{2,30})/, tag: '厌恶', importance: 60 },
  { pattern: /我(?:的?)(?:工作|职业|职位)\s*[是为当]?\s*(.{2,30})/, tag: '职业', importance: 75 },
  { pattern: /我(?:的?)(?:生日|出生)\s*[是为]?\s*(.{2,20})/, tag: '生日', importance: 80 },
  { pattern: /我今年\s*(\d{1,3})\s*岁/, tag: '年龄', importance: 70 },
  { pattern: /我的?\s*(?:宠物|猫|狗)\s*(?:叫|是|名字叫)?\s*(.{2,15})/, tag: '宠物', importance: 55 },
  { pattern: /我(?:有|得了|查出)(?:了?)\s*(.{2,20})(?:病|症|过敏)/, tag: '健康', importance: 85 },
  { pattern: /我(?:的?)(?:梦想|愿望|希望)\s*[是为]?\s*(.{2,30})/, tag: '梦想', importance: 70 },
  { pattern: /我们(?:约好|说好|计划)\s*(.{2,30})/, tag: '约定', importance: 80 },
  { pattern: /我(?:今天|昨天|最近)\s*(?:心情|感觉)\s*(?:很|特别|非常)?\s*(.{2,10})/, tag: '情绪', importance: 50 },
  { pattern: /我(?:最难忘|印象最深|记得最清楚)(?:的?)\s*(?:是|就是)?\s*(.{2,30})/, tag: '回忆', importance: 75 },
  { pattern: /我(?:的?)(?:妈妈|爸爸|家人|朋友|闺蜜|兄弟)\s*(?:叫|是)?\s*(.{2,10})/, tag: '关系', importance: 70 },
  { pattern: /我(?:的?)(?:毕业|学校|大学)\s*[是为]?\s*(.{2,20})/, tag: '教育', importance: 70 },
  { pattern: /我喜欢(?:吃|喝)\s*(.{2,15})/, tag: '饮食偏好', importance: 50 },
  { pattern: /我不(?:吃|喝|能吃)\s*(.{2,15})/, tag: '饮食禁忌', importance: 65 },
  { pattern: /我害怕\s*(.{2,15})/, tag: '恐惧', importance: 60 },
  { pattern: /我的?\s*(?:老家|家乡|故乡)\s*(?:是|在)?\s*(.{2,15})/, tag: '籍贯', importance: 65 },
  { pattern: /我(?:星座|属)\s*[是为]?\s*(.{1,10})/, tag: '星座/属相', importance: 45 },
];

/** 从用户消息中提取记忆点 */
export function extractMemoryFromMessage(text: string): { title: string; content: string; tag: string; importance: number } | null {
  for (const { pattern, tag, importance } of MEMORY_PATTERNS) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const content = match[1].trim();
      if (content.length >= 1 && content.length <= 30) {
        return {
          title: `用户提到：${content}`,
          content: text.length > 60 ? text.slice(0, 60) + '...' : text,
          tag,
          importance,
        };
      }
    }
  }

  // 通用情感记忆：如果消息包含强烈情感，也记录
  const emotionResult = analyzeEmotion(text);
  if (emotionResult.intensity >= 65 && text.length >= 8) {
    return {
      title: text.length > 20 ? `${text.slice(0, 20)}...` : text,
      content: text.length > 60 ? text.slice(0, 60) + '...' : text,
      tag: '情感',
      importance: Math.min(70, 30 + emotionResult.intensity / 2),
    };
  }

  return null;
}

// ==========================================
// 统计信息
// ==========================================

export type MemoryStats = {
  total: number;
  active: number;
  archived: number;
  conversationCount: number;
  avgHeat: number;
  maxHeat: number;
  minHeat: number;
  avgImportance: number;
  oldestMemory: string | null;
  newestMemory: string | null;
  heatDistribution: { level: string; label: string; count: number; color: string }[];
  emotionDistribution: { emotion: string; count: number }[];
  tagDistribution: { tag: string; count: number }[];
  topMemories: MemoryItem[];
  coreMemories: MemoryItem[];
};

/** 计算记忆统计 */
export function computeMemoryStats(memories: MemoryItem[]): MemoryStats {
  if (memories.length === 0) {
    return {
      total: 0, active: 0, archived: 0,
      conversationCount: 0, avgHeat: 0, maxHeat: 0, minHeat: 0,
      avgImportance: 0,
      oldestMemory: null, newestMemory: null,
      heatDistribution: HEAT_LEVELS.map((l) => ({ level: l.key, label: l.label, count: 0, color: l.color })),
      emotionDistribution: [], tagDistribution: [],
      topMemories: [], coreMemories: [],
    };
  }

  const heats = memories.map((m) => m.heat);
  const avgHeat = heats.reduce((a, b) => a + b, 0) / heats.length;
  const avgImportance = memories.reduce((a, m) => a + m.importance, 0) / memories.length;

  const heatDistribution = HEAT_LEVELS.map((level) => ({
    level: level.key,
    label: level.label,
    count: memories.filter((m) => m.heat >= level.min && m.heat < level.max).length,
    color: level.color,
  }));

  const emotionMap = new Map<string, number>();
  memories.forEach((m) => {
    if (m.emotion) emotionMap.set(m.emotion, (emotionMap.get(m.emotion) || 0) + 1);
  });
  const emotionDistribution = Array.from(emotionMap.entries())
    .map(([emotion, count]) => ({ emotion, count }))
    .sort((a, b) => b.count - a.count);

  // 标签分布
  const tagMap = new Map<string, number>();
  memories.forEach((m) => m.tags.forEach(t => tagMap.set(t, (tagMap.get(t) || 0) + 1)));
  const tagDistribution = Array.from(tagMap.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);

  const sortedByTime = [...memories].sort((a, b) => a.createdAt - b.createdAt);
  const fmtTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const conversationSet = new Set(memories.map((m) => m.conversationId));
  const activeCount = memories.filter(m => !m.archived).length;
  const archivedCount = memories.filter(m => m.archived).length;

  return {
    total: memories.length,
    active: activeCount,
    archived: archivedCount,
    conversationCount: conversationSet.size,
    avgHeat: Math.round(avgHeat * 10) / 10,
    maxHeat: Math.max(...heats),
    minHeat: Math.min(...heats),
    avgImportance: Math.round(avgImportance * 10) / 10,
    oldestMemory: sortedByTime.length > 0 ? fmtTime(sortedByTime[0].createdAt) : null,
    newestMemory: sortedByTime.length > 0 ? fmtTime(sortedByTime[sortedByTime.length - 1].createdAt) : null,
    heatDistribution,
    emotionDistribution,
    tagDistribution,
    topMemories: [...memories].sort((a, b) => b.heat - a.heat).slice(0, 5),
    coreMemories: memories.filter(m => m.importance >= 70).sort((a, b) => b.importance - a.importance).slice(0, 5),
  };
}

// ==========================================
// 兼容 Tauri 后端（保留原有接口）
// ==========================================

export async function indexMemory(
  settings: Settings,
  conversationId: string,
  personaId: string,
  message: Message
) {
  // 浏览器模式：自动提取记忆
  if (!isTauri()) {
    const extracted = extractMemoryFromMessage(message.text);
    if (extracted) {
      let memories = loadMemories();
      memories = decayHeat(memories);

      // 去重：检查是否已有相似记忆
      const existing = memories.find(m =>
        m.personaId === personaId &&
        (m.title.includes(extracted.title) || m.content.includes(extracted.content))
      );

      if (existing) {
        memories = touchMemory(memories, existing.id, message.emotion || undefined);
      } else {
        const emotionResult = analyzeEmotion(message.text);
        memories = addMemory(
          memories,
          extracted.title,
          extracted.content,
          message.emotion || emotionResult.emotion,
          emotionResult.intensity,
          extracted.importance,
          conversationId,
          personaId,
          [extracted.tag]
        );
      }
      memories = checkArchive(memories);
      saveMemories(memories);
    }
    return;
  }

  // Tauri 模式：调用后端
  try {
    const { invoke } = await import('@tauri-apps/api/tauri');
    const payload = JSON.stringify({ settings, conversationId, personaId, message });
    await invoke('index_memory', { payload });
  } catch {
    return;
  }
}

export async function searchMemory(
  settings: Settings,
  query: string,
  conversationId: string,
  personaId: string
): Promise<string[]> {
  if (!query.trim()) return [];

  if (!isTauri()) {
    let memories = loadMemories();
    memories = decayHeat(memories);

    // 核心记忆始终注入
    const coreResults = getCoreMemories(memories, personaId).map(m => m.title);

    // 搜索（跨会话）
    const results = searchMemoriesLocal(
      memories,
      query,
      undefined, // 跨会话搜索
      personaId,
      settings.memorySearchTopK || 6
    );

    // 搜索后加热
    memories = results.reduce((acc, m) => heatUp(acc, m.id, 3), memories);
    saveMemories(memories);

    // 合并：核心记忆 + 搜索结果（去重）
    const allResults = [...coreResults];
    for (const r of results.map(m => m.title)) {
      if (!allResults.includes(r)) allResults.push(r);
    }

    return allResults.slice(0, (settings.memorySearchTopK || 6) + 3);
  }

  try {
    const { invoke } = await import('@tauri-apps/api/tauri');
    const topK = Math.max(1, settings.memorySearchTopK || 6);
    const payload = JSON.stringify({ settings, query, topK, conversationId, personaId });
    const result = await invoke<string[]>('search_memory', { payload });
    return result ?? [];
  } catch {
    return [];
  }
}

export async function summarizeConversation(
  settings: Settings,
  conversationId: string,
  personaId: string,
  messages: Message[]
) {
  if (!isTauri()) return;
  try {
    const { invoke } = await import('@tauri-apps/api/tauri');
    const payload = JSON.stringify({ settings, conversationId, personaId, messages });
    await invoke('summarize_conversation', { payload });
  } catch {
    return;
  }
}
