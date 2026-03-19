import React from 'react';
import { MessageList } from './MessageList';
import { Composer } from './Composer';
import { getCurrentLevel, getNextLevel, getProgress } from '../affinity';
import type { Message } from '../types';

type ReplyPreview = {
  id: string;
  text: string;
  speaker: 'user' | 'ai';
  ts: string;
} | null;

type ChatPaneProps = {
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onRetryMessage: (id: string) => void;
  onDeleteMessage: (id: string) => void;
  onSpeakMessage: (id: string) => void;
  onCopyMessage: (id: string) => void;
  onQuoteMessage: (id: string) => void;
  messages: Message[];
  background: string;
  onVoiceInput: () => void;
  listening: boolean;
  voiceSupported: boolean;
  emotion: string;
  onEmotionChange: (value: string) => void;
  onStickerSend?: (stickerId: string) => void;
  onAddSticker?: (imageUrl: string) => void;
  onImageUpload?: (image: File) => void;
  userStickers?: Array<{ id: string; imageUrl: string; aiTag: string }>;
  onAddUserSticker?: (imageUrl: string) => void;
  showSettings?: boolean;
  showPersonaModal?: boolean;
  language?: string;
  personaName?: string;
  personaId?: string;
  modelName?: string;
  affinityExp: number;
  replyToId?: string | null;
  onClearReply?: () => void;
  replyPreview?: ReplyPreview;
  onScrollToMessage?: (id: string) => void;
  allMessages: Message[];
};

export function ChatPane({
  draft,
  onDraftChange,
  onSend,
  onRetryMessage,
  onDeleteMessage,
  onSpeakMessage,
  onCopyMessage,
  onQuoteMessage,
  messages,
  background,
  onVoiceInput,
  listening,
  voiceSupported,
  emotion,
  onEmotionChange,
  onStickerSend,
  onAddSticker,
  onImageUpload,
  userStickers = [],
  onAddUserSticker,
  showSettings = false,
  showPersonaModal = false,
  language = 'zh-CN',
  personaName = 'Luna',
  personaId = '',
  modelName = '',
  affinityExp,
  replyToId,
  onClearReply,
  replyPreview,
  onScrollToMessage,
  allMessages,
}: ChatPaneProps) {
  const level = getCurrentLevel(personaId);
  const nextLevel = getNextLevel(personaId);
  const progress = getProgress(personaId);

  return (
    <section
      className="card chat-pane"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* 聊天区域标题栏 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 16px',
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--color-panel)',
        fontSize: 13,
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{personaName}</span>
          <span style={{ color: 'var(--color-subtext)', fontSize: 11 }}>·</span>
          <span style={{ color: 'var(--color-subtext)', fontSize: 11, fontFamily: 'monospace' }}>{modelName}</span>
        </div>
        {/* 关系进度 */}
        <div
          title={`${level.label} ${Math.round(affinityExp)}exp${nextLevel ? ` → ${nextLevel.label} (${nextLevel.minExp}exp)` : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 10px',
            borderRadius: 12,
            background: `${level.color}12`,
            border: `1px solid ${level.color}30`,
            cursor: 'default',
            userSelect: 'none',
          }}
        >
          <span style={{ fontSize: 13 }}>{level.emoji}</span>
          <span style={{ fontSize: 10, fontWeight: 600, color: level.color }}>{level.label}</span>
          <div style={{
            width: 36,
            height: 3,
            borderRadius: 2,
            background: 'var(--color-border)',
            overflow: 'hidden',
          }}>
            <div style={{
              width: `${progress * 100}%`,
              height: '100%',
              background: level.color,
              borderRadius: 2,
              transition: 'width 0.5s ease',
            }} />
          </div>
        </div>
      </div>
      <div className="message-scroll">
        <MessageList
          messages={messages}
          onRetry={onRetryMessage}
          onDelete={onDeleteMessage}
          onSpeak={onSpeakMessage}
          onCopy={onCopyMessage}
          onQuote={onQuoteMessage}
          onAddSticker={onAddSticker}
          onScrollToMessage={onScrollToMessage}
          allMessages={allMessages}
        />
      </div>

      {/* 引用预览 */}
      {replyPreview && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 12px',
          margin: '0 16px',
          background: 'var(--color-primary-light)',
          borderLeft: '3px solid var(--color-primary)',
          borderRadius: '4px 4px 0 0',
          fontSize: 12,
        }}>
          <span style={{ color: 'var(--color-primary)', fontWeight: 600, flexShrink: 0 }}>
            引用 {replyPreview.speaker === 'user' ? '你' : personaName}
          </span>
          <span style={{ color: 'var(--color-subtext)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {replyPreview.text.length > 60 ? replyPreview.text.slice(0, 60) + '...' : replyPreview.text}
          </span>
          <button
            onClick={onClearReply}
            style={{ background: 'none', border: 'none', color: 'var(--color-subtext)', cursor: 'pointer', padding: '2px 4px', fontSize: 14 }}
          >
            ×
          </button>
        </div>
      )}

      <Composer
        value={draft}
        onChange={onDraftChange}
        onSend={onSend}
        onVoiceInput={onVoiceInput}
        listening={listening}
        voiceSupported={voiceSupported}
        emotion={emotion}
        onEmotionChange={onEmotionChange}
        onStickerSend={onStickerSend}
        onImageUpload={onImageUpload}
        userStickers={userStickers}
        onAddUserSticker={onAddUserSticker}
        showSettings={showSettings}
        showPersonaModal={showPersonaModal}
        language={language}
      />
    </section>
  );
}
