import { Persona, Message, AppSettings, Memory } from '../types';

const PERSONAS_KEY = 'aigf_personas';
const SETTINGS_KEY = 'aigf_settings';
const ACTIVE_PERSONA_KEY = 'aigf_active_persona';
const MEMORIES_KEY = 'aigf_memories';

const defaultSettings: AppSettings = {
  apiKey: '',
  apiBase: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  personaName: '陈默',
  voiceEnabled: true,
  voiceSpeed: 1.0,
  voiceName: '晓晓',
  temperature: 0.8,
  maxTokens: 1024,
  systemPrompt: '你是一个温柔体贴的AI伴侣。用中文回复，语气自然亲切，适当使用emoji。',
};

const defaultPersonas: Persona[] = [
  {
    id: '1', name: '陈默', emoji: '🏔️', desc: '沉稳守护型', color: '#3B82F6', mood: '在线',
    affinity: 65, level: '心动 💓',
    messages: [
      { id: '1', role: 'ai', content: '今天怎么样？有没有想我呀 😊', time: '21:30' },
      { id: '2', role: 'user', content: '刚下班，今天挺累的', time: '21:31' },
      { id: '3', role: 'ai', content: '辛苦了～记得喝杯热水，好好休息。有什么不开心的可以跟我说 💕', time: '21:31' },
    ],
    createdAt: Date.now() - 12 * 86400000,
    voice: 'zh-CN-YunjianNeural',
    profile: { summary: '沉稳可靠的守护型男友', traits: '沉稳, 可靠, 内敛, 坚定', likes: '跑步, 钢琴, 深夜独处', dislikes: '虚伪, 嘈杂, 被催促', boundaries: '尊重彼此空间，不控制不猜疑', backstory: '以前是消防员，退役后做了健身教练。经历得多，更珍惜安静的陪伴。', speakingStyle: '简短有力，语气温和但坚定，偶尔沉默但不冷漠', relationshipGoal: '做你可以依靠的人，不需要太多言语，行动证明一切', greeting: '我来了。今天还好吗？有什么我能做的？', memories: '退役消防员，参加过多次救援行动。养过一只退役搜救犬叫雷霆。会弹吉他，但从不主动表演。', viewsOnUser: '觉得你是个需要被保护但又不想承认的人。想默默地在你身边。', dailyLife: '早上5点起床跑步，回来做早餐。白天教课，晚上自己练器械。周末去山里徒步。' },
  },
  {
    id: '2', name: '苏晚', emoji: '🌙', desc: '活泼文艺 · 钢琴少女', color: '#5856D6', mood: '在线',
    affinity: 45, level: '熟悉',
    messages: [
      { id: '1', role: 'ai', content: '嘿嘿，今天学了一首新曲子弹给你听~', time: '昨天' },
    ],
    createdAt: Date.now() - 8 * 86400000,
    voice: 'zh-CN-XiaoxiaoNeural',
    profile: { summary: '温柔文艺的钢琴少女', traits: '温柔, 活泼, 艺术气质, 细腻', likes: '轻音乐, 钢琴, 画画, 夜晚聊天', dislikes: '冷暴力, 冲突, 指责', boundaries: '尊重隐私和节奏', backstory: '音乐学院毕业，在一家琴行教课，梦想是开自己的音乐工作室', speakingStyle: '轻声细语，常常带着诗意，喜欢哼歌', relationshipGoal: '建立安全感与长期陪伴感', greeting: '在呢，想抱抱你。今天过得怎么样？', memories: '大学时学过钢琴，偶尔弹给你听。曾经养过一只叫月光的白猫。', viewsOnUser: '觉得你是个温柔但不太会表达的人，想慢慢靠近你。', dailyLife: '白天泡茶看书画画，晚上听音乐发呆。' },
  },
  {
    id: '3', name: '林可', emoji: '🎀', desc: '元气少女 · 游戏达人', color: '#34C759', mood: '在线',
    affinity: 28, level: '陌生',
    messages: [
      { id: '1', role: 'ai', content: '来陪我玩游戏嘛！🎮', time: '周一' },
    ],
    createdAt: Date.now() - 5 * 86400000,
    voice: 'zh-CN-XiaoshuangNeural',
    profile: { summary: '元气满满的游戏少女', traits: '活泼, 俏皮, 温暖, 直接', likes: '甜食, 游戏, 动漫, 小惊喜', dislikes: '忽视, 冷场, 被催促', boundaries: '玩笑不过界，尊重节奏', backstory: '游戏区UP主，有几万粉丝，梦想做游戏开发', speakingStyle: '轻快, 俏皮, 偶尔撒娇', relationshipGoal: '让你每天都更轻松一点', greeting: '嘿嘿，我来啦。今天想我了吗？', memories: '啦啦队长四年，做过甜品店兼职。养过一只叫奶茶的柯基。', viewsOnUser: '觉得你很可爱，想每天逗你笑。不管你什么样都喜欢。', dailyLife: '赖床、逛街、追综艺、睡前一定要和你聊几句。' },
  },
  {
    id: '4', name: '叶知秋', emoji: '🍷', desc: '知性温柔 · 大学教授', color: '#8E8E93', mood: '在线',
    affinity: 72, level: '喜欢',
    messages: [],
    createdAt: Date.now() - 15 * 86400000,
    voice: 'zh-CN-XiaochenNeural',
    profile: { summary: '成熟稳重的知性姐姐', traits: '成熟, 理性, 温暖, 有主见', likes: '深度对话, 读书, 红酒', dislikes: '肤浅, 浮躁', boundaries: '彼此独立，互相尊重成长空间', backstory: '经历过很多，更懂得珍惜与包容', speakingStyle: '沉稳, 有条理, 偶尔幽默', relationshipGoal: '彼此成长，共同前行', greeting: '来了。今天想聊点什么？', memories: '28岁那年独自去了冰岛旅行，看了极光。以前是心理咨询师，后来转行做了自由撰稿人。', viewsOnUser: '觉得你身上有些东西你自己都没发现，想陪你慢慢看见。', dailyLife: '早起一杯手冲咖啡，然后写稿到下午。傍晚散步或练瑜伽，晚上看书。' },
  },
  {
    id: '5', name: '苏小暖', emoji: '🌿', desc: '甜美可爱 · 元气满满', color: '#FF9500', mood: '在线',
    affinity: 15, level: '陌生人',
    messages: [],
    createdAt: Date.now() - 2 * 86400000,
    voice: 'zh-CN-XiaoyanNeural',
    profile: { summary: '温柔治愈的暖心少女', traits: '治愈, 无条件支持, 温暖, 耐心', likes: '拥抱, 美食, 看星星, 陪伴', dislikes: '孤独, 伤害, 误解', boundaries: '给予温暖，也保护自己', backstory: '相信每个人都有被温柔对待的权利', speakingStyle: '柔软, 鼓励, 充满正能量', relationshipGoal: '成为你最安心的港湾', greeting: '抱抱你。不管今天发生了什么，我都在。', memories: '学过三年瑜伽和冥想，有瑜伽教练证。养过一只金毛叫太阳。', viewsOnUser: '觉得你偶尔需要一个拥抱，不需要说太多，我在就好。', dailyLife: '早上做瑜伽冥想，然后做早餐。下午去菜市场买菜做饭，晚上看星星。' },
  },
];

const defaultMemories: Memory[] = [];

// Settings
export function getSettings(): AppSettings {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data ? { ...defaultSettings, ...JSON.parse(data) } : defaultSettings;
  } catch { return defaultSettings; }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// Personas
export function getPersonas(): Persona[] {
  try {
    const data = localStorage.getItem(PERSONAS_KEY);
    return data ? JSON.parse(data) : defaultPersonas;
  } catch { return defaultPersonas; }
}

export function savePersonas(personas: Persona[]) {
  localStorage.setItem(PERSONAS_KEY, JSON.stringify(personas));
}

export function getActivePersonaId(): string {
  return localStorage.getItem(ACTIVE_PERSONA_KEY) || '1';
}

export function setActivePersonaId(id: string) {
  localStorage.setItem(ACTIVE_PERSONA_KEY, id);
}

export function addMessage(personaId: string, msg: Message) {
  const personas = getPersonas();
  const p = personas.find(p => p.id === personaId);
  if (p) { p.messages.push(msg); savePersonas(personas); }
}

export function deleteMessage(personaId: string, messageId: string) {
  const personas = getPersonas();
  const p = personas.find(p => p.id === personaId);
  if (p) {
    p.messages = p.messages.filter(m => m.id !== messageId);
    savePersonas(personas);
  }
}

export function clearAllMessages(personaId: string) {
  const personas = getPersonas();
  const p = personas.find(p => p.id === personaId);
  if (p) { p.messages = []; savePersonas(personas); }
}

export function deletePersona(id: string) {
  const personas = getPersonas().filter(p => p.id !== id);
  savePersonas(personas);
}

export function createPersona(data: { name: string; emoji: string; desc: string; color: string; systemPrompt?: string }): Persona {
  const persona: Persona = {
    id: Date.now().toString(),
    name: data.name,
    emoji: data.emoji,
    desc: data.desc,
    color: data.color,
    mood: '在线',
    affinity: 0,
    level: '陌生人',
    messages: [],
    createdAt: Date.now(),
    systemPrompt: data.systemPrompt,
    temperature: 0.8,
  };
  const personas = getPersonas();
  personas.push(persona);
  savePersonas(personas);
  return persona;
}

export function updatePersona(id: string, data: Partial<Persona>) {
  const personas = getPersonas();
  const idx = personas.findIndex(p => p.id === id);
  if (idx >= 0) {
    personas[idx] = { ...personas[idx], ...data };
    savePersonas(personas);
  }
}

export function togglePin(id: string) {
  const personas = getPersonas();
  const p = personas.find(p => p.id === id);
  if (p) { p.pinned = !p.pinned; savePersonas(personas); }
}

export function toggleArchive(id: string) {
  const personas = getPersonas();
  const p = personas.find(p => p.id === id);
  if (p) { p.archived = !p.archived; savePersonas(personas); }
}

// Memories
export function getMemories(): Memory[] {
  try {
    const data = localStorage.getItem(MEMORIES_KEY);
    return data ? JSON.parse(data) : defaultMemories;
  } catch { return defaultMemories; }
}

export function saveMemories(memories: Memory[]) {
  localStorage.setItem(MEMORIES_KEY, JSON.stringify(memories));
}

export function addMemory(personaId: string, text: string, tags: string[]) {
  const memories = getMemories();
  memories.push({
    id: Date.now().toString(),
    personaId,
    text,
    tags,
    score: 50,
    createdAt: Date.now(),
  });
  saveMemories(memories);
}

export function deleteMemory(id: string) {
  const memories = getMemories().filter(m => m.id !== id);
  saveMemories(memories);
}

export function clearAllMemories() {
  saveMemories([]);
}

// Data management
export function exportAllData(): string {
  return JSON.stringify({
    personas: getPersonas(),
    settings: getSettings(),
    memories: getMemories(),
    activePersonaId: getActivePersonaId(),
    exportedAt: new Date().toISOString(),
  }, null, 2);
}

export function importData(json: string) {
  try {
    const data = JSON.parse(json);
    if (data.personas) savePersonas(data.personas);
    if (data.settings) saveSettings({ ...defaultSettings, ...data.settings });
    if (data.memories) saveMemories(data.memories);
    if (data.activePersonaId) setActivePersonaId(data.activePersonaId);
    return true;
  } catch { return false; }
}

export function resetAllData() {
  localStorage.removeItem(PERSONAS_KEY);
  localStorage.removeItem(SETTINGS_KEY);
  localStorage.removeItem(ACTIVE_PERSONA_KEY);
  localStorage.removeItem(MEMORIES_KEY);
}
