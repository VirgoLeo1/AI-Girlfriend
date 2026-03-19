import React, { useEffect, useRef, useState } from 'react';
import type { Message } from '../../types';

interface ChatViewProps {
  messages: Message[];
  conversationTitle: string;
  isTyping: boolean;
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: () => void;
  onBack: () => void;
}

export function ChatView({
  messages,
  conversationTitle,
  isTyping,
  draft,
  onDraftChange,
  onSend,
  onBack,
}: ChatViewProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, isTyping]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  }

  function handleInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    onDraftChange(e.target.value);
    // 自动调整高度
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }

  return (
    <div style={styles.container}>
      {/* 顶部栏 */}
      <div style={styles.header}>
        <button style={styles.backBtn} onClick={onBack}>
          ‹ 返回
        </button>
        <div style={styles.headerTitle}>{conversationTitle}</div>
        <div style={styles.headerRight}>
          {isTyping && <span style={styles.typingDot}>●</span>}
        </div>
      </div>

      {/* 消息列表 */}
      <div ref={listRef} style={styles.messageList}>
        {messages.length === 0 ? (
          <div style={styles.emptyChat}>
            <div style={styles.emptyChatIcon}>✨</div>
            <div style={styles.emptyChatText}>开始聊天吧</div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                ...styles.messageRow,
                justifyContent: msg.speaker === 'user' ? 'flex-end' : 'flex-start',
              }}
            >
              <div
                style={{
                  ...styles.bubble,
                  ...(msg.speaker === 'user' ? styles.bubbleUser : styles.bubbleAI),
                }}
              >
                {renderMessageContent(msg)}
                <div
                  style={{
                    ...styles.bubbleTime,
                    color: msg.speaker === 'user' ? 'rgba(255,255,255,0.7)' : '#8E8E93',
                  }}
                >
                  {msg.ts}
                </div>
              </div>
            </div>
          ))
        )}
        {isTyping && (
          <div style={{ ...styles.messageRow, justifyContent: 'flex-start' }}>
            <div style={{ ...styles.bubble, ...styles.bubbleAI }}>
              <div style={styles.typingAnimation}>
                <span style={styles.dot1}>●</span>
                <span style={styles.dot2}>●</span>
                <span style={styles.dot3}>●</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 输入框 */}
      <div style={styles.inputArea}>
        <textarea
          ref={inputRef}
          style={styles.input}
          value={draft}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="输入消息..."
          rows={1}
        />
        <button
          style={{
            ...styles.sendBtn,
            opacity: draft.trim() ? 1 : 0.4,
          }}
          onClick={onSend}
          disabled={!draft.trim()}
        >
          发送
        </button>
      </div>
    </div>
  );
}

function renderMessageContent(msg: Message) {
  // 处理表情包
  const stickerMatch = msg.text.match(/\[表情包:\s*(\w+)\]/);
  if (stickerMatch) {
    return <div style={styles.stickerPlaceholder}>🎭 {stickerMatch[1]}</div>;
  }

  // 处理 markdown 图片
  const imgMatch = msg.text.match(/!\[[^\]]*\]\(([^)]+)\)/);
  if (imgMatch) {
    return (
      <div>
        <img src={imgMatch[1]} style={styles.messageImage} alt="图片" />
        <div style={styles.messageText}>{msg.text.replace(/!\[[^\]]*\]\([^)]*\)/g, '').trim()}</div>
      </div>
    );
  }

  return <div style={styles.messageText}>{msg.text}</div>;
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    background: '#FFFFFF',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    borderBottom: '1px solid #E5E5EA',
    background: '#FFFFFF',
    minHeight: 48,
  },
  backBtn: {
    background: 'none',
    border: 'none',
    color: '#007AFF',
    fontSize: 16,
    fontWeight: 500,
    cursor: 'pointer',
    padding: '4px 8px 4px 0',
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: 600,
    color: '#111111',
    textAlign: 'center',
  },
  headerRight: {
    width: 40,
    textAlign: 'right',
  },
  typingDot: {
    color: '#007AFF',
    fontSize: 10,
    animation: 'blink 1s infinite',
  },
  messageList: {
    flex: 1,
    overflowY: 'auto',
    padding: '12px 16px',
    background: '#F5F5F5',
  },
  emptyChat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  emptyChatIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyChatText: {
    fontSize: 16,
    color: '#8E8E93',
  },
  messageRow: {
    display: 'flex',
    marginBottom: 8,
  },
  bubble: {
    maxWidth: '80%',
    padding: '10px 14px',
    borderRadius: 18,
    fontSize: 15,
    lineHeight: 1.5,
    wordBreak: 'break-word' as const,
  },
  bubbleUser: {
    background: '#007AFF',
    color: '#FFFFFF',
    borderBottomRightRadius: 4,
  },
  bubbleAI: {
    background: '#FFFFFF',
    color: '#111111',
    borderBottomLeftRadius: 4,
    boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
  },
  messageText: {
    whiteSpace: 'pre-wrap' as const,
  },
  bubbleTime: {
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right' as const,
  },
  stickerPlaceholder: {
    fontSize: 32,
    textAlign: 'center' as const,
    padding: 8,
  },
  messageImage: {
    maxWidth: '100%',
    borderRadius: 12,
    marginBottom: 4,
  },
  typingAnimation: {
    display: 'flex',
    gap: 4,
    padding: '4px 0',
  },
  dot1: { color: '#8E8E93', fontSize: 10, animation: 'typingBounce 1.4s infinite 0s' },
  dot2: { color: '#8E8E93', fontSize: 10, animation: 'typingBounce 1.4s infinite 0.2s' },
  dot3: { color: '#8E8E93', fontSize: 10, animation: 'typingBounce 1.4s infinite 0.4s' },
  inputArea: {
    display: 'flex',
    alignItems: 'flex-end',
    padding: '8px 12px',
    borderTop: '1px solid #E5E5EA',
    background: '#FFFFFF',
    gap: 8,
  },
  input: {
    flex: 1,
    padding: '10px 14px',
    borderRadius: 20,
    border: '1px solid #E5E5EA',
    fontSize: 15,
    resize: 'none' as const,
    outline: 'none',
    fontFamily: 'inherit',
    lineHeight: 1.4,
    maxHeight: 120,
  },
  sendBtn: {
    padding: '10px 16px',
    borderRadius: 20,
    background: '#007AFF',
    color: '#FFFFFF',
    border: 'none',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0,
  },
};
