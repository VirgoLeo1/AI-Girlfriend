export type ThemePreset = {
  label: string;
  voice: string; // Edge TTS voice ID
  light: { primary: string; primaryHover: string; primaryLight: string; bg: string; panel: string; panelSolid: string; text: string; subtext: string; border: string; chatBg: string; };
  dark:  { primary: string; primaryHover: string; primaryLight: string; bg: string; panel: string; panelSolid: string; text: string; subtext: string; border: string; chatBg: string; };
};

function h2r(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}

function make(
  light: { primary: string; accent: string; bg: string; surface: string; text: string; subtext?: string; border?: string },
  dark:  { primary: string; accent: string; bg: string; surface: string; text: string; subtext?: string; border?: string }
) {
  return {
    light: {
      primary: light.primary, primaryHover: light.accent, primaryLight: `rgba(${h2r(light.primary)},0.12)`,
      bg: light.bg, panel: light.surface, panelSolid: light.bg === '#FFFFFF' ? '#FFFFFF' : light.surface,
      text: light.text, subtext: light.subtext ?? '#888888', border: light.border ?? light.primary + '30',
      chatBg: light.bg,
    },
    dark: {
      primary: dark.primary, primaryHover: dark.accent, primaryLight: `rgba(${h2r(dark.primary)},0.12)`,
      bg: dark.bg, panel: dark.surface, panelSolid: dark.surface,
      text: dark.text, subtext: dark.subtext ?? '#888888', border: dark.border ?? dark.primary + '25',
      chatBg: dark.bg,
    },
  };
}

function makeWithVoice(
  voice: string,
  light: { primary: string; accent: string; bg: string; surface: string; text: string; subtext?: string; border?: string },
  dark:  { primary: string; accent: string; bg: string; surface: string; text: string; subtext?: string; border?: string }
) {
  return { voice, ...make(light, dark) };
}

const t = {
  gentle: makeWithVoice('zh-CN-XiaoxiaoNeural',
    { primary: '#FFB6C1', accent: '#FF69B4', bg: '#FFF8FB', surface: '#FFF0F5', text: '#3A2E2E', subtext: '#8A7078' },
    { primary: '#FF8FAB', accent: '#FF4D8D', bg: '#1A1416', surface: '#241B1F', text: '#F5DDE4', subtext: '#A08890' }
  ),
  night: makeWithVoice('zh-CN-XiaomoNeural',
    { primary: '#8A7CFF', accent: '#CBA6F7', bg: '#F4F5FF', surface: '#E8EAFD', text: '#2A2A40', subtext: '#6A6890' },
    { primary: '#8A7CFF', accent: '#CBA6F7', bg: '#1E1E2E', surface: '#2A2A40', text: '#EAEAF0', subtext: '#8888A0' }
  ),
  tech: makeWithVoice('zh-CN-XiaochenNeural',
    { primary: '#22D3EE', accent: '#38BDF8', bg: '#F1F5F9', surface: '#E2E8F0', text: '#0F172A', subtext: '#475569', border: '#CBD5E1' },
    { primary: '#22D3EE', accent: '#38BDF8', bg: '#0F172A', surface: '#1E293B', text: '#E0F2FE', subtext: '#7CB8D0' }
  ),
  sakura: makeWithVoice('zh-CN-XiaoyiNeural',
    { primary: '#FFB0C0', accent: '#FF8DAA', bg: '#FFF5F7', surface: '#FFE4E1', text: '#4A2E2E', subtext: '#9A7880' },
    { primary: '#FF9BB0', accent: '#FF6F91', bg: '#1F1416', surface: '#2A1B1E', text: '#FFD9E0', subtext: '#B09098' }
  ),
  mature: makeWithVoice('zh-CN-XiaoqiuNeural',
    { primary: '#E63946', accent: '#FF6B6B', bg: '#FFF5F5', surface: '#FFE3E3', text: '#3A1E1E', subtext: '#8A6060' },
    { primary: '#E63946', accent: '#FF6B6B', bg: '#2C0A0A', surface: '#5A1E1E', text: '#FFD6D6', subtext: '#B08888' }
  ),
  minimal: makeWithVoice('zh-CN-XiaohanNeural',
    { primary: '#007AFF', accent: '#5856D6', bg: '#FFFFFF', surface: '#F5F5F5', text: '#111111', subtext: '#6E6E73', border: '#E5E5EA' },
    { primary: '#0A84FF', accent: '#7D7AFF', bg: '#000000', surface: '#1C1C1E', text: '#F2F2F7', subtext: '#8E8E93', border: '#2C2C2E' }
  ),
  mono: makeWithVoice('zh-CN-XiaoruiNeural',
    { primary: '#6B7280', accent: '#4B5563', bg: '#F5F5F5', surface: '#FFFFFF', text: '#111111', subtext: '#6B7280', border: '#E0E0E0' },
    { primary: '#A1A1AA', accent: '#D4D4D8', bg: '#111113', surface: '#19191C', text: '#C8C8CC', subtext: '#78787C', border: '#2A2A2E' }
  ),
  candy: makeWithVoice('zh-CN-XiaoshuangNeural',
    { primary: '#E8568A', accent: '#D94578', bg: '#FFF5F8', surface: '#FFE4EE', text: '#3D1028', subtext: '#987088' },
    { primary: '#F48FB1', accent: '#F8BBD0', bg: '#1A0A12', surface: '#24121C', text: '#F0D4E0', subtext: '#A08898' }
  ),
};

export const themePresets: ThemePreset[] = [
  { label: '粉红',    voice: 'zh-CN-XiaoxiaoNeural', ...t.gentle },
  { label: '紫色',    voice: 'zh-CN-XiaomoNeural',   ...t.night },
  { label: '青蓝',    voice: 'zh-CN-XiaochenNeural', ...t.tech },
  { label: '樱红',    voice: 'zh-CN-XiaoyiNeural',   ...t.sakura },
  { label: '深红',    voice: 'zh-CN-XiaoqiuNeural',  ...t.mature },
  { label: '蓝白',    voice: 'zh-CN-XiaohanNeural',  ...t.minimal },
  { label: '灰黑',    voice: 'zh-CN-XiaoruiNeural',  ...t.mono },
  { label: '糖果',    voice: 'zh-CN-XiaoshuangNeural', ...t.candy },
];

export function applyThemePreset(preset: ThemePreset, mode: 'light' | 'dark', root: HTMLElement) {
  const v = mode === 'dark' ? preset.dark : preset.light;
  root.style.setProperty('--color-primary', v.primary);
  root.style.setProperty('--color-primary-hover', v.primaryHover);
  root.style.setProperty('--color-primary-light', v.primaryLight);
  root.style.setProperty('--color-bg', v.bg);
  root.style.setProperty('--color-panel', v.panel);
  root.style.setProperty('--color-panel-solid', v.panelSolid);
  root.style.setProperty('--color-text', v.text);
  root.style.setProperty('--color-subtext', v.subtext);
  root.style.setProperty('--color-border', v.border);
  root.setAttribute('data-theme', mode);
  root.classList.toggle('dark', mode === 'dark');
}

export function getPresetVars(preset: ThemePreset, mode: 'light' | 'dark') {
  const v = mode === 'dark' ? preset.dark : preset.light;
  return {
    '--color-primary': v.primary,
    '--color-primary-hover': v.primaryHover,
    '--color-primary-light': v.primaryLight,
    '--color-bg': v.bg,
    '--color-panel': v.panel,
    '--color-panel-solid': v.panelSolid,
    '--color-text': v.text,
    '--color-subtext': v.subtext,
    '--color-border': v.border,
  };
}
