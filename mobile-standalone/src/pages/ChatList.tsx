import React, { useState, useRef, useCallback } from 'react';
import { Page, Persona } from '../types';
import TabBar from './TabBar';

interface Props {
  personas: Persona[];
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  onPin: (id: string) => void;
  onSwitchPage: (p: Page) => void;
  activePage: Page;
}

export default function ChatList({ personas, onSelect, onNewChat, onDelete, onArchive, onPin, onSwitchPage, activePage }: Props) {
  const [search, setSearch] = useState('');
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [swipedId, setSwipedId] = useState<string | null>(null);
  const touchStart = useRef<{ x: number; y: number; id: string; time: number } | null>(null);
  const longPressTimer = useRef<any>(null);

  // Filter and sort: pinned first, then by last message time
  let filtered = personas.filter(p => !p.archived);
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(p => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q));
  }
  const pinned = filtered.filter(p => p.pinned);
  const unpinned = filtered.filter(p => !p.pinned);
  const sorted = [...pinned, ...unpinned].sort((a, b) => {
    const aLast = a.messages[a.messages.length - 1]?.time || '';
    const bLast = b.messages[b.messages.length - 1]?.time || '';
    return bLast.localeCompare(aLast);
  });

  // Touch handlers for swipe and long press
  const handleTouchStart = useCallback((e: React.TouchEvent, id: string) => {
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY, id, time: Date.now() };
    longPressTimer.current = setTimeout(() => {
      setContextMenu({ id, x: touch.clientX, y: touch.clientY });
      touchStart.current = null;
    }, 600);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const touch = e.touches[0];
    const dx = touchStart.current.x - touch.clientX;
    const dy = Math.abs(touchStart.current.y - touch.clientY);
    if (dx > 10 || dy > 10) {
      clearTimeout(longPressTimer.current);
    }
    if (dx > 60 && dy < 30) {
      setSwipedId(touchStart.current.id);
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    clearTimeout(longPressTimer.current);
    touchStart.current = null;
  }, []);

  const handleDelete = (id: string) => {
    if (confirm('确定删除这个会话吗？')) {
      onDelete(id);
    }
    setSwipedId(null);
    setContextMenu(null);
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div style={s.headerTop}>
          <h1 style={s.title}>💬 消息</h1>
          <div style={s.newBtn} onClick={onNewChat}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#007AFF" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
          </div>
        </div>
        <input
          style={s.search}
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 搜索会话..."
        />
      </div>
      <div style={s.list} onClick={() => { setContextMenu(null); setSwipedId(null); }}>
        {sorted.length === 0 && (
          <div style={s.empty}>暂无会话</div>
        )}
        {sorted.map(p => {
          const last = p.messages[p.messages.length - 1];
          return (
            <div key={p.id} style={s.itemWrapper}>
              <div
                style={{
                  ...s.item,
                  ...(swipedId === p.id ? { transform: 'translateX(-80px)' } : {}),
                  transition: 'transform 0.2s',
                }}
                onTouchStart={e => handleTouchStart(e, p.id)}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onClick={() => { setSwipedId(null); onSelect(p.id); }}
              >
                {p.pinned && <div style={s.pinBadge}>📌</div>}
                <div style={{ ...s.avatar, background: p.color }}>{p.emoji}</div>
                <div style={s.info}>
                  <div style={s.nameRow}>
                    <span style={s.name}>{p.name}</span>
                    <span style={s.time}>{last?.time || ''}</span>
                  </div>
                  <div style={s.preview}>{last?.content || '开始聊天吧'}</div>
                </div>
              </div>
              {/* Swipe actions */}
              <div style={s.swipeActions}>
                <div style={s.archiveBtn} onClick={() => { onArchive(p.id); setSwipedId(null); }}>
                  <span>归档</span>
                </div>
                <div style={s.deleteSwipeBtn} onClick={() => handleDelete(p.id)}>
                  <span>删除</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Context menu */}
      {contextMenu && (
        <div style={s.contextOverlay} onClick={() => setContextMenu(null)}>
          <div style={{
            ...s.contextMenu,
            top: Math.min(contextMenu.y, window.innerHeight - 200),
            left: Math.min(contextMenu.x, window.innerWidth - 180),
          }} onClick={e => e.stopPropagation()}>
            <div style={s.contextItem} onClick={() => { onPin(contextMenu.id); setContextMenu(null); }}>
              📌 {personas.find(p => p.id === contextMenu.id)?.pinned ? '取消置顶' : '置顶'}
            </div>
            <div style={s.contextItem} onClick={() => { onArchive(contextMenu.id); setContextMenu(null); }}>
              📦 归档
            </div>
            <div style={{ ...s.contextItem, color: '#FF3B30' }} onClick={() => handleDelete(contextMenu.id)}>
              🗑️ 删除
            </div>
          </div>
        </div>
      )}

      <TabBar page={activePage} onSwitch={onSwitchPage} />
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  header: { padding: 'calc(16px + var(--safe-top)) 20px 12px', background: '#F5F5F5' },
  headerTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: 700, color: '#111' },
  newBtn: { width: 36, height: 36, borderRadius: '50%', background: '#E8F0FE', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  search: { width: '100%', background: '#fff', border: '1px solid #E5E5EA', borderRadius: 12, padding: '10px 14px', color: '#111', fontSize: 14, outline: 'none', marginTop: 12, boxSizing: 'border-box' as const },
  list: { flex: 1, overflowY: 'auto' as const },
  empty: { textAlign: 'center' as const, padding: 40, color: '#6E6E73', fontSize: 15 },
  itemWrapper: { position: 'relative' as const, overflow: 'hidden' },
  item: {
    display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', cursor: 'pointer',
    borderBottom: '0.5px solid #E5E5EA', background: '#fff', position: 'relative' as const, zIndex: 2,
  },
  pinBadge: { position: 'absolute' as const, top: 4, right: 16, fontSize: 10 },
  avatar: { width: 48, height: 48, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0, color: '#fff' },
  info: { flex: 1, minWidth: 0 },
  nameRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: 600, color: '#111' },
  time: { fontSize: 11, color: '#6E6E73' },
  preview: { fontSize: 13, color: '#6E6E73', marginTop: 2, whiteSpace: 'nowrap' as const, overflow: 'hidden', textOverflow: 'ellipsis' },
  swipeActions: {
    position: 'absolute' as const, right: 0, top: 0, bottom: 0, display: 'flex', zIndex: 1,
  },
  archiveBtn: { width: 40, background: '#FF9500', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, cursor: 'pointer' },
  deleteSwipeBtn: { width: 40, background: '#FF3B30', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, cursor: 'pointer' },
  contextOverlay: { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, zIndex: 50 },
  contextMenu: {
    position: 'fixed' as const, background: '#fff', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
    minWidth: 160, overflow: 'hidden', zIndex: 51,
  },
  contextItem: { padding: '12px 16px', fontSize: 15, cursor: 'pointer', borderBottom: '0.5px solid #E5E5EA', color: '#111' },
};
