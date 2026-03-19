export type Locale = 'zh-CN' | 'en-US';

export const translations = {
  'zh-CN': {
    // 通用
    save: '保存',
    cancel: '取消',
    close: '关闭',
    reset: '重置',
    
    // 设置
    settings: '设置',
    modelApi: '模型与 API',
    memoryPrivacy: '记忆与隐私',
    uiSound: 'UI 与声音',
    partnerSettings: '伴侣设置',
    skills: 'OpenClaw Skills',
    channels: 'Channels',
    integrations: '外部会话',
    logs: '日志',
    advanced: '高级',
    about: '关于',
    
    // 模型设置
    providerPreset: '模型提供商预设',
    modelPreset: '模型预设',
    providerUrl: 'Provider URL',
    apiKey: 'API Key',
    chatModel: '聊天模型',
    embedModel: '嵌入模型',
    
    // 记忆设置
    dataDir: '数据目录',
    heartbeatSec: '心跳频率 (秒)',
    memorySearchTopK: '记忆检索条数',
    memorySearchTimeoutMs: '记忆检索超时 (ms)',
    memorySnapshotLimit: '快照记忆上限',
    memorySummaryIntervalSec: '摘要间隔 (秒)',
    encryption: '加密',
    export: '导出',
    exportMemoryPackage: '导出记忆包',
    
    // UI 设置
    theme: '主题',
    language: '语言',
    light: '浅色',
    dark: '深色',
    chinese: '中文',
    english: 'English',
    ttsProvider: '语音提供商',
    ttsModel: 'TTS 模型',
    ttsVoice: 'TTS 音色',
    ttsSpeed: '语速',
    ttsFormat: '格式',
    chatBackground: '背景样式',
    backgroundImage: '背景图片',
    zoom: '缩放',
    crop: '裁剪（拖动图片调整位置）',
    cropApply: '裁剪并应用',
    restoreDefault: '恢复默认',
    testVoice: '试听音色',
    
    // Skills
    skillsDir: 'Skills 目录',
    scanSkills: '扫描技能',
    
    // Channels
    localFiles: 'Local Files',
    calendar: 'Calendar',
    browser: 'Browser',
    music: 'Music',
    
    // 外部会话
    feishu: 'Feishu',
    telegram: 'Telegram',
    qq: 'QQ',
    discord: 'Discord',
    slack: 'Slack',
    dingtalk: '钉钉',
    platform: '平台',
    testConnection: '测试连接',
    connect: '连接',
    disconnect: '断开',
    
    // 日志
    logType: '日志类型',
    refresh: '刷新',
    
    // 高级
    temperature: '温度',
    maxTokens: 'Max Tokens',
    
    // 其他
    enabled: '已启用',
    disabled: '启用',
    connected: '已连接',
    notConnected: '连接',
    loading: '加载中...',
    success: '成功',
    failed: '失败',
    
    // 提示信息
    providerUrlPlaceholder: '例如 https://api.openai.com',
    apiKeyPlaceholder: 'sk-...',
    chatModelPlaceholder: '例如 gpt-4o-mini',
    embedModelPlaceholder: '例如 text-embedding-3-small',
    openaiHint: '兼容 OpenAI API 的提供商需支持 `/v1/chat/completions` 与 `/v1/embeddings`。',
    memorySub: '预设优先，输入框在下方可微调。',
    integrationsSub: '支持 OpenClaw 飞书、Telegram、QQ、Discord、Slack 等连接（不含微信）。',
    logsSub: '查看本地心跳与系统日志（仅桌面端）。',
    channelsSub: '与 OpenClaw Channels 对齐的会话入口。',
    skillsSub: '对齐 OpenClaw Skills 体系，支持启用/停用与导入。',
    selectPlatform: '选择一个平台进行配置与测试。',
    noLogs: '暂无日志',
    encryptionOn: '开启（推荐）',
    encryptionOff: '关闭',
    ttsSystem: '系统语音（备选）',
    customModel: '自定义',
    edgeTtsRecommended: 'Edge TTS（免费推荐）',
    inputPlaceholder: '输入消息或按住语音',
    recording: '录音中',
    voice: '语音',
    send: '发送',
    emotion: '情绪',
  },
  'en-US': {
    // Common
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    reset: 'Reset',
    
    // Settings
    settings: 'Settings',
    modelApi: 'Model & API',
    memoryPrivacy: 'Memory & Privacy',
    uiSound: 'UI & Sound',
    partnerSettings: 'Partner Settings',
    skills: 'OpenClaw Skills',
    channels: 'Channels',
    integrations: 'External Sessions',
    logs: 'Logs',
    advanced: 'Advanced',
    about: 'About',
    
    // Model Settings
    providerPreset: 'Provider Preset',
    modelPreset: 'Model Preset',
    providerUrl: 'Provider URL',
    apiKey: 'API Key',
    chatModel: 'Chat Model',
    embedModel: 'Embed Model',
    
    // Memory Settings
    dataDir: 'Data Directory',
    heartbeatSec: 'Heartbeat Interval (sec)',
    memorySearchTopK: 'Memory Search Top K',
    memorySearchTimeoutMs: 'Memory Search Timeout (ms)',
    memorySnapshotLimit: 'Memory Snapshot Limit',
    memorySummaryIntervalSec: 'Summary Interval (sec)',
    encryption: 'Encryption',
    export: 'Export',
    exportMemoryPackage: 'Export Memory Package',
    
    // UI Settings
    theme: 'Theme',
    language: 'Language',
    light: 'Light',
    dark: 'Dark',
    chinese: '中文',
    english: 'English',
    ttsProvider: 'TTS Provider',
    ttsModel: 'TTS Model',
    ttsVoice: 'TTS Voice',
    ttsSpeed: 'Speed',
    ttsFormat: 'Format',
    chatBackground: 'Chat Background',
    backgroundImage: 'Background Image',
    zoom: 'Zoom',
    crop: 'Crop (drag to adjust position)',
    cropApply: 'Crop & Apply',
    restoreDefault: 'Restore Default',
    testVoice: 'Test Voice',
    
    // Skills
    skillsDir: 'Skills Directory',
    scanSkills: 'Scan Skills',
    
    // Channels
    localFiles: 'Local Files',
    calendar: 'Calendar',
    browser: 'Browser',
    music: 'Music',
    
    // External Sessions
    feishu: 'Feishu',
    telegram: 'Telegram',
    qq: 'QQ',
    discord: 'Discord',
    slack: 'Slack',
    dingtalk: 'DingTalk',
    platform: 'Platform',
    testConnection: 'Test Connection',
    connect: 'Connect',
    disconnect: 'Disconnect',
    
    // Logs
    logType: 'Log Type',
    refresh: 'Refresh',
    
    // Advanced
    temperature: 'Temperature',
    maxTokens: 'Max Tokens',
    
    // Others
    enabled: 'Enabled',
    disabled: 'Enable',
    connected: 'Connected',
    notConnected: 'Connect',
    loading: 'Loading...',
    success: 'Success',
    failed: 'Failed',
    ttsSystem: 'System Voice (Alternative)',
    customModel: 'Custom',
    edgeTtsRecommended: 'Edge TTS (Free Recommended)',
    inputPlaceholder: 'Type a message or hold for voice',
    recording: 'Recording',
    voice: 'Voice',
    send: 'Send',
    emotion: 'Emotion',
  },
};

export function t(key: keyof typeof translations['zh-CN'], locale: Locale = 'zh-CN') {
  return translations[locale][key] || key;
}

/**
 * Skills 国际化
 */
export const skillTranslations = {
  'zh-CN': {
    memory: { name: '记忆管理', description: '摘要、压缩和热度更新' },
    emotion: { name: '情感陪伴', description: '情感标签和安慰例程' },
    persona: { name: '人格管理', description: '多个人格和关系流管理' },
    import: { name: '自定义技能', description: '导入本地或 OpenClaw 技能' },
  },
  'en-US': {
    memory: { name: 'Memory Curator', description: 'Summaries, compression, and heat updates' },
    emotion: { name: 'Emotion Companion', description: 'Emotion tags and comfort routines' },
    persona: { name: 'Persona Orchestrator', description: 'Multiple personalities and relationship flow' },
    import: { name: 'Custom Skills', description: 'Import local or OpenClaw skills' },
  },
};

/**
 * Channels 国际化
 */
export const channelTranslations = {
  'zh-CN': {
    files: { name: '本地文件', description: '本地数据源' },
    calendar: { name: '日历', description: '本地日程' },
    browser: { name: '浏览器', description: '本地浏览历史' },
    music: { name: '音乐', description: '本地媒体' },
  },
  'en-US': {
    files: { name: 'Local Files', description: 'Local data sources' },
    calendar: { name: 'Calendar', description: 'Local schedule' },
    browser: { name: 'Browser', description: 'Local browsing history' },
    music: { name: 'Music', description: 'Local media' },
  },
};

/**
 * Integrations 国际化
 */
export const integrationTranslations = {
  'zh-CN': {
    feishu: { name: '飞书', description: 'OpenClaw 连接' },
    telegram: { name: 'Telegram', description: 'OpenClaw 连接' },
    qq: { name: 'QQ', description: 'OpenClaw 连接' },
    discord: { name: 'Discord', description: 'OpenClaw 连接' },
    slack: { name: 'Slack', description: 'OpenClaw 连接' },
    dingtalk: { name: '钉钉', description: 'OpenClaw 连接' },
  },
  'en-US': {
    feishu: { name: 'Feishu', description: 'OpenClaw link' },
    telegram: { name: 'Telegram', description: 'OpenClaw link' },
    qq: { name: 'QQ', description: 'OpenClaw link' },
    discord: { name: 'Discord', description: 'OpenClaw link' },
    slack: { name: 'Slack', description: 'OpenClaw link' },
    dingtalk: { name: 'DingTalk', description: 'OpenClaw link' },
  },
};

/**
 * 获取本地化的技能名称
 */
export function getSkillTranslation(id: string, locale: Locale = 'zh-CN') {
  return skillTranslations[locale]?.[id as keyof typeof skillTranslations[Locale]] || { name: id, description: '' };
}

/**
 * 获取本地化的频道名称
 */
export function getChannelTranslation(id: string, locale: Locale = 'zh-CN') {
  return channelTranslations[locale]?.[id as keyof typeof channelTranslations[Locale]] || { name: id, description: '' };
}

/**
 * 获取本地化的集成名称
 */
export function getIntegrationTranslation(id: string, locale: Locale = 'zh-CN') {
  return integrationTranslations[locale]?.[id as keyof typeof integrationTranslations[Locale]] || { name: id, description: '' };
}
