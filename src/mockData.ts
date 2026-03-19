export const mockMessages = [
  { id: 'm1', speaker: 'ai', text: '嗨，我已经准备好了，今天想聊点什么？', ts: '18:05', emotion: '关切' },
  { id: 'm2', speaker: 'user', text: '今天有点累，想听你讲个轻松的故事。', ts: '18:06', emotion: '疲惫' },
  { id: 'm3', speaker: 'ai', text: '那我给你讲一段海边的日落，安静又柔和…', ts: '18:06', emotion: '安抚' }
];

export const mockMemories = [
  { id: 'mem1', title: '你喜欢海边的日落', heat: 0.92, emotion: '柔和' },
  { id: 'mem2', title: '最近工作忙，容易疲惫', heat: 0.81, emotion: '关切' },
  { id: 'mem3', title: '想多听故事放松', heat: 0.74, emotion: '安慰' }
];

export const personas = [
  { id: 'p1', name: 'Luna', mood: '在线', color: '#10A37F' },
  { id: 'p2', name: 'Mira', mood: '离线', color: '#EAB308' }
];

export const conversations = [
  { id: 'c1', title: '周三晚聊', last: '18:06' },
  { id: 'c2', title: '午休碎碎念', last: '12:40' }
];