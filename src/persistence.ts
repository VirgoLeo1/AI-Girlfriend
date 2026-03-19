import type { AppState } from './types';
import { defaultState } from './seed';
import { isTauri, readState, writeState } from './tauriClient';

const STORAGE_KEY = 'aigf_state_v2';

export async function loadStateAsync(): Promise<AppState> {
  const defaults = defaultState();
  try {
    if (isTauri()) {
      const raw = await readState();
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as AppState;
      return mergeState(defaults, parsed);
    }
    if (typeof localStorage === 'undefined') return defaults;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as AppState;
    return mergeState(defaults, parsed);
  } catch (e) {
    console.error('loadStateAsync failed:', e);
    return defaults;
  }
}

function mergeState(defaults: AppState, parsed: AppState): AppState {
  const merged: AppState = {
    ...defaults,
    ...parsed,
    settings: { ...defaults.settings, ...parsed.settings },
  };

  // Ensure arrays/objects are properly initialized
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
  } else {
    const cleaned = { ...merged.settings.integrationConfigs };
    delete (cleaned as any).wechat;
    merged.settings.integrationConfigs = {
      ...defaults.settings.integrationConfigs,
      ...cleaned,
    };
  }
  merged.settings.memorySearchTimeoutMs =
    typeof merged.settings.memorySearchTimeoutMs === 'number'
      ? merged.settings.memorySearchTimeoutMs
      : defaults.settings.memorySearchTimeoutMs;
  merged.settings.ttsProvider = (merged.settings.ttsProvider ?? defaults.settings.ttsProvider) as AppState['settings']['ttsProvider'];
  merged.settings.ttsModel = merged.settings.ttsModel || defaults.settings.ttsModel;
  merged.settings.ttsSpeed =
    typeof merged.settings.ttsSpeed === 'number' ? merged.settings.ttsSpeed : defaults.settings.ttsSpeed;
  merged.settings.ttsFormat = merged.settings.ttsFormat || defaults.settings.ttsFormat;

  // Ensure memories have personaId
  if (merged.memories?.length) {
    merged.memories = merged.memories.map((m: any) => ({
      ...m,
      personaId: m.personaId || merged.activePersonaId || defaults.activePersonaId,
    }));
  }

  // Ensure personas have profiles
  if (merged.personas?.length) {
    merged.personas = merged.personas.map((p: any, idx: number) => ({
      ...p,
      pinned: Boolean(p.pinned),
      profile: p.profile ?? defaults.personas[Math.min(idx, defaults.personas.length - 1)]?.profile ?? {
        summary: '',
        traits: '',
        likes: '',
        dislikes: '',
        boundaries: '',
        backstory: '',
        speakingStyle: '',
        relationshipGoal: '',
        greeting: '',
      },
    }));
  } else {
    merged.personas = defaults.personas;
  }

  return merged;
}

export async function saveStateAsync(state: AppState) {
  if (isTauri()) {
    await writeState(JSON.stringify(state));
    return;
  }
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
