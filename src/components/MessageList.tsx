import React, { useRef, useEffect } from 'react';
import type { Message } from '../types';
import { getSticker } from '../stickers';

type MessageListProps = {
  messages: Message[];
  onRetry: (id: string) => void;
  onDelete: (id: string) => void;
  onSpeak: (id: string) => void;
  onCopy: (id: string) => void;
  onQuote: (id: string) => void;
  onAddSticker?: (imageUrl: string) => void;  // 从图片添加表情包
  allMessages: Message[];
  onScrollToMessage?: (id: string) => void;
};

/** 解析 markdown 图片并渲染，支持悬停添加表情 */
function ImageMessageContent({ text, onAddSticker }: { text: string; onAddSticker?: (url: string) => void }) {
  // 按 ![...](...) 分割文本
  const parts = React.useMemo(() => {
    const regex = /!\[([^\]]*)\]\(([^)]+)\)/g;
    const result: Array<{ type: 'text' | 'image'; content: string; alt?: string; src?: string }> = [];
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        result.push({ type: 'text', content: text.slice(lastIndex, match.index) });
      }
      result.push({ type: 'image', content: match[0], alt: match[1], src: match[2] });
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
      result.push({ type: 'text', content: text.slice(lastIndex) });
    }
    return result;
  }, [text]);

  if (parts.length === 0 || (parts.length === 1 && parts[0].type === 'text')) {
    return <>{text}</>;
  }

  return (
    <>
      {parts.map((part, i) => {
        if (part.type === 'text') {
          return <span key={i}>{part.content}</span>;
        }
        return (
          <ImageWithOverlay key={i} src={part.src!} alt={part.alt || 'image'} onAddSticker={onAddSticker} />
        );
      })}
    </>
  );
}

/** 带悬停添加表情按钮的图片 */
function ImageWithOverlay({ src, alt, onAddSticker }: { src: string; alt: string; onAddSticker?: (url: string) => void }) {
  const [hovered, setHovered] = React.useState(false);
  return (
    <span
      style={{ position: 'relative', display: 'inline-block', margin: '4px 0' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <img
        src={src}
        alt={alt}
        style={{
          maxWidth: 200,
          maxHeight: 200,
          borderRadius: 8,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          display: 'block',
        }}
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
      {hovered && onAddSticker && (
        <button
          onClick={() => onAddSticker(src)}
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            background: 'rgba(0,0,0,0.7)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            padding: '4px 10px',
            fontSize: 12,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            lineHeight: 1,
          }}
        >
          + 添加表情
        </button>
      )}
    </span>
  );
}

export function MessageList({ messages, onRetry, onDelete, onSpeak, onCopy, onQuote, onAddSticker, allMessages, onScrollToMessage }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const messageRefs = React.useRef<Record<string, HTMLDivElement>>({});

  const scrollToMessage = (id: string) => {
    const el = messageRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.outline = '2px solid var(--color-primary)';
      setTimeout(() => { el.style.outline = ''; }, 1500);
    }
  };

  useEffect(() => {
    if (onScrollToMessage) {
      // Register the scroll function globally
      (window as any).__scrollToMessage = scrollToMessage;
    }
  }, [onScrollToMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <div style={{ padding: 24, color: 'var(--color-subtext)' }}>
        还没有消息，开始聊天吧。
      </div>
    );
  }

  const RetryIcon = (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        d="M4 4v5h5M20 20v-5h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20.49 9A9 9 0 005.64 5.64L4 7m16 10l-1.64 1.36A9 9 0 014.51 15"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const TrashIcon = (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        d="M4 7h16M9 7V4h6v3m-7 4v6m4-6v6m4-6v6M6 7l1 12h10l1-12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const SpeakIcon = (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        d="M4 10v4h4l5 4V6L8 10H4zm12-2a6 6 0 010 8m2-10a9 9 0 010 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const CopyIcon = (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-2M16 4h2a2 2 0 012 2v10a2 2 0 01-2 2H10a2 2 0 01-2-2V8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const QuoteIcon = (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        d="M4 7h6v6H6l-2 4M14 7h6v6h-4l-2 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {messages.map((m) => (
        <div key={m.id} ref={(el) => { if (el) messageRefs.current[m.id] = el; }} className="message-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: m.speaker === 'user' ? 'flex-end' : 'flex-start' }}>
          <div className={`message-bubble ${m.speaker === 'user' ? 'message-user' : 'message-ai'}`}>
            <div style={{ marginBottom: 6, color: 'var(--color-subtext)', fontSize: 12 }}>{m.ts} · {m.emotion ?? 'record'}</div>
            {m.replyTo && (() => {
              const replyMsg = allMessages.find((am) => am.id === m.replyTo);
              if (!replyMsg) return null;
              return (
                <div
                  onClick={() => onScrollToMessage?.(replyMsg.id)}
                  style={{
                    marginBottom: 6,
                    padding: '4px 8px',
                    borderLeft: '3px solid var(--color-primary)',
                    background: 'var(--color-primary-light)',
                    borderRadius: '0 4px 4px 0',
                    fontSize: 11,
                    cursor: 'pointer',
                    opacity: 0.8,
                  }}
                >
                  <span style={{ color: 'var(--color-primary)', fontWeight: 600, marginRight: 4 }}>
                    {replyMsg.speaker === 'user' ? '你' : 'AI'}
                  </span>
                  <span style={{ color: 'var(--color-subtext)' }}>
                    {replyMsg.text.length > 60 ? replyMsg.text.slice(0, 60) + '...' : replyMsg.text}
                  </span>
                </div>
              );
            })()}
            <div style={{ lineHeight: 1.6, minHeight: (m.sticker || m.gifUrl) && !m.text ? 60 : undefined }}>
              {m.text ? <ImageMessageContent text={m.text} onAddSticker={onAddSticker} /> : ''}
              {/* GIF 表情包 */}
              {m.gifUrl && (
                <span style={{ display: 'inline-block', marginLeft: 8, verticalAlign: 'middle' }}>
                  <img
                    src={m.gifUrl}
                    alt="GIF"
                    style={{
                      maxWidth: 150,
                      maxHeight: 150,
                      borderRadius: 8,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </span>
              )}
              {/* emoji 表情包 */}
              {m.sticker && (() => {
                const sticker = getSticker(m.sticker);
                if (!sticker) return null;
                // 图片表情包
                if (sticker.img) {
                  return (
                    <span title={sticker.label} style={{ display: 'inline-block', marginLeft: 8, verticalAlign: 'middle' }}>
                      <img
                        src={sticker.img}
                        alt={sticker.label}
                        style={{
                          maxWidth: 150,
                          maxHeight: 150,
                          borderRadius: 8,
                          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </span>
                  );
                }
                // emoji 表情包
                return (
                  <span
                    title={sticker.label}
                    style={{
                      display: 'inline-flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      marginLeft: 8,
                      verticalAlign: 'middle',
                    }}
                  >
                    <span style={{
                      fontSize: 48,
                      lineHeight: 1,
                      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
                    }}>
                      {sticker.emoji}
                    </span>
                  </span>
                );
              })()}
            </div>
          </div>
          <div className="message-actions">
            {m.speaker === 'ai' && (
              <button className="icon-button" title="重新回复" onClick={() => onRetry(m.id)}>
                {RetryIcon}
              </button>
            )}
            <button className="icon-button" title="删除" onClick={() => onDelete(m.id)}>
              {TrashIcon}
            </button>
            <button className="icon-button" title="复制" onClick={() => onCopy(m.id)}>
              {CopyIcon}
            </button>
            <button className="icon-button" title="引用" onClick={() => onQuote(m.id)}>
              {QuoteIcon}
            </button>
            {m.speaker === 'ai' && (
              <button className="icon-button" title="再次朗读" onClick={() => onSpeak(m.id)}>
                {SpeakIcon}
              </button>
            )}
          </div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
