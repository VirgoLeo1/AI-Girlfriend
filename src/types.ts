export type Message = {
  id: string;
  speaker: 'user' | 'ai';
  text: string;
  ts: string;
  emotion?: string;
  replyTo?: string;  // 引用的消息 ID
  sticker?: string;  // 表情包标识，如 'laugh' / 'cry' / 'love'
  gifUrl?: string;   // GIF 表情包 URL
  images?: string[]; // 图片 base64 URL 列表
};

/** 用户自定义表情包 */
export type UserSticker = {
  id: string;           // 唯一 ID
  imageUrl: string;     // 图片 base64 或 URL
  aiTag: string;        // AI 识别的标签
  searchKeywords: string[]; // 搜索关键词
  createdAt: string;    // 创建时间
};

export type Conversation = {
  id: string;
  title: string;
  last: string;
  pinned?: boolean;
  personaId?: string; // 关联的人格卡ID
};

export type Persona = {
  id: string;
  name: string;
  mood: string;
  color: string;
  pinned?: boolean;
  voice?: string; // 该人格专属声音 ID
  profile: PersonaProfile;
};

export type PersonaProfile = {
  summary: string;
  traits: string;
  likes: string;
  dislikes: string;
  boundaries: string;
  backstory: string;
  speakingStyle: string;
  relationshipGoal: string;
  greeting: string;
  avatar?: string;
  memories?: string;          // 个人经历和记忆（比如"小时候养过一只猫"、"大学学的是设计"）
  viewsOnUser?: string;       // 对用户的看法和态度（比如"觉得你很有趣，偶尔想逗你"）
  dailyLife?: string;         // 日常生活描述（比如"平时喜欢画画和喝咖啡"）
};

export type MemoryItem = {
  id: string;
  title: string;
  content: string;           // 记忆详细内容
  heat: number;              // 热度 (0-100)
  emotion: string;           // 情感标签
  emotionIntensity: number;  // 情感强度 (0-100)
  importance: number;        // 重要性 (0-100)
  frequency: number;         // 被提及次数
  conversationId: string;
  personaId: string;
  lastSeen: number;
  createdAt: number;         // 创建时间
  archived: boolean;         // 是否归档
  tags: string[];            // 分类标签
};

export type Settings = {
  providerPresetId: string; // e.g. 'deepseek', 'qwen'
  providerUrl: string;
  apiKey: string;
  model: string;
  embedModel: string;
  temperature: number;
  maxTokens: number;
  dataDir: string;
  heartbeatSec: number;
  memoryEncryption: boolean;
  memorySearchTopK: number;
  memorySearchTimeoutMs: number;
  memorySnapshotLimit: number;
  memorySummaryIntervalSec: number;
  theme: 'light' | 'dark';
  language: 'zh-CN' | 'en-US';
  voice: string;
  ttsProvider: 'openai' | 'system' | 'edge';
  ttsModel: string;
  ttsSpeed: number;
  ttsFormat: string;
  chatBackground: string;
  themeVars: Record<string, string>; // CSS custom properties for theming
  themePresetName: string; // Current theme preset name (e.g. '💜 紫韵')
  skillsDir: string;
  skills: SkillToggle[];
  channels: ToggleItem[];
  integrations: ToggleItem[];
  integrationConfigs: Record<string, IntegrationConfig>;
  externalSessions: ExternalSessionMapping[]; // 外部会话默认人格/会话映射
  userStickers: UserSticker[]; // 用户自定义表情包
};

export type ExternalSessionMapping = {
  channelId: string;      // 集成平台 ID，如 'dingtalk', 'telegram'
  personaId: string;      // 默认人格 ID
  conversationId: string; // 默认会话 ID（可选，空字符串表示自动创建）
  enabled: boolean;       // 是否启用该映射
};

export type SkillToggle = {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
};

export type ToggleItem = {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
};

export type IntegrationConfig = {
  fields: Record<string, string>;
  connected: boolean;
};

export type AppState = {
  conversations: Conversation[];
  messagesByConversation: Record<string, Message[]>;
  personas: Persona[];
  activeConversationId: string;
  activePersonaId: string;
  memories: MemoryItem[];
  settings: Settings;
  hasOnboarded: boolean;
  gender?: 'male' | 'female'; // 用户选择的性别偏好
};
