import React, { useState, useEffect } from 'react';
import { SavedSticker } from '../types';
import { getStickers, addSticker, removeSticker } from '../store/stickers';

interface Props {
  onSelect: (emoji: string) => void;
  onImageSelect?: (url: string, label?: string) => void;
  onClose: () => void;
}

const categories = [
  { name: '😊 常用', emojis: ['😊','😂','🥰','😍','😘','😋','🤔','😅','😎','🥳','😭','😡','😴','🤗','😈','🥺','😏','🤩','😇','😜','🫡','🤭','🧐','💀','🤡','👻','👽','🤖','😺','🙈'] },
  { name: '❤️ 爱心', emojis: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❤️‍🔥','❤️‍🩹','💕','💞','💓','💗','💖','💘','💝','💟','🫶','♥️','❣️','💌','💋','👄','🫦','💍'] },
  { name: '👋 手势', emojis: ['👋','🤚','🖐️','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏'] },
  { name: '🐶 动物', emojis: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦅','🦉','🐴','🦄','🐝','🐛','🦋','🐌','🐞','🐜','🐙','🦑'] },
  { name: '🍔 食物', emojis: ['🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍈','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🥑','🍔','🍟','🍕','🌭','🍿','🧁','🍰','🎂','🍩','🍪','🍫','☕'] },
  { name: '⚽ 活动', emojis: ['⚽','🏀','🏈','⚾','🎾','🏐','🎮','🕹️','🎯','🎲','🧩','🎭','🎨','🎬','🎤','🎧','🎵','🎶','🎹','🎸','🎺','🥁','🎪','🎡','🎢','🎠','🏆','🥇','🏅'] },
  { name: '🌸 自然', emojis: ['🌸','🌺','🌻','🌹','🌷','💐','🌿','🍀','🍁','🍂','🍃','🌲','🌳','🌴','🌵','🌾','🌱','☘️','🌊','🔥','⭐','🌙','☀️','🌈','❄️','💧','💎','✨'] },
];

export default function EmojiPicker({ onSelect, onImageSelect, onClose }: Props) {
  const [activeTab, setActiveTab] = useState(0);
  const [stickers, setStickers] = useState<SavedSticker[]>([]);
  const [showAddSticker, setShowAddSticker] = useState(false);

  useEffect(() => {
    setStickers(getStickers());
  }, []);

  const allTabs = [...categories, { name: '⭐ 收藏', emojis: [] }];

  const handleRemoveSticker = (id: string) => {
    removeSticker(id);
    setStickers(getStickers());
  };

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.panel} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={s.header}>
          <div style={s.tabs}>
            {allTabs.map((c, i) => (
              <div key={c.name} style={{ ...s.tab, ...(i === activeTab ? s.tabActive : {}) }} onClick={() => setActiveTab(i)}>
                {c.name}
              </div>
            ))}
          </div>
          <div style={s.closeBtn} onClick={onClose}>✕</div>
        </div>

        {/* Content */}
        {activeTab < categories.length ? (
          <div style={s.grid}>
            {categories[activeTab].emojis.map((e, i) => (
              <div key={i} style={s.emojiBtn} onClick={() => { onSelect(e); onClose(); }}>
                {e}
              </div>
            ))}
          </div>
        ) : (
          <div style={s.stickerPage}>
            {/* Saved stickers grid */}
            <div style={s.stickerGrid}>
              {stickers.map(st => (
                <div key={st.id} style={s.stickerItem}>
                  {st.type === 'emoji' ? (
                    <div style={s.stickerEmoji} onClick={() => { onSelect(st.content); onClose(); }}>
                      {st.content}
                    </div>
                  ) : (
                    <div style={s.stickerImageWrap} onClick={() => { onImageSelect?.(st.content, st.label); onClose(); }}>
                      <img src={st.content} alt={st.label || ''} style={s.stickerImg} />
                      {st.label && <div style={s.stickerLabel}>{st.label}</div>}
                    </div>
                  )}
                  <div style={s.stickerRemove} onClick={() => handleRemoveSticker(st.id)}>✕</div>
                </div>
              ))}
              {/* Add sticker button */}
              <div style={s.addStickerBtn} onClick={() => setShowAddSticker(true)}>
                <div style={s.addStickerIcon}>+</div>
                <div style={s.addStickerText}>添加</div>
              </div>
            </div>

            {/* Quick text stickers */}
            <div style={s.sectionTitle}>快捷表情包文字</div>
            <div style={s.quickStickers}>
              {['摸摸头🤗','抱抱🫂','亲亲😘','么么哒💋','加油💪','鼓掌👏','笑死😂','泪目😭','冲鸭🦆','芜湖🎉'].map(t => (
                <div key={t} style={s.quickBtn} onClick={() => { onSelect(t); onClose(); }}>
                  {t}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add sticker modal */}
        {showAddSticker && (
          <AddStickerModal
            onAdd={(type, content, label) => {
              addSticker({ type, content, label });
              setStickers(getStickers());
              setShowAddSticker(false);
            }}
            onClose={() => setShowAddSticker(false)}
          />
        )}
      </div>
    </div>
  );
}

function AddStickerModal({ onAdd, onClose }: { onAdd: (type: 'emoji' | 'image' | 'gif', content: string, label?: string) => void; onClose: () => void }) {
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [mode, setMode] = useState<'url' | 'emoji'>('url');

  const handleAdd = () => {
    if (mode === 'emoji') {
      // 添加单个 emoji
      const input = document.createElement('input');
      document.body.appendChild(input);
      input.style.position = 'fixed';
      input.style.opacity = '0';
      input.focus();
      input.addEventListener('input', () => {
        const emoji = input.value;
        if (emoji) onAdd('emoji', emoji, undefined);
        document.body.removeChild(input);
      });
      input.addEventListener('blur', () => {
        document.body.removeChild(input);
      });
      return;
    }
    if (!url.trim()) return;
    const isGif = url.toLowerCase().includes('.gif') || url.toLowerCase().includes('tenor') || url.toLowerCase().includes('giphy');
    onAdd(isGif ? 'gif' : 'image', url.trim(), label.trim() || undefined);
  };

  return (
    <div style={s.modalOverlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        <div style={s.modalHeader}>
          <div style={s.cancelBtn} onClick={onClose}>取消</div>
          <div style={s.modalTitle}>添加表情</div>
          <div style={s.saveBtn} onClick={handleAdd}>添加</div>
        </div>
        <div style={s.modalBody}>
          <div style={s.modeRow}>
            <div style={{ ...s.modeBtn, ...(mode === 'url' ? s.modeActive : {}) }} onClick={() => setMode('url')}>
              🖼️ 图片/GIF
            </div>
            <div style={{ ...s.modeBtn, ...(mode === 'emoji' ? s.modeActive : {}) }} onClick={() => setMode('emoji')}>
              ⌨️ 输入 Emoji
            </div>
          </div>
          {mode === 'url' ? (
            <>
              <div style={s.field}>
                <div style={s.label}>图片 URL</div>
                <input style={s.input} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com/sticker.gif" />
              </div>
              <div style={s.field}>
                <div style={s.label}>标签（可选）</div>
                <input style={s.input} value={label} onChange={e => setLabel(e.target.value)} placeholder="亲亲" />
              </div>
              {url && (
                <div style={s.preview}>
                  <div style={s.label}>预览</div>
                  <img src={url} style={s.previewImg} alt="preview" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                </div>
              )}
            </>
          ) : (
            <div style={s.emojiInputArea}>
              <div style={s.emojiInputHint}>调出手机输入法，输入 emoji 后会自动捕获</div>
              <div style={s.emojiInputBox}>
                <input
                  style={s.emojiInput}
                  autoFocus
                  onChange={e => {
                    const emoji = e.target.value;
                    if (emoji) {
                      onAdd('emoji', emoji, undefined);
                      e.target.value = '';
                    }
                  }}
                  placeholder="在此输入 emoji..."
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AvatarEmojiPicker({ onSelect, onClose }: { onSelect: (emoji: string) => void; onClose: () => void }) {
  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.panel} onClick={e => e.stopPropagation()}>
        <div style={s.header}>
          <div style={{ fontSize: 15, fontWeight: 600, color: '#111' }}>选择头像</div>
          <div style={s.closeBtn} onClick={onClose}>✕</div>
        </div>
        <div style={s.grid}>
          {categories.flatMap(c => c.emojis).map((e, i) => (
            <div key={i} style={s.emojiBtn} onClick={() => { onSelect(e); onClose(); }}>
              {e}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 100 },
  panel: { background: '#fff', borderRadius: '16px 16px 0 0', width: '100%', maxWidth: 500, maxHeight: '65vh', display: 'flex', flexDirection: 'column' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderBottom: '0.5px solid #E5E5EA' },
  tabs: { display: 'flex', gap: 4, overflowX: 'auto' as const, flex: 1 },
  tab: { fontSize: 12, padding: '5px 8px', borderRadius: 12, cursor: 'pointer', whiteSpace: 'nowrap' as const, color: '#6E6E73', flexShrink: 0 },
  tabActive: { background: '#007AFF', color: '#fff' },
  closeBtn: { width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 16, color: '#6E6E73', flexShrink: 0 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 2, padding: 8, overflowY: 'auto' as const },
  emojiBtn: { width: '100%', aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, cursor: 'pointer', borderRadius: 8 },
  // Sticker page
  stickerPage: { flex: 1, overflowY: 'auto' as const, padding: 12 },
  stickerGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 },
  stickerItem: { position: 'relative' as const, aspectRatio: '1', borderRadius: 12, overflow: 'hidden' },
  stickerEmoji: { width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, cursor: 'pointer', background: '#F5F5F5', borderRadius: 12 },
  stickerImageWrap: { width: '100%', height: '100%', display: 'flex', flexDirection: 'column' as const, cursor: 'pointer', background: '#F5F5F5', borderRadius: 12, overflow: 'hidden' },
  stickerImg: { width: '100%', height: '100%', objectFit: 'cover' as const },
  stickerLabel: { position: 'absolute' as const, bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 10, textAlign: 'center' as const, padding: '2px 0' },
  stickerRemove: { position: 'absolute' as const, top: 2, right: 2, width: 20, height: 20, background: 'rgba(0,0,0,0.5)', color: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, cursor: 'pointer' },
  addStickerBtn: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', aspectRatio: '1', border: '2px dashed #E5E5EA', borderRadius: 12, cursor: 'pointer' },
  addStickerIcon: { fontSize: 28, color: '#AEAEB2' },
  addStickerText: { fontSize: 11, color: '#AEAEB2', marginTop: 4 },
  sectionTitle: { fontSize: 13, fontWeight: 600, color: '#111', marginBottom: 8 },
  quickStickers: { display: 'flex', flexWrap: 'wrap' as const, gap: 8 },
  quickBtn: { padding: '6px 12px', background: '#F5F5F5', borderRadius: 16, fontSize: 13, color: '#111', cursor: 'pointer' },
  // Add sticker modal
  modalOverlay: { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 110, padding: 20 },
  modal: { background: '#fff', borderRadius: 20, width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column' as const },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '0.5px solid #E5E5EA' },
  modalTitle: { fontSize: 17, fontWeight: 600, color: '#111' },
  cancelBtn: { fontSize: 15, color: '#6E6E73', cursor: 'pointer' },
  saveBtn: { fontSize: 15, color: '#007AFF', fontWeight: 600, cursor: 'pointer' },
  modalBody: { padding: 16 },
  modeRow: { display: 'flex', gap: 10, marginBottom: 16 },
  modeBtn: { flex: 1, padding: '10px 0', textAlign: 'center' as const, border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 14, color: '#6E6E73', cursor: 'pointer' },
  modeActive: { borderColor: '#007AFF', color: '#007AFF', background: 'rgba(0,122,255,0.05)' },
  field: { marginBottom: 16 },
  label: { fontSize: 13, color: '#6E6E73', marginBottom: 6, fontWeight: 500 },
  input: { width: '100%', padding: '10px 14px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 15, color: '#111', outline: 'none', boxSizing: 'border-box' as const },
  preview: { marginTop: 8 },
  previewImg: { maxWidth: '100%', maxHeight: 120, borderRadius: 8, border: '1px solid #E5E5EA' },
  emojiInputArea: { display: 'flex', flexDirection: 'column' as const, alignItems: 'center', padding: 20 },
  emojiInputHint: { fontSize: 13, color: '#6E6E73', marginBottom: 16, textAlign: 'center' as const },
  emojiInputBox: { width: '100%' },
  emojiInput: { width: '100%', padding: '12px 16px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 24, textAlign: 'center' as const, outline: 'none' },
};
