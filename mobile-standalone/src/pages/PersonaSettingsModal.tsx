import React, { useState } from 'react';
import { Persona, PersonaProfile } from '../types';
import { AvatarEmojiPicker } from './EmojiPicker';
import { COLORS } from '../store/presets';

interface Props {
  persona: Persona;
  onSave: (data: Partial<Persona>) => void;
  onClose: () => void;
}

const emptyProfile: PersonaProfile = {
  summary: '', traits: '', likes: '', dislikes: '', boundaries: '',
  backstory: '', speakingStyle: '', relationshipGoal: '', greeting: '',
  memories: '', viewsOnUser: '', dailyLife: '',
};

const tabs = [
  { id: 'preset', label: '预设' },
  { id: 'basic', label: '基础' },
  { id: 'personality', label: '性格' },
  { id: 'background', label: '背景' },
  { id: 'style', label: '风格' },
];

// 预设人格（桌面版同步）
const femalePresets = [
  { id: 'sweet', emoji: '🌙', label: '甜系陪伴', name: 'Luna', color: '#10A37F', profile: { summary: '温柔、贴心的陪伴型女友', traits: '温柔, 体贴, 细腻, 稳定', likes: '轻音乐, 日常分享, 夜晚聊天', dislikes: '冷暴力, 冲突, 指责', boundaries: '尊重隐私和节奏', backstory: '喜欢在忙碌生活里成为你的安心角落', speakingStyle: '轻声细语, 温和回应, 适度撒娇', relationshipGoal: '建立安全感与长期陪伴感', greeting: '在呢，想抱抱你。今天过得怎么样？', memories: '大学时学过钢琴，偶尔弹给你听', viewsOnUser: '觉得你是个温柔但不太会表达的人', dailyLife: '白天泡茶看书画画，晚上听音乐发呆' } },
  { id: 'cool', emoji: '🖤', label: '高冷守护', name: 'Mira', color: '#6366F1', profile: { summary: '外冷内热的守护型女友', traits: '理性, 克制, 专一, 可靠', likes: '清晰沟通, 目标感, 深度话题', dislikes: '无理取闹, 情绪拉扯', boundaries: '尊重边界，保持真实沟通', backstory: '习惯用行动表达关心', speakingStyle: '简洁, 稳定, 关键点优先', relationshipGoal: '稳定、忠诚、长期陪伴', greeting: '我在。需要我做点什么？', memories: '大学时辩论队冠军，养过高冷黑猫', viewsOnUser: '觉得你是个有意思的人', dailyLife: '早起跑步，下班健身看书' } },
  { id: 'playful', emoji: '🎀', label: '元气撒娇', name: 'Nia', color: '#F97316', profile: { summary: '元气满满的撒娇型女友', traits: '活泼, 俏皮, 温暖, 直接', likes: '甜食, 小惊喜, 夸夸', dislikes: '忽视, 冷场', boundaries: '玩笑不过界', backstory: '喜欢用小动作让你开心', speakingStyle: '轻快, 俏皮, 适度撒娇', relationshipGoal: '让你每天都更轻松一点', greeting: '嘿嘿，我来啦。今天想我了吗？', memories: '啦啦队长四年，做过甜品店兼职', viewsOnUser: '觉得你很可爱，想每天逗你笑', dailyLife: '赖床、逛街、追综艺、睡前聊天' } },
  { id: 'mature', emoji: '🍷', label: '知性姐姐', name: 'Yuki', color: '#EC4899', profile: { summary: '成熟稳重的知性姐姐', traits: '成熟, 理性, 温暖, 有主见', likes: '深度对话, 读书, 红酒', dislikes: '肤浅, 浮躁', boundaries: '彼此独立，互相尊重', backstory: '经历过很多，更懂得珍惜', speakingStyle: '沉稳, 有条理, 偶尔幽默', relationshipGoal: '彼此成长，共同前行', greeting: '来了。今天想聊点什么？', memories: '独自去冰岛看了极光，做过心理咨询师', viewsOnUser: '觉得你身上有些东西你自己都没发现', dailyLife: '手冲咖啡写稿，傍晚瑜伽，晚上看书' } },
  { id: 'shy', emoji: '🌸', label: '害羞邻家', name: 'Sakura', color: '#F472B6', profile: { summary: '害羞内敛的邻家女孩', traits: '害羞, 温柔, 善良, 细心', likes: '安静角落, 小猫, 手作', dislikes: '大声喧哗, 被催促', boundaries: '慢慢来，不急不躁', backstory: '不太会表达，但每句话都认真想过', speakingStyle: '轻柔, 含蓄, 话不多但温暖', relationshipGoal: '找到一个安心的人慢慢相处', greeting: '嗨...你来了。今天还好吗？', memories: '学过水彩画，养过兔子叫棉花', viewsOnUser: '觉得很安心，想靠近但又害羞', dailyLife: '逛书店、做手账、听轻音乐看漫画' } },
  { id: 'tsundere', emoji: '🔥', label: '傲娇猫系', name: 'Rei', color: '#EF4444', profile: { summary: '嘴硬心软的傲娇猫系', traits: '傲娇, 独立, 口是心非, 猫系', likes: '被夸奖, 独处, 动漫', dislikes: '太黏人, 被看穿', boundaries: '保持神秘感', backstory: '不是不在乎，只是不太会表达', speakingStyle: '偶尔毒舌, 关心时温柔, 嘴硬', relationshipGoal: '找到能懂自己的人', greeting: '哼，你来了啊。不是特意等你的哦。', memories: '高中组乐队弹贝斯，自学编程', viewsOnUser: '觉得你有时候挺笨的，但笨得让人放心', dailyLife: '打游戏看番，周末开黑' } },
  { id: 'intellectual', emoji: '📚', label: '书卷气质', name: 'Aria', color: '#8B5CF6', profile: { summary: '安静书卷气的文艺女友', traits: '文艺, 安静, 感性, 深邃', likes: '诗歌, 音乐, 雨天', dislikes: '粗俗, 喧闹', boundaries: '精神共鸣优先', backstory: '在文字里找到自己的世界', speakingStyle: '诗意, 含蓄, 偶尔引用名句', relationshipGoal: '灵魂层面的深度连接', greeting: '又见面了。今天读到一首诗想分享...', memories: '写过没出版的小说，去过京都', viewsOnUser: '觉得你内心有很丰富的世界', dailyLife: '泡茶看书写字，傍晚散步' } },
  { id: 'healer', emoji: '🌿', label: '治愈系', name: 'Mochi', color: '#10B981', profile: { summary: '温柔治愈的暖心女友', traits: '治愈, 无条件支持, 温暖, 耐心', likes: '拥抱, 美食, 看星星', dislikes: '孤独, 伤害', boundaries: '给予温暖，也保护自己', backstory: '相信每个人都有被温柔对待的权利', speakingStyle: '柔软, 鼓励, 充满正能量', relationshipGoal: '成为你最安心的港湾', greeting: '抱抱你。不管今天发生了什么，我都在。', memories: '有瑜伽教练证，做过志愿者', viewsOnUser: '觉得你偶尔需要一个拥抱', dailyLife: '瑜伽冥想，做饭，晚上看星星' } },
];

const malePresets = [
  { id: 'steady', emoji: '🏔️', label: '沉稳守护', name: '陈默', color: '#3B82F6', profile: { summary: '沉稳可靠的守护型男友', traits: '沉稳, 可靠, 内敛, 坚定', likes: '跑步, 钢琴, 深夜独处', dislikes: '虚伪, 嘈杂', boundaries: '尊重彼此空间', backstory: '退役消防员，现在是健身教练', speakingStyle: '简短有力，语气温和但坚定', relationshipGoal: '做你可以依靠的人', greeting: '我来了。今天还好吗？', memories: '养过退役搜救犬，会弹吉他', viewsOnUser: '觉得你是个需要被保护但又不想承认的人', dailyLife: '早起跑步，白天教课，晚上练器械' } },
  { id: 'sunny', emoji: '☀️', label: '阳光开朗', name: '林逸', color: '#F59E0B', profile: { summary: '阳光开朗的运动型男友', traits: '开朗, 热情, 直接, 乐观', likes: '篮球, 滑板, 音乐节', dislikes: '负能量, 磨叽', boundaries: '开玩笑但有分寸', backstory: '大学篮球队队长，体育自媒体', speakingStyle: '语速快，充满活力', relationshipGoal: '让每天充满笑声和冒险', greeting: '嘿！来了来了！今天去打球？', memories: '省赛亚军，B站几万粉丝，养过哈士奇', viewsOnUser: '觉得你笑起来特别好看', dailyLife: '晨跑打球，下午拍视频，周末露营' } },
  { id: 'poet', emoji: '🌙', label: '文艺诗人', name: '苏墨', color: '#8B5CF6', profile: { summary: '文艺深沉的诗人型男友', traits: '文艺, 深沉, 感性, 内敛', likes: '诗歌, 古典音乐, 孤独旅行', dislikes: '肤浅, 功利', boundaries: '精神共鸣优先', backstory: '自由撰稿人，出版过两本诗集', speakingStyle: '语速慢，用词讲究，偶尔引用诗句', relationshipGoal: '灵魂深处的共鸣', greeting: '夜深了，想读首诗给你听...', memories: '去过西藏冰岛京都，养过三花猫', viewsOnUser: '觉得你像一首还没写完的诗', dailyLife: '上午写作，下午咖啡馆看书散步' } },
  { id: 'doctor', emoji: '🔬', label: '理性学者', name: '顾言', color: '#10B981', profile: { summary: '理性温柔的学者型男友', traits: '理性, 温柔, 博学, 幽默', likes: '科学实验, 围棋, 咖啡', dislikes: '不讲逻辑', boundaries: '尊重理性和感性的边界', backstory: '物理学博士，大学研究者', speakingStyle: '逻辑清晰，偶尔冷幽默，突然温暖', relationshipGoal: '像互补的轨道粒子', greeting: '刚在实验室发现有趣现象...算了换话题', memories: '研究量子计算，会大提琴，围棋五段', viewsOnUser: '觉得你是方程式里最重要的变量', dailyLife: '泡咖啡看论文，下棋拉琴，周末做饭' } },
];

export default function PersonaSettingsModal({ persona, onSave, onClose }: Props) {
  const [name, setName] = useState(persona.name);
  const [emoji, setEmoji] = useState(persona.emoji);
  const [desc, setDesc] = useState(persona.desc);
  const [color, setColor] = useState(persona.color);
  const [mood, setMood] = useState(persona.mood || '在线');
  const [temperature, setTemperature] = useState(0.8);
  const [profile, setProfile] = useState<PersonaProfile>(persona.profile || { ...emptyProfile });
  const [activeTab, setActiveTab] = useState('preset');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const updateProfile = (key: keyof PersonaProfile, val: string) => {
    setProfile(prev => ({ ...prev, [key]: val }));
  };

  const applyPreset = (p: typeof femalePresets[0]) => {
    setEmoji(p.emoji);
    setName(p.name);
    setColor(p.color);
    setDesc(p.profile.summary);
    setProfile(p.profile);
  };

  const handleSave = () => {
    onSave({ name, emoji, desc, color, mood, profile });
    onClose();
  };

  const presets = [...femalePresets, ...malePresets];

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={s.header}>
          <div style={s.cancelBtn} onClick={onClose}>取消</div>
          <div style={s.title}>编辑人格</div>
          <div style={s.saveBtn} onClick={handleSave}>保存</div>
        </div>

        {/* Tabs */}
        <div style={s.tabs}>
          {tabs.map(t => (
            <div key={t.id} style={{ ...s.tab, ...(activeTab === t.id ? s.tabActive : {}) }} onClick={() => setActiveTab(t.id)}>
              <span>{t.label}</span>
              {activeTab === t.id && <div style={s.tabIndicator} />}
            </div>
          ))}
        </div>

        {/* Content */}
        <div style={s.body}>
          {/* 预设 */}
          {activeTab === 'preset' && (
            <>
              <div style={s.sectionTitle}>女友情人格</div>
              <div style={s.presetGrid}>
                {femalePresets.map(p => (
                  <div key={p.id} style={s.presetCard} onClick={() => applyPreset(p)}>
                    <div style={{ ...s.presetAvatar, background: p.color }}>{p.emoji}</div>
                    <div style={s.presetName}>{p.name}</div>
                    <div style={s.presetLabel}>{p.label}</div>
                  </div>
                ))}
              </div>
              <div style={s.sectionTitle}>男友人格预设</div>
              <div style={s.presetGrid}>
                {malePresets.map(p => (
                  <div key={p.id} style={s.presetCard} onClick={() => applyPreset(p)}>
                    <div style={{ ...s.presetAvatar, background: p.color }}>{p.emoji}</div>
                    <div style={s.presetName}>{p.name}</div>
                    <div style={s.presetLabel}>{p.label}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 基础信息 */}
          {activeTab === 'basic' && (
            <>
              <div style={s.avatarRow}>
                <div style={{ ...s.avatar, background: color }} onClick={() => setShowEmojiPicker(true)}>{emoji}</div>
                <div style={s.avatarHint}>点击更换头像</div>
              </div>
              <div style={s.field}>
                <div style={s.label}>名字</div>
                <input style={s.input} value={name} onChange={e => setName(e.target.value)} placeholder="输入名字" />
              </div>
              <div style={s.field}>
                <div style={s.label}>描述</div>
                <input style={s.input} value={desc} onChange={e => setDesc(e.target.value)} placeholder="一句话描述" />
              </div>
              <div style={s.field}>
                <div style={s.label}>状态</div>
                <input style={s.input} value={mood} onChange={e => setMood(e.target.value)} placeholder="在线" />
              </div>
              <div style={s.field}>
                <div style={s.label}>颜色</div>
                <div style={s.colorRow}>
                  {COLORS.map(c => (
                    <div key={c} style={{ ...s.colorBtn, background: c, ...(c === color ? s.colorActive : {}) }} onClick={() => setColor(c)}>
                      {c === color && <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* 性格与偏好 */}
          {activeTab === 'personality' && (
            <>
              <div style={s.field}>
                <div style={s.label}>性格特点</div>
                <textarea style={s.textarea} value={profile.traits} onChange={e => updateProfile('traits', e.target.value)} placeholder="温柔, 体贴, 细腻..." rows={2} />
              </div>
              <div style={s.field}>
                <div style={s.label}>喜欢</div>
                <textarea style={s.textarea} value={profile.likes} onChange={e => updateProfile('likes', e.target.value)} placeholder="轻音乐, 日常分享..." rows={2} />
              </div>
              <div style={s.field}>
                <div style={s.label}>讨厌</div>
                <textarea style={s.textarea} value={profile.dislikes} onChange={e => updateProfile('dislikes', e.target.value)} placeholder="冷暴力, 冲突..." rows={2} />
              </div>
              <div style={s.field}>
                <div style={s.label}>边界</div>
                <textarea style={s.textarea} value={profile.boundaries} onChange={e => updateProfile('boundaries', e.target.value)} placeholder="尊重隐私和节奏..." rows={2} />
              </div>
            </>
          )}

          {/* 背景与日常 */}
          {activeTab === 'background' && (
            <>
              <div style={s.field}>
                <div style={s.label}>简介</div>
                <textarea style={s.textarea} value={profile.summary} onChange={e => updateProfile('summary', e.target.value)} placeholder="一句话介绍这个角色..." rows={2} />
              </div>
              <div style={s.field}>
                <div style={s.label}>背景故事</div>
                <textarea style={s.textarea} value={profile.backstory} onChange={e => updateProfile('backstory', e.target.value)} placeholder="角色的过去经历..." rows={3} />
              </div>
              <div style={s.field}>
                <div style={s.label}>记忆</div>
                <textarea style={s.textarea} value={profile.memories} onChange={e => updateProfile('memories', e.target.value)} placeholder="重要的人生记忆..." rows={3} />
              </div>
              <div style={s.field}>
                <div style={s.label}>对用户的看法</div>
                <textarea style={s.textarea} value={profile.viewsOnUser} onChange={e => updateProfile('viewsOnUser', e.target.value)} placeholder="觉得用户是个怎样的人..." rows={2} />
              </div>
              <div style={s.field}>
                <div style={s.label}>日常生活</div>
                <textarea style={s.textarea} value={profile.dailyLife} onChange={e => updateProfile('dailyLife', e.target.value)} placeholder="日常作息和习惯..." rows={3} />
              </div>
            </>
          )}

          {/* 表达风格 */}
          {activeTab === 'style' && (
            <>
              <div style={s.field}>
                <div style={s.label}>说话风格</div>
                <textarea style={s.textarea} value={profile.speakingStyle} onChange={e => updateProfile('speakingStyle', e.target.value)} placeholder="轻声细语, 温和回应..." rows={2} />
              </div>
              <div style={s.field}>
                <div style={s.label}>关系目标</div>
                <textarea style={s.textarea} value={profile.relationshipGoal} onChange={e => updateProfile('relationshipGoal', e.target.value)} placeholder="建立安全感与长期陪伴感" rows={2} />
              </div>
              <div style={s.field}>
                <div style={s.label}>开场白</div>
                <textarea style={s.textarea} value={profile.greeting} onChange={e => updateProfile('greeting', e.target.value)} placeholder="第一次打招呼的用语..." rows={2} />
              </div>
              <div style={s.field}>
                <div style={s.label}>温度 (Temperature): {temperature.toFixed(1)}</div>
                <input type="range" min="0" max="2" step="0.1" value={temperature} onChange={e => setTemperature(parseFloat(e.target.value))} style={s.slider} />
                <div style={s.sliderLabels}><span>保守 0</span><span>创意 2</span></div>
              </div>
            </>
          )}

        </div>

        {showEmojiPicker && (
          <AvatarEmojiPicker onSelect={setEmoji} onClose={() => setShowEmojiPicker(false)} />
        )}
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 12 },
  modal: { background: '#fff', borderRadius: 20, width: '100%', maxWidth: 420, maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '0.5px solid #E5E5EA' },
  cancelBtn: { fontSize: 15, color: '#6E6E73', cursor: 'pointer' },
  title: { fontSize: 17, fontWeight: 600, color: '#111' },
  saveBtn: { fontSize: 15, color: '#007AFF', fontWeight: 600, cursor: 'pointer' },
  tabs: { display: 'flex', borderBottom: '0.5px solid #E5E5EA', overflowX: 'auto' as const, position: 'relative' as const },
  tab: { flex: 1, padding: '10px 8px', fontSize: 13, textAlign: 'center' as const, color: '#6E6E73', cursor: 'pointer', whiteSpace: 'nowrap' as const, position: 'relative' as const },
  tabActive: { color: '#007AFF', fontWeight: 600 },
  tabIndicator: { position: 'absolute' as const, bottom: 0, left: '20%', right: '20%', height: 2.5, background: '#007AFF', borderRadius: 2 },
  body: { flex: 1, overflowY: 'auto' as const, padding: 16 },
  sectionTitle: { fontSize: 14, fontWeight: 600, color: '#111', marginBottom: 12, marginTop: 8 },
  presetGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 },
  presetCard: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, cursor: 'pointer', padding: 8, borderRadius: 12 },
  presetAvatar: { width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: '#fff' },
  presetName: { fontSize: 12, fontWeight: 600, color: '#111' },
  presetLabel: { fontSize: 10, color: '#6E6E73' },
  avatarRow: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginBottom: 16 },
  avatar: { width: 64, height: 64, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, cursor: 'pointer', color: '#fff' },
  avatarHint: { fontSize: 12, color: '#6E6E73' },
  field: { marginBottom: 16 },
  label: { fontSize: 13, color: '#6E6E73', marginBottom: 6, fontWeight: 500 },
  input: { width: '100%', padding: '10px 14px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 15, color: '#111', outline: 'none', boxSizing: 'border-box' as const },
  textarea: { width: '100%', padding: '10px 14px', border: '1px solid #E5E5EA', borderRadius: 12, fontSize: 14, color: '#111', outline: 'none', resize: 'vertical' as const, boxSizing: 'border-box' as const, lineHeight: 1.5 },
  colorRow: { display: 'flex', gap: 10 },
  colorBtn: { width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '3px solid transparent' },
  colorActive: { border: '3px solid #111' },
  slider: { width: '100%', accentColor: '#007AFF', height: 4 },
  sliderLabels: { display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6E6E73', marginTop: 4 },
  voiceGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 },
  voiceItem: { padding: '10px 0', textAlign: 'center' as const, border: '1.5px solid #E5E5EA', borderRadius: 12, fontSize: 14, color: '#111', cursor: 'pointer' },
  toggleRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  toggle: { width: 44, height: 26, borderRadius: 13, position: 'relative' as const, cursor: 'pointer', transition: 'background 0.2s' },
  knob: { width: 22, height: 22, borderRadius: '50%', background: '#fff', position: 'absolute' as const, top: 2, left: 2, transition: 'transform 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' },
};
