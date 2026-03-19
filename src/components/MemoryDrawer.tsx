import React, { useMemo, useState } from 'react';
import type { MemoryItem } from '../types';
import { getHeatLevel } from '../memoryClient';

type MemoryDrawerProps = {
  suggestions: string[];
  onUseSuggestion: (text: string) => void;
  loading?: boolean;
  memories?: MemoryItem[];
  onDeleteMemory?: (id: string) => void;
};

const SparklesIcon = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
    <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2zm0 4.8L10.8 12 12 15.2 13.2 12 12 6.8z"/>
  </svg>
);

const LoadingIcon = (
  <svg viewBox="0 0 24 24" width="14" height="14" className="spinner">
    <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="31.4 31.4" strokeLinecap="round"/>
  </svg>
);

export function MemoryDrawer({ suggestions, onUseSuggestion, loading, memories = [], onDeleteMemory }: MemoryDrawerProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'suggestions' | 'memories'>('suggestions');
  const list = useMemo(() => suggestions, [suggestions]);
  const filtered = useMemo(() => {
    if (!query.trim()) return list;
    return list.filter((item) => item.toLowerCase().includes(query.toLowerCase()));
  }, [list, query]);

  // 按热度排序的记忆
  const sortedMemories = useMemo(() => {
    return [...memories].sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0));
  }, [memories]);

  const MemoryIcon = (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
    </svg>
  );

  return (
    <aside className="card drawer scroll-y">
      {/* Tab 切换 */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
        <button
          className={`button-ghost ${tab === 'suggestions' ? 'icon-button active' : ''}`}
          style={{ flex: 1, padding: '6px 10px', fontSize: 13, justifyContent: 'center' }}
          onClick={() => setTab('suggestions')}
        >
          {SparklesIcon} 推荐
        </button>
        <button
          className={`button-ghost ${tab === 'memories' ? 'icon-button active' : ''}`}
          style={{ flex: 1, padding: '6px 10px', fontSize: 13, justifyContent: 'center' }}
          onClick={() => setTab('memories')}
        >
          {MemoryIcon} 记忆 ({memories.length})
        </button>
      </div>

      {tab === 'suggestions' ? (
        <>
          <input
            className="input"
            placeholder="筛选推荐内容"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {loading && filtered.length === 0 && (
            <div style={{ color: 'var(--color-subtext)', fontSize: 13, padding: '8px 0' }}>
              正在生成推荐...
            </div>
          )}
          {!loading && filtered.length === 0 && (
            <div style={{ color: 'var(--color-subtext)', fontSize: 13, padding: '8px 0' }}>
              发送消息后生成推荐
            </div>
          )}
          {filtered.map((text) => (
            <button
              key={text}
              className="button-ghost suggestion-button"
              onClick={() => onUseSuggestion(text)}
            >
              {text}
            </button>
          ))}
        </>
      ) : (
        <>
          {sortedMemories.length === 0 && (
            <div style={{ color: 'var(--color-subtext)', fontSize: 13, padding: '8px 0' }}>
              暂无记忆。对话中提到个人信息会自动记录。
            </div>
          )}
          {sortedMemories.map((m) => {
            const level = getHeatLevel(m.heat ?? 0);
            return (
              <div
                key={m.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--color-border)',
                  marginBottom: 6,
                  background: 'var(--color-panel-solid)',
                  opacity: (m.archived) ? 0.5 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 13, flex: 1 }}>
                    {m.archived && <span style={{ color: 'var(--color-subtext)', fontSize: 10, marginRight: 4 }}>[归档]</span>}
                    {m.title}
                  </div>
                  {onDeleteMemory && (
                    <button
                      className="icon-button"
                      title="删除"
                      style={{ width: 20, height: 20, border: 'none', flexShrink: 0, marginLeft: 6 }}
                      onClick={() => onDeleteMemory(m.id)}
                    >
                      <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 7h16M9 7V4h6v3m-7 4v6m4-6v6m4-6v6M6 7l1 12h10l1-12"/>
                      </svg>
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10, color: 'var(--color-subtext)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: level.color, display: 'inline-block' }} />
                    {level.label} {Math.round(m.heat)}°
                  </span>
                  <span>{m.emotion || ''}{(m.emotionIntensity ?? 0) > 60 ? ` 💥${m.emotionIntensity}` : ''}</span>
                </div>
                <div style={{ display: 'flex', gap: 4, marginTop: 3, fontSize: 10, color: 'var(--color-subtext)' }}>
                  <span>⭐{m.importance ?? 0}</span>
                  <span>🔄×{m.frequency ?? 0}</span>
                  {(m.tags ?? []).length > 0 && (m.tags ?? []).slice(0, 2).map(t => (
                    <span key={t} style={{ background: 'var(--color-border)', borderRadius: 3, padding: '0 4px' }}>{t}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}
    </aside>
  );
}
