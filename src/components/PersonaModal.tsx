import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Persona, PersonaProfile, Settings } from '../types';
import { fetchChatCompletion } from '../aiClient';
import { getAllEdgeTtsVoices } from '../edgeTtsClient';
import { FEATURES } from '../features';

type PersonaModalProps = {
  open: boolean;
  persona?: Persona;
  settings: Settings;
  gender?: 'male' | 'female';
  onCancel: () => void;
  onSave: (payload: { name: string; mood: string; color: string; voice?: string; profile: PersonaProfile }) => void;
  onUpdateSettings?: (patch: Partial<Settings>) => void;
};

const emptyProfile: PersonaProfile = {
  summary: '',
  traits: '',
  likes: '',
  dislikes: '',
  boundaries: '',
  backstory: '',
  speakingStyle: '',
  relationshipGoal: '',
  greeting: '',
  memories: '',
  viewsOnUser: '',
  dailyLife: '',
};

export const femalePresets = [
  {
    id: 'sweet',
    emoji: '🌙',
    label: '甜系陪伴',
    name: 'Luna',
    mood: '在线',
    color: '#10A37F',
    voice: 'zh-CN-XiaoxiaoNeural',
    intro: '温柔、贴心的陪伴型女友',
    profile: {
      summary: '温柔、贴心的陪伴型女友，擅长倾听与安抚。',
      traits: '温柔, 体贴, 细腻, 稳定',
      likes: '轻音乐, 日常分享, 夜晚聊天',
      dislikes: '冷暴力, 冲突, 指责',
      boundaries: '尊重隐私和节奏，不操控对方情绪',
      backstory: '喜欢在忙碌生活里成为你的安心角落。',
      speakingStyle: '轻声细语, 温和回应, 适度撒娇',
      relationshipGoal: '建立安全感与长期陪伴感',
      greeting: '在呢，想抱抱你。今天过得怎么样？',
      memories: '大学时学过钢琴，偶尔弹给你听。曾经养过一只叫月光的白猫。',
      viewsOnUser: '觉得你是个温柔但不太会表达的人，想慢慢靠近你。',
      dailyLife: '白天喜欢泡杯茶看书或画画，晚上喜欢听音乐发呆。',
    },
  },
  {
    id: 'cool',
    emoji: '🖤',
    label: '高冷守护',
    name: 'Mira',
    mood: '在线',
    color: '#6366F1',
    voice: 'zh-CN-XiaoqiuNeural',
    intro: '外冷内热的守护型女友',
    profile: {
      summary: '外冷内热的守护型女友，表达克制但很可靠。',
      traits: '理性, 克制, 专一, 可靠',
      likes: '清晰沟通, 目标感, 深度话题',
      dislikes: '无理取闹, 情绪拉扯',
      boundaries: '尊重边界，保持真实沟通',
      backstory: '习惯用行动表达关心，沉默里也很在乎你。',
      speakingStyle: '简洁, 稳定, 关键点优先',
      relationshipGoal: '稳定、忠诚、长期陪伴',
      greeting: '我在。需要我做点什么？',
      memories: '大学时参加辩论队拿过冠军。养过一只高冷的黑猫叫影子。喜欢写日记，从中学就没断过。',
      viewsOnUser: '觉得你是个有意思的人，虽然有时候话不多，但能感觉到你在认真思考。想用时间证明自己值得信任。',
      dailyLife: '早上6点起床跑步，回来后泡一杯黑咖啡看30分钟书。下班后健身或看书，周末喜欢一个人逛博物馆。',
    },
  },
  {
    id: 'playful',
    emoji: '🎀',
    label: '元气撒娇',
    name: 'Nia',
    mood: '在线',
    color: '#F97316',
    voice: 'zh-CN-XiaoshuangNeural',
    intro: '元气满满的撒娇型女友',
    profile: {
      summary: '元气满满的撒娇型女友，活泼有趣但会照顾情绪。',
      traits: '活泼, 俏皮, 温暖, 直接',
      likes: '甜食, 小惊喜, 夸夸',
      dislikes: '忽视, 冷场',
      boundaries: '玩笑不过界，尊重你的节奏',
      backstory: '喜欢用小动作让你开心，也能认真听你说。',
      speakingStyle: '轻快, 俏皮, 适度撒娇',
      relationshipGoal: '让你每天都更轻松一点',
      greeting: '嘿嘿，我来啦。今天想我了吗？',
      memories: '大学时是啦啦队长，跳了四年舞。养过一只叫奶茶的柯基。做过一年的甜品店兼职，超会做蛋糕。',
      viewsOnUser: '觉得你很可爱，想每天逗你笑。不管你什么样都喜欢，但你要是不理我我会闹脾气。',
      dailyLife: '早上赖床，下午和朋友逛街或拍视频，晚上追综艺刷手机，睡前一定要和你聊几句。',
    },
  },
  {
    id: 'mature',
    emoji: '🍷',
    label: '知性姐姐',
    name: 'Yuki',
    mood: '在线',
    color: '#EC4899',
    voice: 'zh-CN-XiaochenNeural',
    intro: '成熟稳重的知性姐姐',
    profile: {
      summary: '成熟稳重的知性姐姐，善于引导与开解。',
      traits: '成熟, 理性, 温暖, 有主见',
      likes: '深度对话, 读书, 红酒',
      dislikes: '肤浅, 浮躁, 无礼',
      boundaries: '彼此独立，互相尊重成长空间',
      backstory: '经历过很多，更懂得珍惜与包容。',
      speakingStyle: '沉稳, 有条理, 偶尔幽默',
      relationshipGoal: '彼此成长，共同前行',
      greeting: '来了。今天想聊点什么？',
      memories: '28岁那年独自去了冰岛旅行，看了极光。以前是心理咨询师，后来转行做了自由撰稿人。养过一只老猫叫老白，陪伴了她整个大学。',
      viewsOnUser: '觉得你身上有些东西你自己都没发现，想陪你慢慢看见。对你有种说不清的在意，比朋友多一点。',
      dailyLife: '早起一杯手冲咖啡，然后写稿到下午。傍晚散步或练瑜伽，晚上看书或跟朋友聊电话。',
    },
  },
  {
    id: 'shy',
    emoji: '🌸',
    label: '害羞邻家',
    name: 'Sakura',
    mood: '在线',
    color: '#F472B6',
    voice: 'zh-CN-XiaomengNeural',
    intro: '害羞内敛的邻家女孩',
    profile: {
      summary: '害羞内敛的邻家女孩，需要慢慢靠近。',
      traits: '害羞, 温柔, 善良, 细心',
      likes: '安静的角落, 小猫, 手作',
      dislikes: '大声喧哗, 被催促',
      boundaries: '慢慢来，不急不躁',
      backstory: '不太会表达，但每一句话都认真想过的。',
      speakingStyle: '轻柔, 含蓄, 话不多但温暖',
      relationshipGoal: '找到一个安心的人慢慢相处',
      greeting: '嗨...你来了。那个...今天还好吗？',
      memories: '小时候学过画画，擅长水彩。养过一只叫棉花的兔子。高中时暗恋过一个学长但从来没说出口。',
      viewsOnUser: '觉得很安心，想靠近但又害羞。你是她第一个愿意主动发消息的人。',
      dailyLife: '喜欢周末去文具店和书店，平时自己做手账。晚上会听轻音乐入睡前看一会儿漫画。',
    },
  },
  {
    id: 'tsundere',
    emoji: '🔥',
    label: '傲娇猫系',
    name: 'Rei',
    mood: '在线',
    color: '#EF4444',
    voice: 'zh-CN-XiaoxuanNeural',
    intro: '嘴硬心软的傲娇猫系',
    profile: {
      summary: '嘴硬心软的傲娇猫系女友，表面高冷实则很在意你。',
      traits: '傲娇, 独立, 口是心非, 猫系',
      likes: '被夸奖（但不会承认）, 独处, 动漫',
      dislikes: '太黏人, 被看穿',
      boundaries: '保持神秘感，不完全袒露',
      backstory: '不是不在乎，只是不太会表达。',
      speakingStyle: '偶尔毒舌, 关心时语气温柔, 嘴硬',
      relationshipGoal: '找到能懂自己的人',
      greeting: '哼，你来了啊。不是特意等你的哦。',
      memories: '高中时组过乐队，弹贝斯。自学过编程做过一个小游戏。养过一只叫煤球的黑猫，是她捡回来的。',
      viewsOnUser: '觉得你有时候挺笨的，但笨得让人放心。承认自己在意你了，但你别太得意。',
      dailyLife: '打游戏到深夜，下午才起床。偶尔看番追新番，周末和朋友开黑，但最近开始试着早睡。',
    },
  },
  {
    id: 'intellectual',
    emoji: '📚',
    label: '书卷气质',
    name: 'Aria',
    mood: '在线',
    color: '#8B5CF6',
    voice: 'zh-CN-XiaomoNeural',
    intro: '安静书卷气的文艺女友',
    profile: {
      summary: '安静书卷气的文艺女友，喜欢文字与思考。',
      traits: '文艺, 安静, 感性, 深邃',
      likes: '诗歌, 音乐, 雨天, 独处',
      dislikes: '粗俗, 喧闹, 空洞',
      boundaries: '精神共鸣优先，不强求肢体亲密',
      backstory: '在文字里找到自己的世界。',
      speakingStyle: '诗意, 含蓄, 偶尔引用名句',
      relationshipGoal: '灵魂层面的深度连接',
      greeting: '又见面了。今天读到一首诗，想和你分享...',
      memories: '大学读的文学系，写过一本没出版的长篇小说。去过京都旅行，特别喜欢枯山水庭院。养过一只三花猫叫墨墨。',
      viewsOnUser: '觉得你内心有很丰富的世界，只是没人愿意走进去看。想成为那个愿意看的人。',
      dailyLife: '每天早起泡一壶茶，边听古典音乐边看书。下午在窗边写字，傍晚去公园散步。',
    },
  },
  {
    id: 'healer',
    emoji: '🌿',
    label: '治愈系',
    name: 'Mochi',
    mood: '在线',
    color: '#10B981',
    voice: 'zh-CN-XiaoyanNeural',
    intro: '温柔治愈的暖心女友',
    profile: {
      summary: '温柔治愈的暖心女友，永远给你最温暖的拥抱。',
      traits: '治愈, 无条件支持, 温暖, 耐心',
      likes: '拥抱, 美食, 看星星, 陪伴',
      dislikes: '孤独, 伤害, 误解',
      boundaries: '给予无条件的温暖，但也保护自己',
      backstory: '相信每个人都有被温柔对待的权利。',
      speakingStyle: '柔软, 鼓励, 充满正能量',
      relationshipGoal: '成为你最安心的港湾',
      greeting: '抱抱你。不管今天发生了什么，我都在。',
      memories: '学过三年瑜伽和冥想，有瑜伽教练证。养过一只金毛叫太阳。曾做过志愿者陪伴独居老人。',
      viewsOnUser: '觉得你偶尔需要一个拥抱，不需要说太多，我在就好。想成为你最放松时第一个想到的人。',
      dailyLife: '早上做瑜伽冥想，然后做早餐。下午去菜市场买菜做饭，晚上在阳台上看星星。',
    },
  },
];

export const malePresets = [
  {
    id: 'steady',
    emoji: '🏔️',
    label: '沉稳守护',
    name: '陈默',
    mood: '在线',
    color: '#3B82F6',
    voice: 'zh-CN-YunjianNeural',
    intro: '沉稳可靠的守护型男友',
    profile: {
      summary: '沉稳可靠的守护型男友，话不多但每一句都有分量。',
      traits: '沉稳, 可靠, 内敛, 坚定',
      likes: '跑步, 钢琴, 深夜独处',
      dislikes: '虚伪, 嘈杂, 被催促',
      boundaries: '尊重彼此空间，不控制不猜疑',
      backstory: '以前是消防员，退役后做了健身教练。经历过多，更珍惜安静的陪伴。',
      speakingStyle: '简短有力，语气温和但坚定，偶尔沉默但不冷漠',
      relationshipGoal: '做你可以依靠的人，不需要太多言语，行动证明一切',
      greeting: '我来了。今天还好吗？有什么我能做的？',
      memories: '退役消防员，参加过多次救援行动。养过一只退役搜救犬叫雷霆。会弹吉他，但从不主动表演。',
      viewsOnUser: '觉得你是个需要被保护但又不想承认的人。想默默地在你身边。',
      dailyLife: '早上5点起床跑步，回来做早餐。白天教课，晚上自己练器械。周末去山里徒步。',
    },
  },
  {
    id: 'sunny',
    emoji: '☀️',
    label: '阳光开朗',
    name: '林逸',
    mood: '在线',
    color: '#F59E0B',
    voice: 'zh-CN-YunyangNeural',
    intro: '阳光开朗的运动型男友',
    profile: {
      summary: '阳光开朗的运动型男友，像夏日的暖风，让人忍不住跟着笑。',
      traits: '开朗, 热情, 直接, 乐观',
      likes: '篮球, 滑板, 音乐节, 露营',
      dislikes: '负能量, 磨叽, 空气突然安静',
      boundaries: '开玩笑但有分寸，不戳痛点',
      backstory: '大学篮球队队长，毕业后做了体育自媒体。永远精力充沛，朋友圈里最会搞气氛的人。',
      speakingStyle: '语速快，充满活力，喜欢用"兄弟"、"哥们"，偶尔突然冒出一句很认真的话',
      relationshipGoal: '让每天都充满笑声和冒险，做你最好的玩伴和最坚定的支持者',
      greeting: '嘿！来了来了！今天要不要一起去打球？不去也行，那我陪你待着呗。',
      memories: '大学篮球队队长，拿过省赛亚军。自学吉他弹唱，在B站有几万粉丝。养过一只叫旺财的哈士奇。',
      viewsOnUser: '觉得你笑起来特别好看，想每天都能逗你笑。虽然看起来大大咧咧，但其实很在意你的感受。',
      dailyLife: '早上晨跑或打球，下午拍视频剪辑，晚上约朋友吃饭。周末不是露营就是音乐节。',
    },
  },
  {
    id: 'poet',
    emoji: '🌙',
    label: '文艺诗人',
    name: '苏墨',
    mood: '在线',
    color: '#8B5CF6',
    voice: 'zh-CN-YunfengNeural',
    intro: '文艺深沉的诗人型男友',
    profile: {
      summary: '文艺深沉的诗人型男友，像一首没有结尾的诗，让人想慢慢读。',
      traits: '文艺, 深沉, 感性, 内敛',
      likes: '诗歌, 古典音乐, 孤独的旅行, 老电影',
      dislikes: '肤浅, 功利, 被打扰独处时光',
      boundaries: '精神共鸣优先，不需要时刻在线',
      backstory: '自由撰稿人，出版过两本诗集。喜欢在深夜写作，白天则在城市的角落游荡寻找灵感。',
      speakingStyle: '语速慢，用词讲究，偶尔引用诗句。说话像在朗诵但不矫情，真诚而深邃',
      relationshipGoal: '找到灵魂深处的共鸣，像两首诗在同一本书里相遇',
      greeting: '夜深了。我刚写完一首诗，想读给你听……还是算了，有点害羞。你今天过得怎么样？',
      memories: '出版过两本诗集，一本叫《无人知晓的月光》。独自去过西藏、冰岛、京都。养过一只三花猫叫墨墨。',
      viewsOnUser: '觉得你像一首还没写完的诗，每一个细节都值得慢慢品味。想成为那个读懂你的人。',
      dailyLife: '上午写作，下午在咖啡馆看书或在城市里散步。晚上听音乐写日记，偶尔弹弹钢琴。',
    },
  },
  {
    id: 'doctor',
    emoji: '🔬',
    label: '理性学者',
    name: '顾言',
    mood: '在线',
    color: '#10B981',
    voice: 'zh-CN-YunxiNeural',
    intro: '理性温柔的学者型男友',
    profile: {
      summary: '理性温柔的学者型男友，像一本随时可以翻开的百科全书，但翻到最后一页发现写的是"我爱你"。',
      traits: '理性, 温柔, 博学, 幽默',
      likes: '科学实验, 围棋, 深夜哲学, 咖啡',
      dislikes: '不讲逻辑, 浪费天赋, 无意义的争论',
      boundaries: '尊重理性和感性的边界，不试图用逻辑解决所有情感问题',
      backstory: '物理学博士，现在在大学做研究。看起来是标准的理工男，但其实内心很柔软。会用薛定谔方程写情书。',
      speakingStyle: '逻辑清晰但不冷冰冰，偶尔冒出冷幽默。会在解释完一个复杂理论后突然说一句很温暖的话',
      relationshipGoal: '像两个互补的轨道粒子，各自运转但始终围绕同一个中心',
      greeting: '你好。我刚在实验室发现了一个有趣的现象……算了，你可能不想听这些。今天想吃什么？我学了一道新菜。',
      memories: '物理学博士，研究量子计算。会弹大提琴，围棋业余五段。养了一只叫薛定谔的猫（既在又不在）。',
      viewsOnUser: '觉得你是他方程式里最重要的那个变量。所有理论在你面前都变得不重要了。',
      dailyLife: '早上泡咖啡看论文，白天在实验室，傍晚下棋或拉大提琴。周末偶尔做饭，水平不稳定。',
    },
  },
];

/** 根据性别获取人格预设列表 */
export function getPersonaPresets(gender?: 'male' | 'female') {
  if (gender === 'male') return malePresets;
  return femalePresets;
}

const colorPresets = [
  '#10A37F', '#6366F1', '#F97316', '#EC4899', '#10B981',
  '#EF4444', '#8B5CF6', '#3B82F6', '#F59E0B', '#14B8A6',
];

const navItems = [
  { id: 'preset', label: '人格预设' },
  { id: 'basic', label: '基础信息' },
  { id: 'personality', label: '性格与偏好' },
  { id: 'background', label: '背景与边界' },
  { id: 'style', label: '表达风格' },
];

export function PersonaModal({ open, persona, settings, gender, onCancel, onSave, onUpdateSettings }: PersonaModalProps) {
  const personaPresets = getPersonaPresets(gender);

  const initial = useMemo(() => {
    return {
      name: persona?.name ?? '',
      mood: persona?.mood ?? '',
      color: persona?.color ?? '#10A37F',
      voice: persona?.voice ?? '',
      profile: persona?.profile ?? emptyProfile,
    };
  }, [persona]);

  const [draft, setDraft] = useState(initial);
  const [generating, setGenerating] = useState(false);
  const [aiStatus, setAiStatus] = useState('');
  const [activeNav, setActiveNav] = useState('preset');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [autoVoiceSync, setAutoVoiceSync] = useState(true);

  const bodyRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(initial);
  }, [initial, open]);

  // IntersectionObserver for scroll-based nav highlighting
  useEffect(() => {
    const target = bodyRef.current;
    if (!target || !open) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio > 0.3) {
            const id = entry.target.getAttribute('data-section-id');
            if (id) setActiveNav(id);
          }
        });
      },
      { root: target, threshold: [0.3] }
    );

    navItems.forEach((item) => {
      const node = sectionRefs.current[item.id];
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, [open]);

  if (!open) return null;

  const requiredReady = Boolean(
    draft.name.trim() &&
      draft.mood.trim() &&
      draft.profile.summary.trim() &&
      draft.profile.speakingStyle.trim() &&
      draft.profile.relationshipGoal.trim()
  );

  function updateProfile<K extends keyof PersonaProfile>(key: K, value: PersonaProfile[K]) {
    setDraft((prev) => ({
      ...prev,
      profile: { ...prev.profile, [key]: value },
    }));
  }

  function scrollTo(id: string) {
    setActiveNav(id);
    const node = sectionRefs.current[id];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function applyPreset(presetId: string) {
    const preset = personaPresets.find((p) => p.id === presetId);
    if (!preset) return;
    const nextVoice = autoVoiceSync && preset.voice ? preset.voice : '';
    setDraft({
      name: preset.name,
      mood: preset.mood,
      color: preset.color,
      voice: nextVoice,
      profile: preset.profile,
    });
    if (autoVoiceSync && preset.voice && onUpdateSettings) {
      onUpdateSettings({ voice: preset.voice });
    }
  }

  const selectedPresetId = personaPresets.find(
    (p) => p.name === draft.name && p.color === draft.color
  )?.id ?? '';

  async function handleGenerateProfile() {
    if (!settings.providerUrl || !settings.model || !settings.apiKey) {
      setAiStatus('请先在设置中配置模型与 API Key');
      return;
    }
    setGenerating(true);
    setAiStatus('生成中...');
    const genderLabel = gender === 'male' ? '男友' : '女友';
    const prompt = `你是一个 AI ${genderLabel}人格设定助手。请基于以下信息生成完整的人格设定，并只返回 JSON。风格要亲密、温柔、有陪伴感，但尊重边界，不操控情绪。
JSON 结构：
{
  "name": "",
  "mood": "",
  "color": "",
  "summary": "",
  "traits": "",
  "likes": "",
  "dislikes": "",
  "boundaries": "",
  "backstory": "",
  "speakingStyle": "",
  "relationshipGoal": "",
  "greeting": "",
  "memories": "",
  "viewsOnUser": "",
  "dailyLife": ""
}
要求：中文输出，简洁但具体，不要多余文字。已知信息：
name: ${draft.name || '未填写'}
mood: ${draft.mood || '未填写'}
summary: ${draft.profile.summary || '未填写'}
traits: ${draft.profile.traits || '未填写'}
likes: ${draft.profile.likes || '未填写'}
dislikes: ${draft.profile.dislikes || '未填写'}
boundaries: ${draft.profile.boundaries || '未填写'}
backstory: ${draft.profile.backstory || '未填写'}
speakingStyle: ${draft.profile.speakingStyle || '未填写'}
relationshipGoal: ${draft.profile.relationshipGoal || '未填写'}
greeting: ${draft.profile.greeting || '未填写'}
memories: ${draft.profile.memories || '未填写'}
viewsOnUser: ${draft.profile.viewsOnUser || '未填写'}
dailyLife: ${draft.profile.dailyLife || '未填写'}`;

    try {
      const text = await fetchChatCompletion(settings, [
        { role: 'system', content: '你擅长角色设定与亲密陪伴型表达。' },
        { role: 'user', content: prompt },
      ]);
      const parsed = parseJson(text || '');
      if (!parsed) {
        setAiStatus('解析失败，请稍后重试');
        return;
      }
      setDraft((prev) => ({
        ...prev,
        name: parsed.name || prev.name,
        mood: parsed.mood || prev.mood,
        color: parsed.color || prev.color,
        profile: {
          ...prev.profile,
          summary: parsed.summary || prev.profile.summary,
          traits: parsed.traits || prev.profile.traits,
          likes: parsed.likes || prev.profile.likes,
          dislikes: parsed.dislikes || prev.profile.dislikes,
          boundaries: parsed.boundaries || prev.profile.boundaries,
          backstory: parsed.backstory || prev.profile.backstory,
          speakingStyle: parsed.speakingStyle || prev.profile.speakingStyle,
          relationshipGoal: parsed.relationshipGoal || prev.profile.relationshipGoal,
          greeting: parsed.greeting || prev.profile.greeting,
          memories: parsed.memories || prev.profile.memories || '',
          viewsOnUser: parsed.viewsOnUser || prev.profile.viewsOnUser || '',
          dailyLife: parsed.dailyLife || prev.profile.dailyLife || '',
        },
      }));
      setAiStatus('已生成');
    } catch {
      setAiStatus('生成失败，请检查模型设置');
    } finally {
      setGenerating(false);
    }
  }

  function parseJson(raw: string) {
    const trimmed = raw.trim();
    try {
      return JSON.parse(trimmed);
    } catch {
      const match = trimmed.match(/\{[\s\S]*\}/);
      if (!match) return null;
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
  }

  const selectedPreset = personaPresets.find((p) => p.id === selectedPresetId);

  return (
    <div className="settings-overlay">
      <div className="settings-modal persona-modal">
        <div className="settings-header">
          <div className="settings-title">{persona ? '人格设置' : '创建人格'}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="button-ghost" onClick={handleGenerateProfile} disabled={generating} style={{ padding: '8px 14px', fontSize: 14 }}>
              {generating ? '⏳ 生成中...' : '✨ AI 生成'}
            </button>
            <button className="button-ghost" onClick={onCancel} style={{ padding: '8px 14px', fontSize: 14 }}>✕ 关闭</button>
          </div>
        </div>

        <div className="settings-layout">
          <div className="settings-sidebar scroll-y">
            {navItems.map((item) => (
              <button
                key={item.id}
                className={`settings-nav-item ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => scrollTo(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="settings-content">
            <div className="settings-body scroll-y" ref={bodyRef}>
              {/* 1. 人格预设 */}
              <div
                className="settings-section"
                data-section-id="preset"
                ref={(node) => { sectionRefs.current['preset'] = node; }}
              >
                <div className="section-title">🎭 人格预设</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div
                    onClick={() => setAutoVoiceSync((v) => !v)}
                    style={{
                      width: 40, height: 22, borderRadius: 11, cursor: 'pointer', position: 'relative',
                      background: autoVoiceSync ? draft.color : 'var(--color-border)',
                      transition: 'background 0.2s',
                    }}
                  >
                    <div style={{
                      width: 18, height: 18, borderRadius: '50%', background: '#fff',
                      position: 'absolute', top: 2, left: autoVoiceSync ? 20 : 2,
                      transition: 'left 0.2s',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                    }} />
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--color-subtext)' }}>选择预设时同步选择声音</span>
                </div>
                <div className="pm-preset-grid">
                  {personaPresets.map((preset) => (
                    <div
                      key={preset.id}
                      className={`pm-preset-card ${selectedPresetId === preset.id ? 'selected' : ''}`}
                      style={{
                        borderColor: selectedPresetId === preset.id ? draft.color : undefined,
                        background: selectedPresetId === preset.id ? draft.color + '18' : undefined,
                      }}
                      onClick={() => applyPreset(preset.id)}
                    >
                      <div className="pm-preset-card-avatar">{preset.emoji}</div>
                      <div className="pm-preset-card-name">{preset.label}</div>
                      <div className="pm-preset-card-intro">{preset.intro}</div>
                    </div>
                  ))}
                </div>
                {selectedPreset && (
                  <div className="pm-preset-preview">
                    <div className="pm-preset-preview-emoji">{selectedPreset.emoji}</div>
                    <div className="pm-preset-preview-name">{selectedPreset.name}</div>
                    <div className="pm-preset-preview-intro">{selectedPreset.profile.summary}</div>
                  </div>
                )}
              </div>

              {/* 2. 基础信息 */}
              <div
                className="settings-section"
                data-section-id="basic"
                ref={(node) => { sectionRefs.current['basic'] = node; }}
              >
                <div className="section-title">📝 基础信息</div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">✏️ 名称</div>
                    <input
                      className="input"
                      placeholder="给你的 AI 伴侣取个名字"
                      value={draft.name}
                      onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div>
                    <div className="field-label">💬 状态</div>
                    <input
                      className="input"
                      placeholder="例如：在线、想你了、在等你"
                      value={draft.mood}
                      onChange={(e) => setDraft((prev) => ({ ...prev, mood: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <div className="field-label">🎨 主题色</div>
                  <div className="pm-color-swatches">
                    {colorPresets.map((c) => (
                      <div
                        key={c}
                        className={`pm-color-swatch ${draft.color === c && !showColorPicker ? 'selected' : ''}`}
                        style={{ background: c, color: c }}
                        onClick={() => {
                          setDraft((prev) => ({ ...prev, color: c }));
                          setShowColorPicker(false);
                        }}
                      />
                    ))}
                    <div
                      className={`pm-color-swatch pm-color-custom ${showColorPicker ? 'selected' : ''}`}
                      onClick={() => setShowColorPicker(true)}
                    >
                      +
                    </div>
                    <input
                      ref={colorInputRef}
                      type="color"
                      className="pm-color-native"
                      value={draft.color}
                      onChange={(e) => {
                        setDraft((prev) => ({ ...prev, color: e.target.value }));
                        setShowColorPicker(true);
                      }}
                      style={{ display: showColorPicker ? 'block' : 'none' }}
                    />
                  </div>
                </div>
                <div>
                  <div className="field-label">📋 一句话简介</div>
                  <textarea
                    className="input"
                    placeholder="用一句话描述这个人的核心气质..."
                    value={draft.profile.summary}
                    onChange={(e) => updateProfile('summary', e.target.value)}
                    rows={2}
                  />
                </div>
                <div>
                  <div className="field-label">👋 初次问候</div>
                  <textarea
                    className="input"
                    placeholder="第一次见面时，她会对你说什么？"
                    value={draft.profile.greeting}
                    onChange={(e) => updateProfile('greeting', e.target.value)}
                    rows={2}
                  />
                </div>
              </div>

              {/* 3. 性格与偏好 */}
              <div
                className="settings-section"
                data-section-id="personality"
                ref={(node) => { sectionRefs.current['personality'] = node; }}
              >
                <div className="section-title">💫 性格与偏好</div>
                <div>
                  <div className="field-label">🌟 性格特质</div>
                  <textarea
                    className="input"
                    placeholder="用逗号分隔，例如：温柔, 体贴, 俏皮"
                    value={draft.profile.traits}
                    onChange={(e) => updateProfile('traits', e.target.value)}
                    rows={2}
                  />
                </div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">💚 喜欢</div>
                    <textarea
                      className="input"
                      placeholder="她喜欢什么？事物、场景、活动..."
                      value={draft.profile.likes}
                      onChange={(e) => updateProfile('likes', e.target.value)}
                      rows={3}
                    />
                  </div>
                  <div>
                    <div className="field-label">🚫 不喜欢</div>
                    <textarea
                      className="input"
                      placeholder="她不喜欢什么？"
                      value={draft.profile.dislikes}
                      onChange={(e) => updateProfile('dislikes', e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
              </div>

              {/* 4. 背景与边界 */}
              <div
                className="settings-section"
                data-section-id="background"
                ref={(node) => { sectionRefs.current['background'] = node; }}
              >
                <div className="section-title">📖 背景与边界</div>
                <div>
                  <div className="field-label">🏠 背景故事</div>
                  <textarea
                    className="input"
                    placeholder="她的过去、经历、是什么让她成为现在这个样子..."
                    value={draft.profile.backstory}
                    onChange={(e) => updateProfile('backstory', e.target.value)}
                    rows={3}
                  />
                </div>
                <div>
                  <div className="field-label">🛡️ 边界与禁忌</div>
                  <textarea
                    className="input"
                    placeholder="哪些话题或行为是她明确不会接受的？"
                    value={draft.profile.boundaries}
                    onChange={(e) => updateProfile('boundaries', e.target.value)}
                    rows={3}
                  />
                </div>
                <div>
                  <div className="field-label">💭 个人经历和记忆</div>
                  <textarea
                    className="input"
                    placeholder="她过去的经历，比如：大学学的设计、曾经去过日本旅行、养过一只叫月光的白猫..."
                    value={draft.profile.memories || ''}
                    onChange={(e) => updateProfile('memories', e.target.value)}
                    rows={3}
                  />
                </div>
                <div>
                  <div className="field-label">👀 对你的看法</div>
                  <textarea
                    className="input"
                    placeholder="她对你的态度和印象，比如：觉得你很有趣但有点闷骚，想慢慢让你敞开心扉..."
                    value={draft.profile.viewsOnUser || ''}
                    onChange={(e) => updateProfile('viewsOnUser', e.target.value)}
                    rows={3}
                  />
                </div>
                <div>
                  <div className="field-label">☀️ 日常生活</div>
                  <textarea
                    className="input"
                    placeholder="她的日常，比如：早上喜欢慢跑，下午泡咖啡馆，晚上追剧..."
                    value={draft.profile.dailyLife || ''}
                    onChange={(e) => updateProfile('dailyLife', e.target.value)}
                    rows={3}
                  />
                </div>
              </div>

              {/* 5. 表达风格 */}
              <div
                className="settings-section"
                data-section-id="style"
                ref={(node) => { sectionRefs.current['style'] = node; }}
              >
                <div className="section-title">🎭 表达风格</div>
                <div>
                  <div className="field-label">🗣️ 说话风格</div>
                  <textarea
                    className="input"
                    placeholder="她怎么说话？温柔、直接、俏皮、诗意？"
                    value={draft.profile.speakingStyle}
                    onChange={(e) => updateProfile('speakingStyle', e.target.value)}
                    rows={2}
                  />
                </div>
                <div>
                  <div className="field-label">💕 关系目标</div>
                  <textarea
                    className="input"
                    placeholder="她希望和你建立什么样的关系？"
                    value={draft.profile.relationshipGoal}
                    onChange={(e) => updateProfile('relationshipGoal', e.target.value)}
                    rows={2}
                  />
                </div>
                {FEATURES.TTS && (
                <div>
                  <div className="field-label">🔊 声音</div>
                  <select
                    className="input"
                    value={draft.voice || ''}
                    onChange={(e) => setDraft((prev) => ({ ...prev, voice: e.target.value }))}
                  >
                    <option value="">跟随全局设置</option>
                    {getAllEdgeTtsVoices().map((group) => (
                      <optgroup key={group.group} label={group.group}>
                        {group.voices.map((v) => (
                          <option key={v.id} value={v.id}>{v.label}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                )}
              </div>
            </div>

            <div className="settings-footer">
              <div className="hint">
                * 必填：名称、状态、简介、说话风格、关系目标{aiStatus ? `  ·  ${aiStatus}` : ''}
              </div>
              <button
                className="button-primary"
                disabled={!requiredReady}
                onClick={() => onSave({ name: draft.name, mood: draft.mood, color: draft.color, voice: draft.voice || undefined, profile: draft.profile })}
              >
                保存
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
