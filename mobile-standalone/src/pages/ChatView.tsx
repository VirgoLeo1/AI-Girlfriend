import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Page, Persona, SavedSticker } from '../types';
import EmojiPicker from './EmojiPicker';
import PersonaSettingsModal from './PersonaSettingsModal';
import { getStickers } from '../store/stickers';

/** 内置表情包 ID → emoji 映射 */
const BUILTIN_STICKERS: Record<string, string> = {
  laugh: '🤣', lol: '😂', cry: '😭', love: '🥰', heart: '❤️', blush: '😊',
  kiss: '😘', angry: '😤', meh: '😑', wow: '😮', shock: '😱', puppy: '🐶',
  cat: '🐱', sleepy: '😴', think: '🤔', smirk: '😏', fire: '🔥',
  skull: '💀', pray: '🙏', clap: '👏', bye: '👋',
};

/** 获取 sticker 的显示内容（emoji 或图片 URL） */
function getStickerContent(id: string, stickers: SavedSticker[]): { type: 'emoji' | 'image'; content: string } {
  // 内置表情包
  if (BUILTIN_STICKERS[id]) {
    return { type: 'emoji', content: BUILTIN_STICKERS[id] };
  }
  // 用户自定义表情包
  const custom = stickers.find(s => s.id === id);
  if (custom) {
    return { type: custom.type === 'gif' ? 'image' : custom.type, content: custom.content };
  }
  return { type: 'emoji', content: '❓' };
}

/** 渲染消息内容（解析 [sticker:xxx] 标签） */
function MessageContent({ text }: { text: string }) {
  const stickers = useMemo(() => getStickers(), []);

  // 用正则切分文本中的 [sticker:xxx] 标签
  const parts = useMemo(() => {
    const regex = /\[sticker:(\w+)\]/g;
    const result: Array<{ type: 'text' | 'sticker'; content: string; stickerId?: string }> = [];
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        result.push({ type: 'text', content: text.slice(lastIndex, match.index) });
      }
      result.push({ type: 'sticker', content: match[0], stickerId: match[1] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      result.push({ type: 'text', content: text.slice(lastIndex) });
    }
    return result;
  }, [text]);

  return (
    <span>
      {parts.map((part, i) => {
        if (part.type === 'text') {
          return <span key={i}>{part.content}</span>;
        }
        // sticker
        const sticker = getStickerContent(part.stickerId!, stickers);
        if (sticker.type === 'emoji') {
          return (
            <span key={i} style={{
              display: 'inline-block', fontSize: 28, verticalAlign: 'middle',
              margin: '0 2px', lineHeight: 1.2,
            }}>
              {sticker.content}
            </span>
          );
        }
        return (
          <img key={i} src={sticker.content} alt="sticker"
            style={{ display: 'inline-block', maxWidth: 80, maxHeight: 80, borderRadius: 8, verticalAlign: 'middle', margin: '0 2px' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        );
      })}
    </span>
  );
}

interface Props {
  persona: Persona;
  onBack: () => void;
  onSend: (msg: string) => Promise<void>;
  onSendImage?: (url: string, label?: string) => Promise<void>;
  onRegenerate: (msgId: string) => Promise<void>;
  onDeleteMsg: (msgId: string) => void;
  onSettings: () => void;
  onUpdatePersona: (id: string, data: Partial<Persona>) => void;
  onSwitchPage: (p: Page) => void;
  activePage: Page;
}

export default React.memo(function ChatView({ persona, onBack, onSend, onSendImage, onRegenerate, onDeleteMsg, onSettings, onUpdatePersona, onSwitchPage, activePage }: Props) {
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [swipedMsgId, setSwipedMsgId] = useState<string | null>(null);
  const [expandedMsgId, setExpandedMsgId] = useState<string | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showPersonaSettings, setShowPersonaSettings] = useState(false);
  const [recording, setRecording] = useState(false);
  const [contextMsg, setContextMsg] = useState<{ id: string; x: number; y: number; role: string } | null>(null);
  const msgsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number; msgId: string } | null>(null);

  // Handle paste from mobile keyboard (images/GIFs)
  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (!file) return;
        // Convert to base64 data URL
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          if (onSendImage) {
            setSending(true);
            setTyping(true);
            onSendImage(dataUrl).then(() => { setSending(false); setTyping(false); });
          }
        };
        reader.readAsDataURL(file);
        return;
      }
      // Handle GIF URL paste from keyboard
      if (item.type === 'text/plain') {
        item.getAsString(text => {
          if (text.match(/\.(gif|png|jpg|jpeg|webp)/i) || text.includes('tenor.com') || text.includes('giphy.com')) {
            if (onSendImage) {
              setSending(true);
              setTyping(true);
              onSendImage(text).then(() => { setSending(false); setTyping(false); });
            }
          }
        });
      }
    }
  };

  useEffect(() => {
    // Scroll to bottom after React commits the DOM update
    const el = msgsRef.current;
    if (el) {
      setTimeout(() => { el.scrollTop = el.scrollHeight; }, 0);
    }
  }, [persona.messages, typing]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    setShowEmoji(false);
    setSending(true);
    setTyping(true);
    try {
      await onSend(text);
    } catch (err) {
      console.error('Send message failed:', err);
    } finally {
      setSending(false);
      setTyping(false);
    }
  };

  const handleCopy = (content: string) => {
    navigator.clipboard.writeText(content).catch(() => {});
    setContextMsg(null);
  };

  // Swipe for delete
  const handleMsgTouchStart = useCallback((e: React.TouchEvent, msgId: string) => {
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY, msgId };
  }, []);

  const handleMsgTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const touch = e.touches[0];
    const dx = touchStart.current.x - touch.clientX;
    const dy = Math.abs(touchStart.current.y - touch.clientY);
    if (dx > 60 && dy < 30) {
      setSwipedMsgId(touchStart.current.msgId);
    }
  }, []);

  const handleMsgTouchEnd = useCallback(() => {
    touchStart.current = null;
  }, []);

  const handleLongPress = useCallback((e: React.MouseEvent | React.TouchEvent, msgId: string, role: string) => {
    let x = 0, y = 0;
    if ('clientX' in e) { x = e.clientX; y = e.clientY; }
    else if (e.touches[0]) { x = e.touches[0].clientX; y = e.touches[0].clientY; }
    setContextMsg({ id: msgId, x, y, role });
  }, []);

  return (
    <div ref={pageRef} style={s.page} onClick={() => { setContextMsg(null); setSwipedMsgId(null); setShowMore(false); }} onPaste={handlePaste}>
      {/* Header */}
      <div style={s.header}>
        <div style={s.backBtn} onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#007AFF" strokeWidth="2.5"><path d="M15 18l-6-6 6-6"/></svg>
        </div>
        <div style={{ ...s.headerAvatar, background: persona.color }}>{persona.emoji}</div>
        <div style={s.headerInfo}>
          <div style={s.headerName}>{persona.name}</div>
          <div style={s.headerStatus}>● 在线</div>
        </div>
        <div style={s.headerActions}>
          <div style={s.headerAction} onClick={() => setShowPersonaSettings(true)}>
            <span style={{ fontSize: 20, color: '#007AFF', fontWeight: 700, letterSpacing: 2 }}>⋯</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={s.messages} ref={msgsRef}>
        {persona.messages.map((m, i) => {
          const isLast = i === persona.messages.length - 1;
          const isExpanded = expandedMsgId === m.id;
          const isImage = m.content.startsWith('http') && (m.content.includes('.gif') || m.content.includes('.png') || m.content.includes('.jpg') || m.content.includes('.jpeg') || m.content.includes('.webp'));
          return (
            <div
              key={m.id}
              style={{
                ...s.msgWrapper,
                ...(m.role === 'user' ? { justifyContent: 'flex-end' } : {}),
                animation: isLast ? 'messageIn 0.25s ease-out' : undefined,
              }}
              onClick={() => setExpandedMsgId(isExpanded ? null : m.id)}
            >
              <div>
                <div style={{ ...s.msg, ...(m.role === 'ai' ? s.msgAi : s.msgUser) }}>
                  {isImage ? (
                    <div>
                      <img src={m.content} style={s.msgImage} alt="sticker" onClick={e => { e.stopPropagation(); window.open(m.content, '_blank'); }} />
                      {m.content.includes('[label:') && <div style={s.msgLabel}>{m.content.match(/\[label:(.*?)\]/)?.[1] || ''}</div>}
                    </div>
                  ) : (
                    <div><MessageContent text={m.content} /></div>
                  )}
                </div>
                {/* Sending spinner for last user message */}
                {m.role === 'user' && isLast && sending && (
                  <div style={s.sendingSpinner}>
                    <div style={s.spinnerDot} />
                  </div>
                )}
                {/* Time + action icons */}
                <div style={{ ...s.msgActions, ...(m.role === 'user' ? { justifyContent: 'flex-end' } : {}) }}>
                  <span style={s.msgTime}>{m.time}</span>
                  {isExpanded && (
                    <>
                      <div style={s.actionIcon} onClick={e => { e.stopPropagation(); handleCopy(m.content); }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                      </div>
                      {m.role === 'ai' && (
                        <div style={s.actionIcon} onClick={e => { e.stopPropagation(); onRegenerate(m.id); }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 105.64-11.36L3 10"/></svg>
                        </div>
                      )}
                      <div style={{ ...s.actionIcon, color: '#FF3B30' }} onClick={e => { e.stopPropagation(); onDeleteMsg(m.id); }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {typing && (
          <div style={{ ...s.msgWrapper, animation: 'fadeInUp 0.25s ease-out' }}>
            <div style={{ ...s.msg, ...s.msgAi }}>
              <div style={s.typingLabel}>正在输入...</div>
              <div style={s.typing}>
                <span style={s.dot} /><span style={{ ...s.dot, animationDelay: '0.2s' }} /><span style={{ ...s.dot, animationDelay: '0.4s' }} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Context menu */}
      {contextMsg && (
        <div style={s.contextOverlay} onClick={() => setContextMsg(null)}>
          <div style={{
            ...s.contextMenu,
            top: Math.min(contextMsg.y, window.innerHeight - 250),
            left: Math.min(contextMsg.x, window.innerWidth - 180),
          }} onClick={e => e.stopPropagation()}>
            <div style={s.contextItem} onClick={() => handleCopy(persona.messages.find(m => m.id === contextMsg.id)?.content || '')}>
              📋 复制
            </div>
            <div style={s.contextItem} onClick={() => {
              const msg = persona.messages.find(m => m.id === contextMsg.id);
              if (msg) { setInput('"' + msg.content.slice(0, 30) + '..." '); }
              setContextMsg(null);
            }}>
              ↩️ 引用
            </div>
            {contextMsg.role === 'ai' && (
              <div style={s.contextItem} onClick={() => { onRegenerate(contextMsg.id); setContextMsg(null); }}>
                🔄 重新回复
              </div>
            )}
            <div style={s.contextItem} onClick={() => {
              const msg = persona.messages.find(m => m.id === contextMsg.id);
              if (msg) {
                if (navigator.share) {
                  navigator.share({ text: msg.content }).catch(() => {});
                } else {
                  handleCopy(msg.content);
                }
              }
              setContextMsg(null);
            }}>
              📤 转发
            </div>
            <div style={{ ...s.contextItem, color: '#FF3B30' }} onClick={() => { onDeleteMsg(contextMsg.id); setContextMsg(null); }}>
              🗑️ 删除
            </div>
          </div>
        </div>
      )}

      {/* Emoji picker */}
      {showEmoji && (
        <EmojiPicker
          onSelect={e => setInput(prev => prev + e)}
          onImageSelect={async (url, label) => {
            if (onSendImage) {
              setSending(true);
              setTyping(true);
              await onSendImage(url, label);
              setSending(false);
              setTyping(false);
            }
          }}
          onClose={() => setShowEmoji(false)}
        />
      )}

      {/* Input bar */}
      <div style={s.composer} onClick={e => e.stopPropagation()}>
        {/* Voice button */}
        <div
          style={{ ...s.iconBtn, ...(recording ? { color: '#FF3B30' } : {}) }}
          onClick={() => setRecording(!recording)}
        >
          {recording ? (
            <div style={s.recordingAnim}>
              <div style={s.recDot} />
              <span style={{ fontSize: 12, color: '#FF3B30' }}>录音中</span>
            </div>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
          )}
        </div>

        <input
          style={{ ...s.input, ...(sending ? { opacity: 0.6 } : {}) }}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder={sending ? '发送中...' : '输入消息...'}
        />

        {/* Emoji button */}
        <div style={s.iconBtn} onClick={() => { setShowEmoji(!showEmoji); setShowMore(false); }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
        </div>

        {/* More options */}
        <div style={s.iconBtn} onClick={() => { setShowMore(!showMore); setShowEmoji(false); }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
        </div>

        {/* Send */}
        <div style={{ ...s.sendBtn, ...(sending ? { opacity: 0.4 } : {}) }} onClick={handleSend}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        </div>
      </div>

      {/* More options panel */}
      {showMore && (
        <div style={s.morePanel} onClick={e => e.stopPropagation()}>
          <div style={s.moreItem}>
            <div style={s.moreIcon}>🖼️</div>
            <div style={s.moreLabel}>发送图片</div>
          </div>
          <div style={s.moreItem}>
            <div style={s.moreIcon}>📎</div>
            <div style={s.moreLabel}>发送文件</div>
          </div>
          <div style={s.moreItem}>
            <div style={s.moreIcon}>📍</div>
            <div style={s.moreLabel}>位置</div>
          </div>
        </div>
      )}

      {/* Persona settings modal */}
      {showPersonaSettings && (
        <PersonaSettingsModal
          persona={persona}
          onSave={(data) => { onUpdatePersona(persona.id, data); setShowPersonaSettings(false); }}
          onClose={() => setShowPersonaSettings(false)}
        />
      )}
    </div>
  );
});

const s: Record<string, React.CSSProperties> = {
  page: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff', position: 'relative' as const, minHeight: 0 },
  header: { display: 'flex', alignItems: 'center', gap: 10, padding: 'calc(10px + var(--safe-top)) 12px 10px', background: '#F5F5F5', borderBottom: '0.5px solid #E5E5EA', flexShrink: 0 },
  backBtn: { width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  headerAvatar: { width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, color: '#fff' },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 16, fontWeight: 600, color: '#111' },
  headerStatus: { fontSize: 11, color: '#34C759' },
  headerActions: { display: 'flex', alignItems: 'center', gap: 2 },
  headerAction: { width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  messages: { flex: 1, minHeight: 0, overflowY: 'auto' as const, padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8, overscrollBehavior: 'contain' as const },
  msgWrapper: { display: 'flex', position: 'relative' as const },
  msg: { maxWidth: '82%', padding: '10px 14px', borderRadius: 18, fontSize: 15, lineHeight: '1.45', position: 'relative' as const },
  msgAi: { alignSelf: 'flex-start', background: '#F5F5F5', color: '#111', borderBottomLeftRadius: 4 },
  msgUser: { alignSelf: 'flex-end', background: '#007AFF', color: '#fff', borderBottomRightRadius: 4 },
  msgTime: { fontSize: 10, color: '#999', marginTop: 4 },
  msgActions: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, paddingLeft: 4, paddingRight: 4 },
  actionIcon: { width: 26, height: 26, borderRadius: 13, background: '#F0F0F0', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#666' },
  msgImage: { maxWidth: 200, maxHeight: 200, borderRadius: 8, display: 'block' },
  msgLabel: { fontSize: 12, opacity: 0.8, marginTop: 4, textAlign: 'center' as const },
  msgDeleteBtn: {
    position: 'absolute' as const, right: -60, top: '50%', transform: 'translateY(-50%)',
    width: 50, height: '100%', background: '#FF3B30', display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#fff', fontSize: 12, borderRadius: 8, cursor: 'pointer',
  },
  typing: { display: 'flex', gap: 5 },
  typingLabel: { fontSize: 12, color: '#999', marginBottom: 4 },
  dot: { width: 7, height: 7, background: '#999', borderRadius: '50%', display: 'inline-block', animation: 'bounce 1.4s infinite' },
  sendingSpinner: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4, paddingRight: 4 },
  spinnerDot: { width: 14, height: 14, border: '2px solid #ccc', borderTop: '2px solid #007AFF', borderRadius: '50%', animation: 'sendingSpin 0.8s linear infinite' },
  contextOverlay: { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, zIndex: 50 },
  contextMenu: {
    position: 'fixed' as const, background: '#fff', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
    minWidth: 150, overflow: 'hidden', zIndex: 51,
  },
  contextItem: { padding: '12px 16px', fontSize: 15, cursor: 'pointer', borderBottom: '0.5px solid #E5E5EA', color: '#111' },
  composer: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', paddingBottom: 'calc(8px + var(--safe-bottom))', background: '#F5F5F5', borderTop: '0.5px solid #E5E5EA', flexShrink: 0 },
  input: { flex: 1, minWidth: 0, background: '#fff', border: '1px solid #E5E5EA', borderRadius: 22, padding: '10px 14px', color: '#111', fontSize: 15, outline: 'none' },
  iconBtn: { width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#6E6E73', flexShrink: 0 },
  sendBtn: { width: 40, height: 40, borderRadius: '50%', background: '#007AFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 },
  recordingAnim: { display: 'flex', alignItems: 'center', gap: 4 },
  recDot: { width: 8, height: 8, background: '#FF3B30', borderRadius: '50%', animation: 'pulse 1s infinite' },
  morePanel: { background: '#F5F5F5', borderTop: '0.5px solid #E5E5EA', display: 'flex', gap: 20, padding: '16px 20px', justifyContent: 'center', flexShrink: 0 },
  moreItem: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, cursor: 'pointer' },
  moreIcon: { width: 52, height: 52, borderRadius: 14, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 },
  moreLabel: { fontSize: 11, color: '#6E6E73' },
};
