/**
 * 移动端 API 层 - 使用 localStorage 存储数据
 * 不依赖 Tauri invoke，后续可替换为 HTTP fetch 调用后端 API
 */

import type { AppState, Message, Settings } from '../types';
import { defaultState } from '../seed';

const STORAGE_KEY = 'aigf_state_v2';

// 预留后端 API 地址配置
let API_BASE = '';

export function setApiBase(url: string) {
  API_BASE = url;
}

export function getApiBase(): string {
  return API_BASE;
}

/** 读取应用状态 */
export async function readState(): Promise<string | null> {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEY);
}

/** 写入应用状态 */
export async function writeState(payload: string) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, payload);
}

/** 追加消息到会话 */
export async function appendMessage(conversationId: string, message: Message) {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const state = JSON.parse(raw) as AppState;
    const current = state.messagesByConversation[conversationId] ?? [];
    state.messagesByConversation[conversationId] = [...current, message];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('mobile appendMessage failed:', e);
  }
}

/** 心跳（移动端暂为空实现） */
export async function heartbeat(_snapshot: string) {
  // 移动端暂不处理心跳
}

/** 写入记忆快照（移动端暂为空实现） */
export async function writeMemorySnapshot(_payload: string) {
  // 移动端暂不处理
}

/** TTS 语音合成（移动端使用 Edge TTS） */
export async function ttsSpeak(_payload: { settings: Settings; input: string }): Promise<null> {
  // 移动端暂不支持 OpenAI TTS，使用 Edge TTS 或浏览器内置
  return null;
}

/** 判断是否为移动端（非 Tauri 环境） */
export function isMobile(): boolean {
  return typeof window !== 'undefined' && !Boolean((window as any).__TAURI__);
}

/** 加载状态（移动端使用 localStorage） */
export async function loadStateMobile(): Promise<AppState> {
  const defaults = defaultState();
  try {
    if (typeof localStorage === 'undefined') return defaults;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as AppState;
    return mergeState(defaults, parsed);
  } catch (e) {
    console.error('loadStateMobile failed:', e);
    return defaults;
  }
}

/** 保存状态（移动端使用 localStorage） */
export async function saveStateMobile(state: AppState) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function mergeState(defaults: AppState, parsed: AppState): AppState {
  const merged: AppState = {
    ...defaults,
    ...parsed,
    settings: { ...defaults.settings, ...parsed.settings },
  };

  if (!merged.settings.skills || merged.settings.skills.length === 0) {
    merged.settings.skills = defaults.settings.skills;
  }
  if (!merged.settings.channels || merged.settings.channels.length === 0) {
    merged.settings.channels = defaults.settings.channels;
  }
  if (!merged.settings.integrations || merged.settings.integrations.length === 0) {
    merged.settings.integrations = defaults.settings.integrations;
  }
  if (!merged.settings.skillsDir) {
    merged.settings.skillsDir = defaults.settings.skillsDir;
  }
  if (!merged.settings.integrationConfigs) {
    merged.settings.integrationConfigs = defaults.settings.integrationConfigs;
  }

  merged.settings.ttsProvider = (merged.settings.ttsProvider ?? defaults.settings.ttsProvider) as AppState['settings']['ttsProvider'];
  merged.settings.ttsSpeed = typeof merged.settings.ttsSpeed === 'number' ? merged.settings.ttsSpeed : defaults.settings.ttsSpeed;

  if (merged.memories?.length) {
    merged.memories = merged.memories.map((m: any) => ({
      ...m,
      personaId: m.personaId || merged.activePersonaId || defaults.activePersonaId,
    }));
  }

  if (merged.personas?.length) {
    merged.personas = merged.personas.map((p: any, idx: number) => ({
      ...p,
      pinned: Boolean(p.pinned),
      profile: p.profile ?? defaults.personas[Math.min(idx, defaults.personas.length - 1)]?.profile ?? {
        summary: '', traits: '', likes: '', dislikes: '', boundaries: '',
        backstory: '', speakingStyle: '', relationshipGoal: '', greeting: '',
      },
    }));
  } else {
    merged.personas = defaults.personas;
  }

  return merged;
}
