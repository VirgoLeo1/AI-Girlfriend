import { invoke } from '@tauri-apps/api/tauri';
import { isTauri } from './tauriClient';
import type { SkillToggle } from './types';

export async function scanSkills(dir: string) {
  if (!isTauri()) return [] as SkillToggle[];
  try {
    const result = await invoke<SkillToggle[]>('scan_skills', { dir });
    return result ?? [];
  } catch {
    return [];
  }
}
