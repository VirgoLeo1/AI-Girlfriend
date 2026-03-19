export interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  time: string;
}

export interface PersonaProfile {
  summary: string;
  traits: string;
  likes: string;
  dislikes: string;
  boundaries: string;
  backstory: string;
  speakingStyle: string;
  relationshipGoal: string;
  greeting: string;
  memories: string;
  viewsOnUser: string;
  dailyLife: string;
}

export interface Persona {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  color: string;
  mood: string;
  affinity: number;
  level: string;
  messages: Message[];
  createdAt: number;
  profile?: PersonaProfile;
  systemPrompt?: string;
  temperature?: number;
  pinned?: boolean;
  archived?: boolean;
}

export interface Memory {
  id: string;
  personaId: string;
  text: string;
  tags: string[];
  score: number;
  createdAt: number;
}

export interface AppSettings {
  apiKey: string;
  apiBase: string;
  model: string;
  personaName: string;
  voiceEnabled: boolean;
  voiceSpeed: number;
  voiceName: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
}

export interface SavedSticker {
  id: string;
  type: 'emoji' | 'image' | 'gif';
  content: string; // emoji char or image url
  label?: string;
  addedAt: number;
}

export type Page = 'chats' | 'chat' | 'memory' | 'affinity' | 'settings';
