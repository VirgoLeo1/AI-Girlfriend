import React, { useState } from 'react';
import type { Settings } from '../../types';

interface SettingsPageProps {
  settings: Settings;
  onSave: (settings: Settings) => void;
  onResetAll: () => void;
  onClearChats: () => void;
  onClearMemories: () => void;
}

export function SettingsPage({
  settings,
  onSave,
  onResetAll,
  onClearChats,
  onClearMemories,
}: SettingsPageProps) {
  const [editing, setEditing] = useState<Settings>({ ...settings });

  function handleSave() {
    onSave(editing);
    alert('设置已保存');
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>⚙️ 设置</h2>
      </div>

      <div style={styles.list}>
        {/* API 配置 */}
        <div style={styles.section}>
          <div style={styles.sectionTitle}>API 配置</div>

          <div style={styles.field}>
            <label style={styles.label}>API 地址</label>
            <input
              style={styles.input}
              value={editing.providerUrl}
              onChange={(e) => setEditing({ ...editing, providerUrl: e.target.value })}
              placeholder="https://api.openai.com"
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>API Key</label>
            <input
              style={styles.input}
              type="password"
              value={editing.apiKey}
              onChange={(e) => setEditing({ ...editing, apiKey: e.target.value })}
              placeholder="sk-..."
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>模型</label>
            <input
              style={styles.input}
              value={editing.model}
              onChange={(e) => setEditing({ ...editing, model: e.target.value })}
              placeholder="gpt-4o-mini"
            />
          </div>
        </div>

        {/* 通用设置 */}
        <div style={styles.section}>
          <div style={styles.sectionTitle}>通用</div>

          <div style={styles.field}>
            <label style={styles.label}>语言</label>
            <select
              style={styles.input}
              value={editing.language}
              onChange={(e) => setEditing({ ...editing, language: e.target.value as 'zh-CN' | 'en-US' })}
            >
              <option value="zh-CN">中文</option>
              <option value="en-US">English</option>
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>温度 ({editing.temperature})</label>
            <input
              style={styles.slider}
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={editing.temperature}
              onChange={(e) => setEditing({ ...editing, temperature: parseFloat(e.target.value) })}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>最大 Token</label>
            <input
              style={styles.input}
              type="number"
              value={editing.maxTokens}
              onChange={(e) => setEditing({ ...editing, maxTokens: parseInt(e.target.value) || 2048 })}
            />
          </div>
        </div>

        {/* TTS 设置 */}
        <div style={styles.section}>
          <div style={styles.sectionTitle}>语音 (TTS)</div>

          <div style={styles.field}>
            <label style={styles.label}>TTS 提供商</label>
            <select
              style={styles.input}
              value={editing.ttsProvider}
              onChange={(e) => setEditing({ ...editing, ttsProvider: e.target.value as 'openai' | 'system' | 'edge' })}
            >
              <option value="edge">Edge TTS (免费)</option>
              <option value="system">浏览器内置</option>
              <option value="openai">OpenAI (桌面端)</option>
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>语音速度 ({editing.ttsSpeed})</label>
            <input
              style={styles.slider}
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={editing.ttsSpeed}
              onChange={(e) => setEditing({ ...editing, ttsSpeed: parseFloat(e.target.value) })}
            />
          </div>
        </div>

        {/* 操作按钮 */}
        <div style={styles.section}>
          <div style={styles.sectionTitle}>数据管理</div>

          <button style={styles.saveBtn} onClick={handleSave}>
            💾 保存设置
          </button>

          <button style={styles.dangerBtn} onClick={() => {
            if (confirm('清除所有聊天记录？')) onClearChats();
          }}>
            🗑️ 清除聊天
          </button>

          <button style={styles.dangerBtn} onClick={() => {
            if (confirm('清除所有记忆？')) onClearMemories();
          }}>
            🧠 清除记忆
          </button>

          <button style={styles.resetBtn} onClick={() => {
            if (confirm('重置所有数据？此操作不可恢复！')) onResetAll();
          }}>
            ⚠️ 重置所有
          </button>
        </div>

        <div style={styles.footer}>
          <div style={styles.footerText}>AI Girlfriend Mobile v1.0</div>
          <div style={styles.footerText}>数据存储在本地浏览器中</div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  header: {
    padding: '16px 16px 8px',
  },
  title: {
    margin: 0,
    fontSize: 22,
    fontWeight: 700,
    color: '#111111',
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    padding: '0 12px 24px',
  },
  section: {
    background: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    border: '1px solid #E5E5EA',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 600,
    color: '#8E8E93',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    display: 'block',
    fontSize: 14,
    fontWeight: 500,
    color: '#111111',
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid #E5E5EA',
    fontSize: 15,
    outline: 'none',
    boxSizing: 'border-box' as const,
    fontFamily: 'inherit',
  },
  slider: {
    width: '100%',
    accentColor: '#007AFF',
  },
  saveBtn: {
    width: '100%',
    padding: '12px',
    borderRadius: 12,
    background: '#007AFF',
    color: '#FFFFFF',
    border: 'none',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    marginBottom: 8,
  },
  dangerBtn: {
    width: '100%',
    padding: '12px',
    borderRadius: 12,
    background: '#FFF5F5',
    color: '#FF3B30',
    border: '1px solid #FFE3E3',
    fontSize: 15,
    fontWeight: 500,
    cursor: 'pointer',
    marginBottom: 8,
  },
  resetBtn: {
    width: '100%',
    padding: '12px',
    borderRadius: 12,
    background: '#FFF3E0',
    color: '#E65100',
    border: '1px solid #FFE0B2',
    fontSize: 15,
    fontWeight: 500,
    cursor: 'pointer',
  },
  footer: {
    textAlign: 'center' as const,
    padding: '20px 0',
  },
  footerText: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 2,
  },
};
