import React, { useState, useCallback, useRef } from 'react';
import { Page, Memory, Persona } from '../types';
import TabBar from './TabBar';

interface Props {
  memories: Memory[];
  personas: Persona[];
  activePersonaId: string;
  onSelectPersona: (id: string) => void;
  onAdd: (text: string, tags: string[]) => void;
  onDelete: (id: string) => void;
  onSwitchPage: (p: Page) => void;
  activePage: Page;
}

export default function MemoryPage({ memories, personas, activePersonaId, onSelectPersona, onAdd, onDelete, onSwitchPage, activePage }: Props) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'score' | 'time'>('score');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [addText, setAddText] = useState('');
  const [addTags, setAddTags] = useState('');
  const [swipedId, setSwipedId] = useState<string | null>(null);
  const touchStart = useRef<{ x: number; y: number; id: string } | null>(null);

  // Filter by persona, then by search
  let filtered = memories.filter(m => m.personaId === activePersonaId);
  if (search) {
    const q = search.toLowerCase();
    filtered = memories.filter(m =>
      m.text.toLowerCase().includes(q) || m.tags.some(t => t.toLowerCase().includes(q))
    );
  }
  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'score') return b.score - a.score;
    return b.createdAt - a.createdAt;
  });

  const formatTime = (ts: number) => {
    const diff = Date.now() - ts;
    const days = Math.floor(diff / 86400000);
    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天前`;
    if (days < 30) return `${Math.floor(days / 7)}周前`;
    return `${Math.floor(days / 30)}月前`;
  };

  const handleAdd = () => {
    const text = addText.trim();
    if (!text) return;
    const tags = addTags.split(/[,，、\s]+/).filter(Boolean);
    onAdd(text, tags);
    setAddText('');
    setAddTags('');
    setShowAdd(false);
  };

  // Swipe for delete
  const handleTouchStart = useCallback((e: React.TouchEvent, id: string) => {
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY, id };
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const touch = e.touches[0];
    const dx = touchStart.current.x - touch.clientX;
    const dy = Math.abs(touchStart.current.y - touch.clientY);
    if (dx > 60 && dy < 30) {
      setSwipedId(touchStart.current.id);
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    touchStart.current = null;
  }, []);

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div style={s.headerTop}>
          <h1 style={s.title}>🧠 记忆</h1>
          <div style={s.headerActions}>
            <div style={s.sortBtn} onClick={() => setSortBy(sortBy === 'score' ? 'time' : 'score')}>
              {sortBy === 'score' ? '🔥热度' : '🕐时间'}
            </div>
            <div style={s.addBtn} onClick={() => setShowAdd(true)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#007AFF" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
            </div>
          </div>
        </div>
        {/* Persona selector */}
        <div style={s.personaList}>
          {personas.map(p => (
            <div
              key={p.id}
              style={{ ...s.personaChip, ...(activePersonaId === p.id ? s.personaChipActive : {}) }}
              onClick={() => onSelectPersona(p.id)}
            >
              <span>{p.emoji}</span>
              <span>{p.name}</span>
            </div>
          ))}
        </div>
        <input
          style={s.search}
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 搜索记忆..."
        />
      </div>
      <div style={s.list} onClick={() => setSwipedId(null)}>
        {sorted.length === 0 && (
          <div style={s.empty}>
            <div style={s.emptyIcon}>🧠</div>
            <div style={s.emptyText}>还没有记忆</div>
            <div style={s.emptyHint}>和 AI 聊天时，她会自动记住重要的事情</div>
          </div>
        )}
        {sorted.map(m => (
          <div key={m.id} style={s.itemWrapper}>
            <div
              style={{
                ...s.item,
                ...(swipedId === m.id ? { transform: 'translateX(-60px)' } : {}),
                transition: 'transform 0.2s',
              }}
              onTouchStart={e => handleTouchStart(e, m.id)}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onClick={() => setExpandedId(expandedId === m.id ? null : m.id)}
            >
              <div style={s.text}>{m.text}</div>
              <div style={s.tags}>
                {m.tags.map(t => <span key={t} style={s.tag}>{t}</span>)}
              </div>
              <div style={s.meta}>
                <span style={s.score}>🔥 {m.score}</span>
                <span style={s.time}>{formatTime(m.createdAt)}</span>
              </div>
              {/* Expanded details */}
              {expandedId === m.id && (
                <div style={s.details}>
                  <div style={s.detailRow}><span style={s.detailLabel}>热度</span><span>{m.score}/100</span></div>
                  <div style={s.detailRow}><span style={s.detailLabel}>时间</span><span>{new Date(m.createdAt).toLocaleDateString()}</span></div>
                  <div style={s.detailRow}><span style={s.detailLabel}>来源</span><span>对话记忆</span></div>
                </div>
              )}
            </div>
            {/* Swipe delete */}
            {swipedId === m.id && (
              <div style={s.swipeDelete} onClick={() => { onDelete(m.id); setSwipedId(null); }}>
                删除
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add memory modal */}
      {showAdd && (
        <div style={s.overlay} onClick={() => setShowAdd(false)}>
          <div style={s.addModal} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <div style={s.cancelBtn} onClick={() => setShowAdd(false)}>取消</div>
              <div style={s.modalTitle}>添加记忆</div>
              <div style={s.saveBtn} onClick={handleAdd}>保存</div>
            </div>
            <div style={s.modalBody}>
              <div style={s.fieldLabel}>内容</div>
              <textarea style={s.textarea} value={addText} onChange={e => setAddText(e.target.value)} placeholder="输入记忆内容..." rows={4} />
              <div style={s.fieldLabel}>标签（用逗号分隔）</div>
              <input style={s.modalInput} value={addTags} onChange={e => setAddTags(e.target.value)} placeholder="如：偏好,工作,重要" />
            </div>
          </div>
        </div>
      )}

      <TabBar page={activePage} onSwitch={onSwitchPage} />
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff' },
  header: { padding: 'calc(16px + var(--safe-top)) 20px 12px', background: '#F5F5F5' },
  headerTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: 700, color: '#111' },
  headerActions: { display: 'flex', gap: 10, alignItems: 'center' },
  personaList: { display: 'flex', gap: 8, marginTop: 12, overflowX: 'auto' as const, paddingBottom: 4 },
  personaChip: { display: 'flex', alignItems: 'center', gap: 4, padding: '6px 12px', borderRadius: 16, background: '#F0F0F0', fontSize: 13, color: '#666', cursor: 'pointer', whiteSpace: 'nowrap' as const, flexShrink: 0 },
  personaChipActive: { background: '#007AFF', color: '#fff' },
  sortBtn: { fontSize: 13, color: '#007AFF', cursor: 'pointer', padding: '4px 10px', background: '#E8F0FE', borderRadius: 12 },
  addBtn: { width: 36, height: 36, borderRadius: '50%', background: '#E8F0FE', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  search: { width: '100%', background: '#fff', border: '1px solid #E5E5EA', borderRadius: 12, padding: '10px 14px', color: '#111', fontSize: 14, outline: 'none', marginTop: 12, boxSizing: 'border-box' as const },
  list: { flex: 1, overflowY: 'auto' as const, padding: '0 20px' },
  empty: { textAlign: 'center' as const, padding: '60px 20px', color: '#6E6E73' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 17, fontWeight: 600, color: '#111', marginBottom: 8 },
  emptyHint: { fontSize: 14, color: '#6E6E73' },
  itemWrapper: { position: 'relative' as const, overflow: 'hidden' },
  item: { padding: '14px 0', borderBottom: '0.5px solid #E5E5EA', cursor: 'pointer', position: 'relative' as const, zIndex: 2, background: '#fff' },
  text: { fontSize: 14, lineHeight: 1.4, color: '#111' },
  tags: { display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' as const },
  tag: { fontSize: 11, background: 'rgba(0,122,255,0.12)', color: '#007AFF', padding: '2px 8px', borderRadius: 10 },
  meta: { display: 'flex', justifyContent: 'space-between', marginTop: 6 },
  score: { fontSize: 12, color: '#FF9500' },
  time: { fontSize: 11, color: '#6E6E73' },
  details: { marginTop: 10, padding: '10px 12px', background: '#F5F5F5', borderRadius: 10 },
  detailRow: { display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#111', padding: '3px 0' },
  detailLabel: { color: '#6E6E73' },
  swipeDelete: {
    position: 'absolute' as const, right: 0, top: 0, bottom: 0, width: 60, background: '#FF3B30',
    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 13, cursor: 'pointer', zIndex: 1,
  },
  overlay: { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 },
  addModal: { background: '#fff', borderRadius: 20, width: '100%', maxWidth: 400, overflow: 'hidden' },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '0.5px solid #E5E5EA' },
  cancelBtn: { fontSize: 15, color: '#6E6E73', cursor: 'pointer' },
  modalTitle: { fontSize: 17, fontWeight: 600, color: '#111' },
  saveBtn: { fontSize: 15, color: '#007AFF', fontWeight: 600, cursor: 'pointer' },
  modalBody: { padding: 16 },
  fieldLabel: { fontSize: 13, color: '#6E6E73', marginBottom: 8, fontWeight: 500, marginTop: 12 },
  textarea: { width: '100%', padding: '10px 14px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 14, color: '#111', outline: 'none', resize: 'vertical' as const, boxSizing: 'border-box' as const, lineHeight: 1.5 },
  modalInput: { width: '100%', padding: '10px 14px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 14, color: '#111', outline: 'none', boxSizing: 'border-box' as const },
};
