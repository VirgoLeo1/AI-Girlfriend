import React from 'react';
import type { MemoryItem } from '../../types';

interface MemoryPageProps {
  memories: MemoryItem[];
  onDeleteMemory: (id: string) => void;
}

export function MemoryPage({ memories, onDeleteMemory }: MemoryPageProps) {
  const activeMemories = memories.filter((m) => !m.archived);
  const archivedMemories = memories.filter((m) => m.archived);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>🧠 记忆</h2>
        <span style={styles.subtitle}>
          {activeMemories.length} 条活跃记忆
          {archivedMemories.length > 0 && ` · ${archivedMemories.length} 条已归档`}
        </span>
      </div>

      <div style={styles.list}>
        {activeMemories.length === 0 ? (
          <div style={styles.empty}>
            <div style={styles.emptyIcon}>📝</div>
            <div style={styles.emptyText}>还没有记忆</div>
            <div style={styles.emptyHint}>聊天时会自动记录重要信息</div>
          </div>
        ) : (
          activeMemories.map((memory) => (
            <div key={memory.id} style={styles.card}>
              <div style={styles.cardHeader}>
                <div style={styles.cardTitle}>{memory.title}</div>
                <button
                  style={styles.deleteBtn}
                  onClick={() => {
                    if (confirm('删除此记忆？')) onDeleteMemory(memory.id);
                  }}
                >
                  ✕
                </button>
              </div>
              <div style={styles.cardContent}>{memory.content}</div>
              <div style={styles.cardMeta}>
                <span style={styles.emotionTag}>
                  {getEmotionEmoji(memory.emotion)} {memory.emotion}
                </span>
                <span style={styles.heatBar}>
                  <span style={{ ...styles.heatFill, width: `${memory.heat}%` }} />
                </span>
                <span style={styles.frequency}>×{memory.frequency}</span>
              </div>
              {memory.tags.length > 0 && (
                <div style={styles.tags}>
                  {memory.tags.map((tag, i) => (
                    <span key={i} style={styles.tag}>{tag}</span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}

        {archivedMemories.length > 0 && (
          <>
            <div style={styles.sectionTitle}>已归档</div>
            {archivedMemories.slice(0, 10).map((memory) => (
              <div key={memory.id} style={{ ...styles.card, opacity: 0.5 }}>
                <div style={styles.cardHeader}>
                  <div style={styles.cardTitle}>{memory.title}</div>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function getEmotionEmoji(emotion: string): string {
  const map: Record<string, string> = {
    happy: '😊', sad: '😢', angry: '😠', love: '❤️', care: '🥰',
    neutral: '😐', excited: '🎉', worried: '😟', external: '📨',
  };
  return map[emotion] || '💭';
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
    padding: '0 12px 12px',
  },
  card: {
    background: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    border: '1px solid #E5E5EA',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 600,
    color: '#111111',
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    color: '#FF3B30',
    fontSize: 14,
    cursor: 'pointer',
    padding: '2px 6px',
    borderRadius: 6,
  },
  cardContent: {
    fontSize: 14,
    color: '#3A3A3C',
    lineHeight: 1.5,
    marginBottom: 8,
  },
  cardMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  emotionTag: {
    fontSize: 12,
    color: '#8E8E93',
  },
  heatBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    background: '#E5E5EA',
    overflow: 'hidden',
  },
  heatFill: {
    display: 'block',
    height: '100%',
    borderRadius: 2,
    background: '#007AFF',
  },
  frequency: {
    fontSize: 12,
    color: '#8E8E93',
  },
  tags: {
    display: 'flex',
    gap: 6,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  tag: {
    fontSize: 11,
    color: '#007AFF',
    background: 'rgba(0, 122, 255, 0.08)',
    padding: '2px 8px',
    borderRadius: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: '#8E8E93',
    padding: '16px 0 8px',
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
