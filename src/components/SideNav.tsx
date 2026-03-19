import React, { useState } from 'react';
import type { Conversation, Persona } from '../types';

type SideNavProps = {
  conversations: Conversation[];
  activeConversationId: string;
  personas: Persona[];
  activePersonaId: string;
  onSelectConversation: (id: string) => void;
  onSelectPersona: (id: string) => void;
  onNewConversation: () => void;
  onNewPersona: () => void;
  onPinConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string) => void;
  onPinPersona: (id: string) => void;
  onDeletePersona: (id: string) => void;
  onEditPersona: (id: string) => void;
};

const ManageIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
  </svg>
);

const PinIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="2" y1="2" x2="22" y2="2"/><path d="M12 2 L4 12 L8 12 L8 22 L16 22 L16 12 L20 12 Z"/>
  </svg>
);

const UnpinIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.35">
    <line x1="2" y1="2" x2="22" y2="2"/><path d="M12 2 L4 12 L8 12 L8 22 L16 22 L16 12 L20 12 Z"/>
  </svg>
);

const TrashIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18"/><path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/><path d="M5 6l1 14a2 2 0 002 2h8a2 2 0 002-2l1-14"/><path d="M10 11v6"/><path d="M14 11v6"/>
  </svg>
);

const EditIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);

const SettingsIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 15a3 3 0 100-6 3 3 0 000 6z"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>
  </svg>
);

const PlusIcon = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5v14m-7-7h14"/>
  </svg>
);

const ChatIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
  </svg>
);

const UserIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);

const SearchIcon = (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
  </svg>
);

export function SideNav({
  conversations,
  activeConversationId,
  personas,
  activePersonaId,
  onSelectConversation,
  onSelectPersona,
  onNewConversation,
  onNewPersona,
  onPinConversation,
  onDeleteConversation,
  onRenameConversation,
  onPinPersona,
  onDeletePersona,
  onEditPersona,
}: SideNavProps) {
  const [manageConversations, setManageConversations] = useState(false);
  const [managePersonas, setManagePersonas] = useState(false);

  const iconButtonClass = (active?: boolean) => `icon-button${active ? ' active' : ''}`;

  const activePersona = personas.find((p) => p.id === activePersonaId);

  return (
    <aside className="card scroll-y" style={{ padding: 12 }}>
      <div style={{ position: 'relative', marginBottom: 14 }}>
        <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-muted)' }}>
          {SearchIcon}
        </span>
        <input className="input" placeholder="搜索" style={{ paddingLeft: 36 }} />
      </div>

      {/* 人格卡（顶部） */}
      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {UserIcon}
          人格卡
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className={iconButtonClass(managePersonas)}
            title="管理人格"
            onClick={() => setManagePersonas((prev) => !prev)}
          >
            {ManageIcon}
          </button>
          <button
            className="icon-button"
            style={{ width: 'auto', padding: '0 10px', gap: 4 }}
            onClick={onNewPersona}
          >
            {PlusIcon}
            <span style={{ fontSize: 12 }}>新建</span>
          </button>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 8, maxHeight: 180, overflowY: 'auto' }}>
        {personas.map((p) => (
          <div
            key={p.id}
            onClick={() => onSelectPersona(p.id)}
            title={p.name}
            style={{
              padding: '8px 4px',
              borderRadius: 12,
              border: p.id === activePersonaId ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              cursor: 'pointer',
              background: p.id === activePersonaId ? 'var(--color-primary-light)' : 'transparent',
              transition: 'all 120ms ease',
              position: 'relative',
            }}
          >
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: `${p.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
              {p.profile?.avatar || <div style={{ width: 10, height: 10, borderRadius: '50%', background: p.color }} />}
            </div>
            <div style={{ fontWeight: 500, fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{p.name}</div>
            {managePersonas && (
              <div style={{ position: 'absolute', top: -4, right: -4, display: 'flex', gap: 2, background: 'var(--color-panel)', borderRadius: 6, padding: 2 }}>
                <button className="icon-button" style={{ width: 18, height: 18 }} title="编辑" onClick={(e) => { e.stopPropagation(); onEditPersona(p.id); }}>{EditIcon}</button>
                <button className="icon-button" style={{ width: 18, height: 18, color: 'var(--color-error)' }} title="删除" onClick={(e) => { e.stopPropagation(); onDeletePersona(p.id); }}>{TrashIcon}</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* 当前人格的会话 */}
      <div style={{ marginTop: 16, fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {ChatIcon}
          {activePersona ? `${activePersona.name} 的会话` : '会话'}
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            className={iconButtonClass(manageConversations)}
            title="管理会话"
            onClick={() => setManageConversations((prev) => !prev)}
          >
            {ManageIcon}
          </button>
          <button
            className="icon-button"
            style={{ width: 'auto', padding: '0 10px', gap: 4 }}
            onClick={onNewConversation}
          >
            {PlusIcon}
            <span style={{ fontSize: 12 }}>新建</span>
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        {conversations.length === 0 ? (
          <div style={{ padding: 16, textAlign: 'center', color: 'var(--color-subtext)', fontSize: 13 }}>
            暂无会话，点击上方新建
          </div>
        ) : (
          conversations.map((c) => (
            <div
              key={c.id}
              style={{
                padding: 10,
                borderRadius: 12,
                border: '1px solid var(--color-border)',
                cursor: 'pointer',
                background: c.id === activeConversationId ? 'var(--color-primary-light)' : 'transparent',
                transition: 'all 120ms ease',
              }}
              onClick={() => onSelectConversation(c.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{c.title}</div>
                {manageConversations && (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      className="icon-button"
                      title={c.pinned ? '取消置顶' : '置顶'}
                      onClick={(event) => { event.stopPropagation(); onPinConversation(c.id); }}
                      style={c.pinned ? { color: 'var(--color-primary)' } : undefined}
                    >
                      {c.pinned ? PinIcon : UnpinIcon}
                    </button>
                    <button className="icon-button" title="重命名" onClick={(event) => { event.stopPropagation(); onRenameConversation(c.id); }}>{EditIcon}</button>
                    <button className="icon-button" title="删除" style={{ color: 'var(--color-error)' }} onClick={(event) => { event.stopPropagation(); onDeleteConversation(c.id); }}>{TrashIcon}</button>
                  </div>
                )}
              </div>
              <div style={{ color: 'var(--color-subtext)', fontSize: 12, marginTop: 4 }}>最近 {c.last}</div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
