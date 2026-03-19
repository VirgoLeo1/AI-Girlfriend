import React, { useState } from 'react';
import { Page, Persona } from '../types';
import TabBar from './TabBar';
import PersonaSettingsModal from './PersonaSettingsModal';
import { AvatarEmojiPicker } from './EmojiPicker';
import { COLORS } from '../store/presets';

interface Props {
  personas: Persona[];
  activeId: string;
  onSelect: (id: string) => void;
  onSwitchPage: (p: Page) => void;
  onCreatePersona: (data: { name: string; emoji: string; desc: string; color: string; systemPrompt?: string }) => void;
  onUpdatePersona: (id: string, data: Partial<Persona>) => void;
  onDeletePersona: (id: string) => void;
  activePage: Page;
}

export default function AffinityPage({ personas, activeId, onSelect, onSwitchPage, onCreatePersona, onUpdatePersona, onDeletePersona, activePage }: Props) {
  const active = personas.find(p => p.id === activeId) || personas[0];
  const [expanded, setExpanded] = useState('');
  const [editPersona, setEditPersona] = useState<Persona | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState('😊');
  const [newDesc, setNewDesc] = useState('');
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newPrompt, setNewPrompt] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [longPressId, setLongPressId] = useState<string | null>(null);
  let longPressTimer: any = null;

  const getLevel = (affinity: number) => {
    if (affinity >= 85) return '热恋 ❤️‍🔥';
    if (affinity >= 70) return '喜欢 🥰';
    if (affinity >= 55) return '心动 💓';
    if (affinity >= 40) return '熟悉 😊';
    if (affinity >= 20) return '认识 👋';
    return '陌生人';
  };

  const handleCreate = () => {
    if (!newName.trim()) return;
    onCreatePersona({ name: newName.trim(), emoji: newEmoji, desc: newDesc.trim() || '新伙伴', color: newColor, systemPrompt: newPrompt || undefined });
    setNewName(''); setNewEmoji('😊'); setNewDesc(''); setNewColor(COLORS[0]); setNewPrompt('');
    setShowCreate(false);
  };

  const handleLongPress = (id: string) => {
    longPressTimer = setTimeout(() => setLongPressId(id), 600);
  };

  const handleLongPressEnd = () => {
    clearTimeout(longPressTimer);
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.title}>💕 关系</h1>
        <p style={s.sub}>与每个人格卡的羁绊</p>
      </div>
      <div style={s.body}>
        {/* Active persona */}
        {active && (
          <>
            <div style={s.sectionTitle}>当前伴侣</div>
            <div style={s.activeCard} onClick={() => setExpanded(expanded === active.id ? '' : active.id)}>
              <div style={s.activeTop}>
                <div style={{ ...s.activeAvatar, background: active.color }}>{active.emoji}</div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={s.activeName}>{active.name}</div>
                  <div style={s.activeLevel}>{getLevel(active.affinity)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={s.activePercent}>{active.affinity}%</div>
                  <div style={s.activePercentLabel}>亲密度</div>
                </div>
              </div>
              <div style={s.barOuter}>
                <div style={{ ...s.barInner, width: `${active.affinity}%` }} />
              </div>
              {expanded === active.id && (
                <div style={s.expandedInfo}>
                  <div style={s.expRow}><span style={s.expLabel}>描述</span><span>{active.desc}</span></div>
                  <div style={s.expRow}><span style={s.expLabel}>创建时间</span><span>{new Date(active.createdAt).toLocaleDateString()}</span></div>
                  <div style={s.expRow}><span style={s.expLabel}>消息数</span><span>{active.messages.length}</span></div>
                  <div style={s.expRow}><span style={s.expLabel}>状态</span><span>{getLevel(active.affinity)}</span></div>
                  <div style={s.editBtn} onClick={e => { e.stopPropagation(); setEditPersona(active); }}>✏️ 编辑人格</div>
                </div>
              )}
            </div>
          </>
        )}

        <div style={s.sectionTitle}>所有人格卡</div>
        {personas.filter(p => p.id !== activeId).map(p => (
          <div
            key={p.id}
            style={s.personaItem}
            onClick={() => onSelect(p.id)}
            onTouchStart={() => handleLongPress(p.id)}
            onTouchEnd={handleLongPressEnd}
            onContextMenu={e => { e.preventDefault(); setLongPressId(p.id); }}
          >
            <div style={{ ...s.personaAvatar, background: p.color }}>{p.emoji}</div>
            <div style={s.personaInfo}>
              <div style={s.personaName}>{p.name}</div>
              <div style={s.personaDesc}>{p.desc}</div>
              <div style={s.personaBarOuter}>
                <div style={{ ...s.personaBarInner, width: `${p.affinity}%` }} />
              </div>
            </div>
            <div style={s.personaLevel}>
              <div style={s.personaLevelText}>{getLevel(p.affinity).split(' ')[0]}</div>
              <div style={s.personaLevelPct}>{p.affinity}%</div>
            </div>
          </div>
        ))}

        <div style={s.addItem} onClick={() => setShowCreate(true)}>
          <div style={s.addIcon}>+</div>
          <div>
            <div style={{ fontSize: 14, color: '#6E6E73' }}>创建新人格卡</div>
            <div style={{ fontSize: 12, color: '#AEAEB2' }}>自定义你的专属伴侣</div>
          </div>
        </div>
      </div>

      {/* Long press context menu */}
      {longPressId && (
        <div style={s.overlay} onClick={() => setLongPressId(null)}>
          <div style={s.contextMenu} onClick={e => e.stopPropagation()}>
            <div style={s.contextItem} onClick={() => { setEditPersona(personas.find(p => p.id === longPressId)!); setLongPressId(null); }}>
              ✏️ 编辑
            </div>
            <div style={{ ...s.contextItem, color: '#FF3B30' }} onClick={() => {
              if (confirm('确定删除这个人格吗？')) onDeletePersona(longPressId);
              setLongPressId(null);
            }}>
              🗑️ 删除
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editPersona && (
        <PersonaSettingsModal persona={editPersona} onSave={data => onUpdatePersona(editPersona.id, data)} onClose={() => setEditPersona(null)} />
      )}

      {/* Create modal */}
      {showCreate && (
        <div style={s.overlay} onClick={() => setShowCreate(false)}>
          <div style={s.createModal} onClick={e => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <div style={s.cancelBtn} onClick={() => setShowCreate(false)}>取消</div>
              <div style={s.modalTitle}>创建新人格</div>
              <div style={s.saveBtn} onClick={handleCreate}>创建</div>
            </div>
            <div style={s.modalBody}>
              <div style={s.avatarRow}>
                <div style={{ ...s.createAvatar, background: newColor }} onClick={() => setShowEmojiPicker(true)}>
                  {newEmoji}
                </div>
                <div style={s.avatarHint}>点击选择头像</div>
              </div>
              <div style={s.field}>
                <div style={s.fieldLabel}>名字</div>
                <input style={s.fieldInput} value={newName} onChange={e => setNewName(e.target.value)} placeholder="输入名字" />
              </div>
              <div style={s.field}>
                <div style={s.fieldLabel}>描述</div>
                <input style={s.fieldInput} value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="一句话描述" />
              </div>
              <div style={s.field}>
                <div style={s.fieldLabel}>颜色</div>
                <div style={s.colorRow}>
                  {COLORS.map(c => (
                    <div key={c} style={{ ...s.colorBtn, background: c, ...(c === newColor ? s.colorActive : {}) }} onClick={() => setNewColor(c)}>
                      {c === newColor && <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>}
                    </div>
                  ))}
                </div>
              </div>
              <div style={s.field}>
                <div style={s.fieldLabel}>System Prompt</div>
                <textarea style={s.fieldTextarea} value={newPrompt} onChange={e => setNewPrompt(e.target.value)} placeholder="自定义人格行为指令（可选）" rows={3} />
              </div>
            </div>
            {showEmojiPicker && <AvatarEmojiPicker onSelect={setNewEmoji} onClose={() => setShowEmojiPicker(false)} />}
          </div>
        </div>
      )}

      <TabBar page={activePage} onSwitch={onSwitchPage} />
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff' },
  header: { padding: 'calc(16px + var(--safe-top)) 20px 12px', background: '#F5F5F5' },
  title: { fontSize: 22, fontWeight: 700, color: '#111' },
  sub: { fontSize: 12, color: '#6E6E73', marginTop: 2 },
  body: { flex: 1, overflowY: 'auto' as const },
  sectionTitle: { fontSize: 12, color: '#6E6E73', textTransform: 'uppercase' as const, padding: '8px 20px', marginTop: 8 },
  activeCard: { margin: '0 20px 12px', padding: 20, background: 'linear-gradient(135deg, #007AFF, #5856D6)', borderRadius: 20, color: '#fff', cursor: 'pointer' },
  activeTop: { display: 'flex', alignItems: 'center', gap: 14 },
  activeAvatar: { width: 56, height: 56, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, color: '#fff', flexShrink: 0 },
  activeName: { fontSize: 18, fontWeight: 700 },
  activeLevel: { fontSize: 13, opacity: 0.85, marginTop: 2 },
  activePercent: { fontSize: 24, fontWeight: 700 },
  activePercentLabel: { fontSize: 10, opacity: 0.7 },
  barOuter: { height: 5, background: 'rgba(255,255,255,0.3)', borderRadius: 3, marginTop: 14, overflow: 'hidden' },
  barInner: { height: '100%', background: '#fff', borderRadius: 3, transition: 'width 0.5s' },
  expandedInfo: { marginTop: 16, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.2)' },
  expRow: { display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '3px 0' },
  expLabel: { opacity: 0.7 },
  editBtn: { marginTop: 10, padding: '8px 16px', background: 'rgba(255,255,255,0.2)', borderRadius: 10, textAlign: 'center' as const, fontSize: 14, cursor: 'pointer' },
  personaItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', cursor: 'pointer' },
  personaAvatar: { width: 48, height: 48, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#fff', flexShrink: 0 },
  personaInfo: { flex: 1, minWidth: 0 },
  personaName: { fontSize: 15, fontWeight: 600, color: '#111' },
  personaDesc: { fontSize: 11, color: '#6E6E73', marginTop: 1 },
  personaBarOuter: { height: 4, background: '#E5E5EA', borderRadius: 2, marginTop: 6, overflow: 'hidden' },
  personaBarInner: { height: '100%', background: 'linear-gradient(90deg, #007AFF, #5856D6)', borderRadius: 2 },
  personaLevel: { textAlign: 'right', flexShrink: 0 },
  personaLevelText: { fontSize: 14, fontWeight: 600, color: '#007AFF' },
  personaLevelPct: { fontSize: 10, color: '#6E6E73' },
  addItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px 80px', cursor: 'pointer' },
  addIcon: { width: 48, height: 48, borderRadius: '50%', border: '2px dashed #E5E5EA', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#AEAEB2' },
  overlay: { position: 'fixed' as const, top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 16 },
  contextMenu: { background: '#fff', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.15)', minWidth: 160, overflow: 'hidden' },
  contextItem: { padding: '12px 16px', fontSize: 15, cursor: 'pointer', borderBottom: '0.5px solid #E5E5EA', color: '#111' },
  createModal: { background: '#fff', borderRadius: 20, width: '100%', maxWidth: 400, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderBottom: '0.5px solid #E5E5EA' },
  cancelBtn: { fontSize: 15, color: '#6E6E73', cursor: 'pointer' },
  modalTitle: { fontSize: 17, fontWeight: 600, color: '#111' },
  saveBtn: { fontSize: 15, color: '#007AFF', fontWeight: 600, cursor: 'pointer' },
  modalBody: { flex: 1, overflowY: 'auto' as const, padding: 16 },
  avatarRow: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginBottom: 16 },
  createAvatar: { width: 64, height: 64, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, cursor: 'pointer', color: '#fff' },
  avatarHint: { fontSize: 12, color: '#6E6E73' },
  field: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, color: '#6E6E73', marginBottom: 8, fontWeight: 500 },
  fieldInput: { width: '100%', padding: '10px 14px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 15, color: '#111', outline: 'none', boxSizing: 'border-box' as const },
  fieldTextarea: { width: '100%', padding: '10px 14px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 14, color: '#111', outline: 'none', resize: 'vertical' as const, boxSizing: 'border-box' as const, lineHeight: 1.5 },
  colorRow: { display: 'flex', gap: 10 },
  colorBtn: { width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '3px solid transparent' },
  colorActive: { border: '3px solid #111' },
};
