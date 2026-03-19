import { invoke } from '@tauri-apps/api/tauri';
import { isTauri } from './tauriClient';

export async function startTelegram(botToken: string, chatId?: string) {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('start_telegram', { botToken, chatId });
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function stopTelegram() {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('stop_telegram');
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function startDiscord(botToken: string, channelId: string) {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('start_discord', { botToken, channelId });
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function stopDiscord() {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('stop_discord');
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function testTelegram(botToken: string) {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('test_telegram', { botToken });
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function testFeishu(appId: string, appSecret: string) {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('test_feishu', { appId, appSecret });
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function startDingtalk(webhookUrl: string, chatId?: string) {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('start_dingtalk', { webhookUrl, chatId });
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function stopDingtalk() {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('stop_dingtalk');
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function testDingtalk(webhookUrl: string) {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('test_dingtalk', { webhookUrl });
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}

export async function sendDingtalkMessage(webhookUrl: string, content: string) {
  if (!isTauri()) return { ok: false, message: 'not tauri' };
  try {
    return await invoke<{ ok: boolean; message: string }>('send_dingtalk_message', { webhookUrl, content });
  } catch (error: any) {
    return { ok: false, message: error?.toString?.() ?? 'failed' };
  }
}
