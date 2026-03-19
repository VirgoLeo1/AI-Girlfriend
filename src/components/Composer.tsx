import React from 'react';
import { flushSync, createPortal } from 'react-dom';
import { stickerLibrary } from '../stickers';

type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onVoiceInput: () => void;
  listening: boolean;
  voiceSupported: boolean;
  emotion: string;
  onEmotionChange: (value: string) => void;
  onStickerSend?: (stickerId: string) => void;
  language?: string;
  onImageUpload?: (image: File) => void;
  onFileUpload?: (file: File) => void;
  userStickers?: Array<{ id: string; imageUrl: string; aiTag: string; searchKeywords?: string[]; createdAt?: string }>;
  onAddUserSticker?: (imageUrl: string) => void;
  showSettings?: boolean;
  showPersonaModal?: boolean;
};

const EMOTIONS = ['express', 'happy', 'sad', 'care', 'excited', 'calm', 'angry'];

const EMOTION_LABELS: Record<string, Record<string, string>> = {
  'zh-CN': {
    express: '表达',
    happy: '开心',
    sad: '难过',
    care: '关心',
    excited: '兴奋',
    calm: '平静',
    angry: '生气',
  },
  'en-US': {
    express: 'Express',
    happy: 'Happy',
    sad: 'Sad',
    care: 'Care',
    excited: 'Excited',
    calm: 'Calm',
    angry: 'Angry',
  },
};

// 模块级变量：传给pending 图片给App 的handleSend
// 避免把base64 塞进 draft textarea
export let __pendingImages: string[] = [];
export function __clearPendingImages() { __pendingImages = []; }


// SVG Icons for menu
const ImageIcon = (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <polyline points="21 15 16 10 5 21"/>
  </svg>
);

const FileIcon = (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/>
    <line x1="16" y1="17" x2="8" y2="17"/>
    <polyline points="10 9 9 9 8 9"/>
  </svg>
);

const PlusIcon = (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);

export function Composer({
  value,
  onChange,
  onSend,
  onVoiceInput,
  listening,
  voiceSupported,
  emotion,
  onEmotionChange,
  onStickerSend,
  language = 'zh-CN',
  onImageUpload,
  onFileUpload,
  userStickers = [],
  onAddUserSticker,
  showSettings = false,
  showPersonaModal = false,
}: ComposerProps) {
  // 打开其他面板时自动关闭表情面板
  React.useEffect(() => {
    if (showSettings || showPersonaModal) setShowEmotion(false);
  }, [showSettings, showPersonaModal]);
  const [showEmotion, setShowEmotion] = React.useState(false);
  const [stickerTab, setStickerTab] = React.useState<'emoji' | 'favorites'>('emoji');
  const emotionBtnRef = React.useRef<HTMLButtonElement>(null);
  const stickerAddRef = React.useRef<HTMLInputElement>(null);
  const [showAttachMenu, setShowAttachMenu] = React.useState(false);
  const [imagePreviews, setImagePreviews] = React.useState<string[]>([]);
  const [lightboxSrc, setLightboxSrc] = React.useState<string | null>(null);
  const disabled = value.trim().length === 0 && imagePreviews.length === 0;
  const labels = EMOTION_LABELS[language] || EMOTION_LABELS['zh-CN'];
  const imageInputRef = React.useRef<HTMLInputElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  // Auto-resize textarea
  React.useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const newHeight = Math.min(textarea.scrollHeight, 180);
      textarea.style.height = Math.max(newHeight, 44) + 'px';
    }
  }, [value]);

  // Close menu when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowAttachMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreviews(prev => [...prev, e.target?.result as string]);
      };
      reader.readAsDataURL(file);
    }
    setShowAttachMenu(false);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    if (onFileUpload) {
      onFileUpload(file);
    }
    setShowAttachMenu(false);
  };

  const removeImage = (index: number) => {
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const removeAllImages = () => {
    setImagePreviews([]);
  };

  // 发送前如果有预览图片，存到模块级变量
  const handleSend = () => {
    if (imagePreviews.length > 0) {
      __pendingImages = [...imagePreviews];
      setImagePreviews([]);
      if (!value.trim()) {
        flushSync(() => onChange(' '));
      }
    }
    onSend();
  };

  return (
    <>
    <div className="composer-wrapper" style={{ border: '1px solid var(--color-border)', borderRadius: 12, overflow: 'visible' }}>
      {/* Image preview above the input bar */}
      {imagePreviews.length > 0 && (
        <div style={{ padding: '8px 12px', background: 'var(--color-surface, #fafafa)', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {imagePreviews.map((img, idx) => {
            const isSticker = img.startsWith('sticker:');
            const stickerEmoji = isSticker ? img.split(':')[2] : '';
            return (
              <div key={idx} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {isSticker ? (
                  <div style={{ fontSize: 48, lineHeight: 1 }}>{stickerEmoji}</div>
                ) : (
                  <img src={img} alt={`Preview ${idx + 1}`} style={{ maxHeight: 100, borderRadius: 6, display: 'block', cursor: 'pointer' }} onClick={() => setLightboxSrc(img)} />
                )}
                <button
                  onClick={() => removeImage(idx)}
                  style={{
                    position: 'absolute', top: isSticker ? -4 : 4, right: isSticker ? -4 : 4,
                    background: 'rgba(0,0,0,0.5)', color: 'white', border: 'none', borderRadius: '50%',
                    width: 22, height: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                  }}
                >×</button>
              </div>
            );
          })}
        </div>
      )}

    <div className="composer card" style={{ border: 'none', borderTop: imagePreviews.length > 0 ? '1px solid var(--color-border)' : 'none', margin: 0, borderRadius: 0 }}>
      {/* Plus button with dropdown menu */}
      <div ref={menuRef} style={{ position: 'relative' }}>
        <button
          className="button-ghost composer-btn-icon"
          title={language === 'zh-CN' ? '添加附件' : 'Attach'}
          onClick={() => setShowAttachMenu((prev) => !prev)}
        >
          {PlusIcon}
        </button>
        
        {showAttachMenu && createPortal(
          <div className="attach-menu" style={{
            position: 'fixed',
            bottom: menuRef.current ? (window.innerHeight - menuRef.current.getBoundingClientRect().top + 4) + 'px' : '100%',
            left: menuRef.current ? menuRef.current.getBoundingClientRect().left + 'px' : '0',
          }}>
            <button
              className="attach-menu-item"
              onClick={() => imageInputRef.current?.click()}
            >
              {ImageIcon}
              <span>{language === 'zh-CN' ? '图片上传' : 'Image Upload'}</span>
            </button>
            <button
              className="attach-menu-item"
              onClick={() => fileInputRef.current?.click()}
            >
              {FileIcon}
              <span>{language === 'zh-CN' ? '文件上传' : 'File Upload'}</span>
            </button>
          </div>,
          document.body
        )}
      </div>

      {/* Hidden file inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleImageSelect}
      />
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />

      <textarea
        ref={textareaRef}
        className="composer-input"
        placeholder={language === 'zh-CN' ? '输入消息或按住语音...' : 'Type a message or hold for voice...'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            if (!disabled) handleSend();
          }
        }}
        onPaste={(event) => {
          // 支持 Ctrl+V 粘贴图片，只显示预览
          const items = event.clipboardData?.items;
          if (!items) return;
          for (const item of items) {
            if (item.type.startsWith('image/')) {
              event.preventDefault();
              const file = item.getAsFile();
              if (!file) continue;
              const reader = new FileReader();
              reader.onload = (e) => {
                setImagePreviews(prev => [...prev, (e.target?.result as string)]);
              };
              reader.readAsDataURL(file);
              break;
            }
          }
        }}
        rows={1}
      />

      <button
        ref={emotionBtnRef}
        className="button-ghost composer-btn-icon"
        title={language === 'zh-CN' ? '表情' : 'Sticker'}
        onClick={() => setShowEmotion((prev) => !prev)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <path d="M8 14s1.5 2 4 2 4-2 4-2"/>
          <line x1="9" y1="9" x2="9.01" y2="9"/>
          <line x1="15" y1="9" x2="15.01" y2="9"/>
        </svg>
      </button>

      <button 
        className={`button-ghost composer-btn-icon ${listening ? 'listening' : ''}`} 
        title={language === 'zh-CN' ? '语音输入' : 'Voice Input'} 
        onClick={onVoiceInput} 
        disabled={!voiceSupported}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/>
          <path d="M19 10v2a7 7 0 01-14 0v-2"/>
          <line x1="12" y1="19" x2="12" y2="23"/>
          <line x1="8" y1="23" x2="16" y2="23"/>
        </svg>
      </button>

      <button className="button-primary" onClick={handleSend} disabled={disabled}>
        {language === 'zh-CN' ? '发送' : 'Send'}
      </button>

      {showEmotion && createPortal(
        <div
          className="emotion-pop"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            bottom: emotionBtnRef.current ? (window.innerHeight - emotionBtnRef.current.getBoundingClientRect().top + 4) + 'px' : '100%',
            left: emotionBtnRef.current ? Math.max(0, emotionBtnRef.current.getBoundingClientRect().right - 260) + 'px' : '0',
            width: 260,
            height: 340,
          }}
        >
          {/* 上方：表情网格*/}
          <div style={{ flex: 1, overflowY: 'auto', marginBottom: 8 }}>
            {stickerTab === 'emoji' ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {stickerLibrary.map((s) => (
                  <button
                    key={s.id}
                    title={s.label}
                    onClick={() => {
                      setImagePreviews(prev => [...prev, `sticker:${s.id}:${s.emoji}`]);
                      setShowEmotion(false);
                    }}
                    style={{
                      width: 42, height: 42, fontSize: 24, lineHeight: 1,
                      border: 'none', background: s.bg + '40', borderRadius: 8,
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    {s.emoji}
                  </button>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {userStickers.map((s) => (
                  <button
                    key={s.id}
                    title={s.aiTag}
                    onClick={() => {
                      setImagePreviews(prev => [...prev, s.imageUrl]);
                      setShowEmotion(false);
                    }}
                    style={{
                      width: 48, height: 48, fontSize: 14, lineHeight: 1,
                      border: '1px solid var(--color-border)', background: 'var(--color-surface)',
                      borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      overflow: 'hidden', padding: 0,
                    }}
                  >
                    <img src={s.imageUrl} alt={s.aiTag} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
                {onAddUserSticker && (
                  <button
                    title={language === 'zh-CN' ? '添加表情' : 'Add Sticker'}
                    onClick={() => stickerAddRef.current?.click()}
                    style={{
                      width: 48, height: 48, fontSize: 22, lineHeight: 1,
                      border: '1px dashed var(--color-border)', background: 'transparent',
                      borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'var(--color-subtext)',
                    }}
                  >
                    +
                  </button>
                )}
              </div>
            )}
          </div>
          {/* 下方：类别切换*/}
          <div style={{ display: 'flex', gap: 6, borderTop: '1px solid var(--color-border)', paddingTop: 8 }}>
            <button
              onClick={() => setStickerTab('emoji')}
              style={{
                flex: 1, padding: '6px 0', fontSize: 13, fontWeight: 600,
                border: 'none', borderRadius: 6, cursor: 'pointer',
                background: stickerTab === 'emoji' ? 'var(--color-primary, #6366F1)20' : 'transparent',
                color: stickerTab === 'emoji' ? 'var(--color-primary, #6366F1)' : 'var(--color-subtext)',
              }}
            >
              😀 Emoji
            </button>
            <button
              onClick={() => setStickerTab('favorites')}
              style={{
                flex: 1, padding: '6px 0', fontSize: 13, fontWeight: 600,
                border: 'none', borderRadius: 6, cursor: 'pointer',
                background: stickerTab === 'favorites' ? 'var(--color-primary, #6366F1)20' : 'transparent',
                color: stickerTab === 'favorites' ? 'var(--color-primary, #6366F1)' : 'var(--color-subtext)',
              }}
            >
              ❤️ {language === 'zh-CN' ? '喜欢的表情' : 'Favorites'}
            </button>
          </div>
        </div>,
        document.body
      )}
      {/* 隐藏的图片上传input */}
      {onAddUserSticker && (
        <input
          ref={stickerAddRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              const base64 = reader.result as string;
              onAddUserSticker(base64);
            };
            reader.readAsDataURL(file);
            e.target.value = '';
          }}
        />
      )}
      </div>
    </div>

    {lightboxSrc && (
      <div
        onClick={() => setLightboxSrc(null)}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(0,0,0,0.85)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <img
          src={lightboxSrc}
          alt="Preview"
          style={{
            maxWidth: '90vw',
            maxHeight: '90vh',
            borderRadius: 8,
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          }}
        />
        <button
          onClick={() => setLightboxSrc(null)}
          style={{
            position: 'absolute',
            top: 20,
            right: 24,
            background: 'rgba(255,255,255,0.2)',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: 36,
            height: 36,
            cursor: 'pointer',
            fontSize: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ×
        </button>
      </div>
    )}
    </>
  );
}
