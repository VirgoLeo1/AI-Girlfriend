import React, { useState } from 'react';
import { Page, AppSettings, Persona } from '../types';
import TabBar from './TabBar';
import { aiPresets } from '../store/presets';

interface Props {
  settings: AppSettings;
  personas: Persona[];
  onSave: (s: AppSettings) => void;
  onCreatePersona: (data: { name: string; emoji: string; desc: string; color: string; systemPrompt?: string }) => void;
  onEditPersona: (id: string, data: Partial<Persona>) => void;
  onDeletePersona: (id: string) => void;
  onExport: () => void;
  onImport: (json: string) => boolean;
  onClearMessages: (id: string) => void;
  onClearAllMemories: () => void;
  onResetAll: () => void;
  activeId: string;
  onBack: () => void;
  onSwitchPage: (p: Page) => void;
  activePage: Page;
}

export default function SettingsPage({ settings, personas, onSave, onCreatePersona, onEditPersona, onDeletePersona, onExport, onImport, onClearMessages, onClearAllMemories, onResetAll, activeId, onBack, onSwitchPage, activePage }: Props) {
  const [s, setS] = useState(settings);
  const [selectedPreset, setSelectedPreset] = useState(() => {
    const idx = aiPresets.findIndex(p => p.apiBase && settings.apiBase && p.apiBase.includes(new URL(settings.apiBase).hostname));
    return idx >= 0 ? idx : 0;
  });
  const [showPresetDropdown, setShowPresetDropdown] = useState(false);
  const [showModelDropdown, setShowModelDropdown] = useState(false);

  // Sync external settings changes
  React.useEffect(() => {
    setS(settings);
    // Also sync selected preset based on apiBase
    const idx = aiPresets.findIndex(p => p.apiBase && settings.apiBase && p.apiBase.includes(new URL(settings.apiBase).hostname));
    if (idx >= 0) setSelectedPreset(idx);
  }, [settings.apiBase, settings.model]);

  const update = (key: keyof AppSettings, val: any) => {
    const next = { ...s, [key]: val };
    setS(next);
    onSave(next);
  };

  const handlePresetChange = (idx: number) => {
    setSelectedPreset(idx);
    const preset = aiPresets[idx];
    // Batch update: apiBase + model in one state update to avoid race condition
    const next = {
      ...s,
      apiBase: preset.apiBase,
      model: preset.models.length > 0 ? preset.models[0] : s.model,
    };
    setS(next);
    onSave(next);
    setShowPresetDropdown(false);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const ok = onImport(reader.result as string);
        alert(ok ? '导入成功！' : '导入失败，请检查文件格式');
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleClearMessages = () => {
    if (confirm('确定清除当前人格的所有聊天记录？')) {
      onClearMessages(activeId);
    }
  };

  const handleClearMemories = () => {
    if (confirm('确定清除所有记忆？')) {
      onClearAllMemories();
    }
  };

  const handleResetAll = () => {
    if (confirm('确定重置所有数据？此操作不可恢复！')) {
      onResetAll();
      window.location.reload();
    }
  };

  const currentPreset = aiPresets[selectedPreset];

  return (
    <div style={style.page}>
      <div style={style.header}>
        <div style={style.backBtn} onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#007AFF" strokeWidth="2.5"><path d="M15 18l-6-6 6-6"/></svg>
        </div>
        <h1 style={style.title}>⚙️ 设置</h1>
      </div>
      <div style={style.body}>
        {/* AI 配置 */}
        <div style={style.group}>
          <div style={style.groupTitle}>AI 配置预设</div>
          <div style={style.item}>
            <span style={style.label}>预设</span>
            <div style={style.dropdown} onClick={() => setShowPresetDropdown(!showPresetDropdown)}>
              <span style={style.dropdownText}>{aiPresets[selectedPreset].name}</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8E8E93" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
            </div>
          </div>
          {showPresetDropdown && (
            <div style={style.dropdownMenu}>
              {aiPresets.map((p, i) => (
                <div key={p.name} style={style.dropdownItem} onClick={() => handlePresetChange(i)}>
                  {p.name} {i === selectedPreset && '✓'}
                </div>
              ))}
            </div>
          )}
          <div style={style.item}>
            <span style={style.label}>API 地址</span>
            <input style={style.input} value={s.apiBase} onChange={e => update('apiBase', e.target.value)} placeholder="https://api.openai.com/v1" />
          </div>
          <div style={style.item}>
            <span style={style.label}>API Key</span>
            <input style={style.input} type="password" value={s.apiKey} onChange={e => update('apiKey', e.target.value)} placeholder="sk-..." />
          </div>
          <div style={style.item}>
            <span style={style.label}>模型</span>
            <div style={style.dropdown} onClick={() => setShowModelDropdown(!showModelDropdown)}>
              <span style={style.dropdownText}>{s.model}</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8E8E93" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
            </div>
          </div>
          {showModelDropdown && currentPreset.models.length > 0 && (
            <div style={style.dropdownMenu}>
              {currentPreset.models.map(m => (
                <div key={m} style={style.dropdownItem} onClick={() => { update('model', m); setShowModelDropdown(false); }}>
                  {m} {m === s.model && '✓'}
                </div>
              ))}
            </div>
          )}
          <div style={style.item}>
            <span style={style.label}>手动输入模型名</span>
            <input style={style.input} value={s.model} onChange={e => update('model', e.target.value)} placeholder="如：gpt-4o-mini" />
          </div>
        </div>

        {/* AI 参数 */}
        <div style={style.group}>
          <div style={style.groupTitle}>AI 参数</div>
          <div style={style.item}>
            <span style={style.label}>Temperature: {s.temperature.toFixed(1)}</span>
            <input type="range" min="0" max="2" step="0.1" value={s.temperature} onChange={e => update('temperature', parseFloat(e.target.value))} style={style.slider} />
          </div>
          <div style={style.item}>
            <span style={style.label}>Max Tokens: {s.maxTokens}</span>
            <input type="range" min="100" max="4000" step="100" value={s.maxTokens} onChange={e => update('maxTokens', parseInt(e.target.value))} style={style.slider} />
          </div>
          <div style={style.itemColumn}>
            <span style={style.label}>System Prompt</span>
            <textarea style={style.textarea} value={s.systemPrompt} onChange={e => update('systemPrompt', e.target.value)} placeholder="全局系统提示词" rows={3} />
          </div>
        </div>

        {/* 语音设置 */}
        <div style={style.group}>
          <div style={style.groupTitle}>数据管理</div>
          <div style={style.actionItem} onClick={onExport}>
            <span style={style.actionIcon}>📤</span>
            <span style={style.label}>导出所有数据</span>
          </div>
          <div style={style.actionItem} onClick={handleImport}>
            <span style={style.actionIcon}>📥</span>
            <span style={style.label}>导入数据</span>
          </div>
          <div style={style.actionItem} onClick={handleClearMessages}>
            <span style={style.actionIcon}>💬</span>
            <span style={style.label}>清除当前聊天记录</span>
          </div>
          <div style={style.actionItem} onClick={handleClearMemories}>
            <span style={style.actionIcon}>🧠</span>
            <span style={style.label}>清除所有记忆</span>
          </div>
          <div style={{ ...style.actionItem, borderBottom: '0.5px solid #E5E5EA' }} onClick={handleResetAll}>
            <span style={style.actionIcon}>⚠️</span>
            <span style={{ ...style.label, color: '#FF3B30' }}>重置所有数据</span>
          </div>
        </div>

        {/* 关于 */}
        <div style={style.group}>
          <div style={style.groupTitle}>关于</div>
          <div style={style.item}>
            <span style={style.label}>版本</span>
            <span style={style.value}>1.0.0 Mobile</span>
          </div>
          <div style={style.item}>
            <span style={style.label}>AI Girlfriend</span>
            <span style={style.value}>独立手机版 🌸</span>
          </div>
        </div>
      </div>
      <TabBar page={activePage} onSwitch={onSwitchPage} />
    </div>
  );
}

const style: Record<string, React.CSSProperties> = {
  page: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff' },
  header: { display: 'flex', alignItems: 'center', gap: 8, padding: 'calc(12px + var(--safe-top)) 16px 12px', background: '#F5F5F5' },
  backBtn: { width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  title: { fontSize: 20, fontWeight: 700, color: '#111' },
  body: { flex: 1, overflowY: 'auto' as const },
  group: { padding: '0 20px' },
  groupTitle: { fontSize: 12, color: '#6E6E73', textTransform: 'uppercase' as const, padding: '10px 0 4px' },
  item: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '0.5px solid #E5E5EA' },
  itemColumn: { padding: '14px 0', borderBottom: '0.5px solid #E5E5EA' },
  label: { fontSize: 15, color: '#111' },
  value: { fontSize: 13, color: '#6E6E73' },
  input: { width: '55%', textAlign: 'right' as const, border: 'none', outline: 'none', fontSize: 13, color: '#007AFF', background: 'transparent' },
  textarea: { width: '100%', padding: '10px 14px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 13, color: '#111', outline: 'none', resize: 'vertical' as const, boxSizing: 'border-box' as const, lineHeight: 1.5, marginTop: 8 },
  toggle: { width: 48, height: 28, borderRadius: 14, position: 'relative' as const, cursor: 'pointer', transition: 'background 0.2s', flexShrink: 0 },
  knob: { width: 24, height: 24, background: '#fff', borderRadius: '50%', position: 'absolute' as const, top: 2, left: 2, transition: 'transform 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' },
  slider: { width: '100%', accentColor: '#007AFF', height: 4, marginTop: 8 },
  dropdown: { display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' },
  dropdownText: { fontSize: 13, color: '#007AFF' },
  dropdownMenu: { background: '#F5F5F5', borderRadius: 12, overflow: 'hidden', marginBottom: 8 },
  dropdownItem: { padding: '10px 16px', fontSize: 14, color: '#111', cursor: 'pointer', borderBottom: '0.5px solid #E5E5EA' },
  personaItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '0.5px solid #E5E5EA' },
  personaAvatar: { width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: '#fff', flexShrink: 0 },
  personaInfo: { flex: 1 },
  personaName: { fontSize: 14, fontWeight: 600, color: '#111' },
  personaDesc: { fontSize: 11, color: '#6E6E73' },
  hint: { fontSize: 12, color: '#AEAEB2', padding: '8px 0', textAlign: 'center' as const },
  actionItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', borderBottom: '0.5px solid #E5E5EA', cursor: 'pointer' },
  actionIcon: { fontSize: 20 },
};
