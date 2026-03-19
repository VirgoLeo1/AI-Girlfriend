import React from 'react';
import type { Conversation } from '../../types';

interface ChatListProps {
  conversations: Conversation[];
  activeConversationId: string;
  activePersonaName: string;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
}

export function ChatList({
  conversations,
  activeConversationId,
  activePersonaName,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
}: ChatListProps) {
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>💬 消息</h2>
        <span style={styles.subtitle}>{activePersonaName} 的对话</span>
      </div>

      <div style={styles.list}>
        {conversations.length === 0 ? (
          <div style={styles.empty}>
            <div style={styles.emptyIcon}>💭</div>
            <div style={styles.emptyText}>还没有对话</div>
            <div style={styles.emptyHint}>点击下方按钮开始新对话</div>
          </div>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              style={{
                ...styles.item,
                ...(conv.id === activeConversationId ? styles.itemActive : {}),
              }}
              onClick={() => onSelectConversation(conv.id)}
            >
              <div style={styles.itemAvatar}>
                {conv.pinned ? '📌' : '💬'}
              </div>
              <div style={styles.itemContent}>
                <div style={styles.itemTitle}>{conv.title}</div>
                <div style={styles.itemLast}>{conv.last}</div>
              </div>
              <button
                style={styles.deleteBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('删除此对话？')) onDeleteConversation(conv.id);
                }}
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>

      <button style={styles.newBtn} onClick={onNewConversation}>
        + 新对话
      </button>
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
  subtitle: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    padding: '0 12px',
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px',
    borderRadius: 12,
    cursor: 'pointer',
    marginBottom: 4,
    transition: 'background 0.15s',
  },
  itemActive: {
    background: 'rgba(0, 122, 255, 0.08)',
  },
  itemAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    background: '#F5F5F5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 18,
    marginRight: 12,
    flexShrink: 0,
  },
  itemContent: {
    flex: 1,
    minWidth: 0,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: 600,
    color: '#111111',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  itemLast: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: '#FF3B30',
    fontSize: 16,
    cursor: 'pointer',
    padding: '4px 8px',
    borderRadius: 8,
    opacity: 0.6,
  },
  newBtn: {
    margin: '12px 16px 16px',
    padding: '12px',
    borderRadius: 12,
    background: '#007AFF',
    color: '#FFFFFF',
    border: 'none',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: 600,
    color: '#111111',
    marginBottom: 4,
  },
  emptyHint: {
    fontSize: 14,
    color: '#8E8E93',
  },
};
