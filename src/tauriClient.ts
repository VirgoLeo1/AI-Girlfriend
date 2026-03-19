import { invoke } from '@tauri-apps/api/tauri';
import type { Message, Settings } from './types';

export function isTauri() {
  return typeof window !== 'undefined' && Boolean((window as any).__TAURI__);
}

export async function readState(): Promise<string | null> {
  if (!isTauri()) return null;
  try {
    return await invoke<string | null>('read_state');
  } catch (e) {
    console.error('readState failed:', e);
    return null;
  }
}

export async function writeState(payload: string) {
  if (!isTauri()) return;
  try {
    await invoke('write_state', { payload });
  } catch (e) {
    console.error('writeState failed:', e);
  }
}

export async function appendMessage(conversationId: string, message: Message) {
  if (!isTauri()) return;
  try {
    await invoke('append_message', {
      conversationId,
      message: JSON.stringify(message),
    });
  } catch (e) {
    console.error('appendMessage failed:', e);
  }
}

export async function heartbeat(snapshot: string) {
  if (!isTauri()) return;
  try {
    await invoke('heartbeat', { snapshot });
  } catch (e) {
    // silent
  }
}

export async function writeMemorySnapshot(payload: string) {
  if (!isTauri()) return;
  try {
    await invoke('write_memory_snapshot', { payload });
  } catch (e) {
    // silent
  }
}

export async function readLog(name: string, limit = 200): Promise<string> {
  if (!isTauri()) return '';
  try {
    return await invoke<string>('read_logs', { name, limit });
  } catch (e) {
    console.error('readLog failed:', e);
    return '';
  }
}

export async function exportMemoryPackage(): Promise<string> {
  if (!isTauri()) return '';
  try {
    return await invoke<string>('export_memory_package');
  } catch (e) {
    console.error('exportMemoryPackage failed:', e);
    return '';
  }
}

export async function ttsSpeak(payload: { settings: Settings; input: string }) {
  if (!isTauri()) return null;
  try {
    return await invoke<{ dataUrl: string }>('tts_speech', { payload: JSON.stringify(payload) });
  } catch (e) {
    console.error('ttsSpeak failed:', e);
    return null;
  }
}
