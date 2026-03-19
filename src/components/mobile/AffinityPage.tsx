import React from 'react';
import type { Persona } from '../../types';
import { getCurrentExp, getCurrentLevel, getNextLevel, getProgress } from '../../affinity';

interface AffinityPageProps {
  personas: Persona[];
  activePersonaId: string;
  onSelectPersona: (id: string) => void;
  onEditPersona: (id: string) => void;
}

export function AffinityPage({
  personas,
  activePersonaId,
  onSelectPersona,
  onEditPersona,
}: AffinityPageProps) {
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>❤️ 关系</h2>
        <span style={styles.subtitle}>你的人格卡</span>
      </div>

      <div style={styles.list}>
        {personas.map((persona) => {
          const isActive = persona.id === activePersonaId;
          const exp = getCurrentExp(persona.id);
          const level = getCurrentLevel(persona.id);
          const next = getNextLevel(persona.id);
          const progress = getProgress(persona.id) * 100;

          return (
            <div
              key={persona.id}
              style={{
                ...styles.card,
                ...(isActive ? styles.cardActive : {}),
              }}
              onClick={() => onSelectPersona(persona.id)}
            >
              <div style={styles.cardTop}>
                <div
                  style={{
                    ...styles.avatar,
                    background: persona.color || '#007AFF',
                  }}
                >
                  {persona.name.charAt(0)}
                </div>
                <div style={styles.cardInfo}>
                  <div style={styles.cardName}>
                    {persona.name}
                    {persona.pinned && <span style={styles.pinBadge}>📌</span>}
                    {isActive && <span style={styles.activeBadge}>当前</span>}
                  </div>
                  <div style={styles.cardMood}>{persona.mood}</div>
                </div>
                <button
                  style={styles.editBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditPersona(persona.id);
                  }}
                >
                  ✏️
                </button>
              </div>

              <div style={styles.cardSummary}>
                {persona.profile.summary}
              </div>

              <div style={styles.levelRow}>
                <span style={styles.levelLabel}>
                  {level.emoji} {level.label}
                </span>
                <span style={styles.expText}>
                  {exp} EXP{next ? ` → ${next.emoji} ${next.label}` : ' (满级)'}
                </span>
              </div>
              <div style={styles.progressBar}>
                <div style={{ ...styles.progressFill, width: `${progress}%` }} />
              </div>

              {persona.profile.traits && (
                <div style={styles.traits}>
                  {persona.profile.traits.split(/[,，、]/).map((t, i) => (
                    <span key={i} style={styles.trait}>{t.trim()}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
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
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    border: '1px solid #E5E5EA',
    cursor: 'pointer',
    transition: 'border-color 0.15s',
  },
  cardActive: {
    borderColor: '#007AFF',
    boxShadow: '0 0 0 1px #007AFF',
  },
  cardTop: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 700,
    marginRight: 12,
    flexShrink: 0,
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontSize: 17,
    fontWeight: 600,
    color: '#111111',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  pinBadge: {
    fontSize: 12,
  },
  activeBadge: {
    fontSize: 11,
    color: '#007AFF',
    background: 'rgba(0, 122, 255, 0.1)',
    padding: '1px 6px',
    borderRadius: 8,
  },
  cardMood: {
    fontSize: 13,
    color: '#8E8E93',
    marginTop: 2,
  },
  editBtn: {
    background: 'none',
    border: 'none',
    fontSize: 18,
    cursor: 'pointer',
    padding: '4px 8px',
  },
  cardSummary: {
    fontSize: 14,
    color: '#3A3A3C',
    lineHeight: 1.5,
    marginBottom: 10,
  },
  levelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  levelLabel: {
    fontSize: 13,
    fontWeight: 600,
    color: '#007AFF',
  },
  expText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    background: '#E5E5EA',
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    background: 'linear-gradient(90deg, #007AFF, #5856D6)',
    transition: 'width 0.3s',
  },
  traits: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
  },
  trait: {
    fontSize: 12,
    color: '#007AFF',
    background: 'rgba(0, 122, 255, 0.08)',
    padding: '3px 10px',
    borderRadius: 12,
  },
};
