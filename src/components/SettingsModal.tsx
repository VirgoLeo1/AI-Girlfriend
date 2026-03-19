﻿﻿﻿﻿﻿import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Settings } from '../types';
import { themePresets, applyThemePreset, getPresetVars } from '../themePresets';
import { scanSkills } from '../skillsClient';
import { startDiscord, startTelegram, stopDiscord, stopTelegram, testFeishu, testTelegram, startDingtalk, stopDingtalk, testDingtalk } from '../integrationClient';
import { defaultState } from '../seed';
import { exportMemoryPackage, readLog, ttsSpeak } from '../tauriClient';
import { edgeTtsSpeak } from '../edgeTtsClient';
import { FEATURES } from '../features';
import { t, getSkillTranslation, getChannelTranslation, getIntegrationTranslation } from '../i18n';
import { canSpeak, speak } from '../audio';
import { getEdgeTtsVoices, getAllEdgeTtsVoices } from '../edgeTtsClient';
import { loadMemories, computeMemoryStats, decayHeat, removeMemory, type MemoryStats } from '../memoryClient';

type SettingsModalProps = {
  open: boolean;
  onClose: () => void;
  settings: Settings;
  onSave: (next: Settings) => void;
  initialSection?: string;
  gender?: 'male' | 'female';
  onGenderSwitch?: (gender: 'male' | 'female') => void;
  onResetAll?: () => void;
  onClearChats?: () => void;
  onClearMemories?: () => void;
  onResetSettings?: () => void;
};

type Section = {
  id: string;
  label: string;
};

type ProviderPreset = {
  id: string;
  label: string;
  url: string;
  model: string;
  embedModel: string;
  models: string[];
};

const providerPresets: ProviderPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    url: 'https://api.openai.com',
    model: 'gpt-4o-mini',
    embedModel: 'text-embedding-3-small',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    url: 'https://openrouter.ai/api',
    model: 'openrouter/auto',
    embedModel: '',
    models: ['openrouter/auto', 'openrouter/healer-alpha', 'openrouter/hunter-alpha', 'meta-llama/llama-3.1-8b-instruct'],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    url: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    embedModel: '',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    url: 'https://api.anthropic.com',
    model: 'claude-sonnet-4-20250514',
    embedModel: '',
    models: ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-haiku-3-5-20241022'],
  },
  {
    id: 'google',
    label: 'Google Gemini',
    url: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-2.0-flash',
    embedModel: '',
    models: ['gemini-2.0-flash', 'gemini-2.5-pro', 'gemini-2.5-flash'],
  },
  {
    id: 'qwen',
    label: '通义千问 (Qwen)',
    url: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus',
    embedModel: 'text-embedding-v3',
    models: ['qwen-turbo', 'qwen-plus', 'qwen-max', 'qwen-long', 'qwen-vl-plus', 'qwen-vl-max'],
  },
  {
    id: 'doubao',
    label: '豆包 (Doubao)',
    url: 'https://ark.cn-beijing.volces.com/api/v3',
    model: 'doubao-lite-4k',
    embedModel: '',
    models: ['doubao-lite-4k', 'doubao-lite-32k', 'doubao-lite-128k', 'doubao-pro-4k', 'doubao-pro-32k', 'doubao-pro-128k', 'doubao-pro-256k'],
  },
  {
    id: 'spark',
    label: '讯飞星火 (Spark)',
    url: 'https://spark-api-open.xf-yun.com/v1',
    model: 'Spark-Lite',
    embedModel: '',
    models: ['Spark-Lite', 'Spark-4.0-Ultra', 'Spark-4.0', 'Spark-3.5'],
  },
  {
    id: 'glm',
    label: '智谱 GLM (ChatGLM)',
    url: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4-flash',
    embedModel: 'embedding-3',
    models: ['glm-4-flash', 'glm-4', 'glm-4-plus', 'glm-4-long', 'glm-4v-plus', 'glm-4v'],
  },
  {
    id: 'moonshot',
    label: '月之暗面 (Kimi/Moonshot)',
    url: 'https://api.moonshot.cn/v1',
    model: 'moonshot-v1-8k',
    embedModel: '',
    models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k', 'moonshot-v1-auto'],
  },
  {
    id: 'stepfun',
    label: '阶跃星辰 (Step)',
    url: 'https://api.stepfun.com/v1',
    model: 'step-1v-8k',
    embedModel: '',
    models: ['step-1v-8k', 'step-1v-32k', 'step-2-16k', 'step-2-128k', 'step-3.5-flash'],
  },
  {
    id: 'minimax',
    label: 'MiniMax',
    url: 'https://api.minimax.chat/v1',
    model: 'MiniMax-Text-01',
    embedModel: '',
    models: ['MiniMax-Text-01', 'MiniMax-Text-2048k', 'abab7-chat', 'abab6s-chat'],
  },
  {
    id: 'nvidia',
    label: 'NVIDIA',
    url: 'https://integrate.api.nvidia.com/v1',
    model: 'qwen/qwen3.5-397b-a17b',
    embedModel: '',
    models: [
      'qwen/qwen3.5-397b-a17b',
      'deepseek-ai/deepseek-v3.2',
      'z-ai/glm5',
      'z-ai/glm4.7',
      'qwen/qwen3-next-80b-a3b-thinking',
      'stepfun-ai/step-3.5-flash',
      'openai/gpt-oss-120b',
      'minimaxai/minimax-m2.1',
      'moonshotai/kimi-k2.5',
      'nvidia/llava-13b',
    ],
  },
  {
    id: 'azure',
    label: 'Azure OpenAI',
    url: 'https://{resource}.openai.azure.com',
    model: 'gpt-4o-mini',
    embedModel: 'text-embedding-3-small',
    models: ['gpt-4o-mini', 'gpt-4o'],
  },
  {
    id: 'custom',
    label: '自定义',
    url: '',
    model: '',
    embedModel: '',
    models: [],
  },
];

const sections: Section[] = [
  { id: 'model', label: 'modelApi' },
  { id: 'memory', label: 'memoryPrivacy' },
  { id: 'ui', label: 'uiSound' },
  { id: 'partner', label: 'partnerSettings' },
  { id: 'skills', label: 'skills' },
  { id: 'channels', label: 'channels' },
  { id: 'integrations', label: 'integrations' },
  { id: 'logs', label: 'logs' },
  { id: 'reset', label: 'reset' },
  { id: 'advanced', label: 'advanced' },
  { id: 'about', label: 'about' },
];

/** 根据热度值返回颜色 */
function getHeatColor(heat: number): string {
  if (heat >= 75) return '#EF4444';
  if (heat >= 50) return '#F59E0B';
  if (heat >= 25) return '#3B82F6';
  return '#6B7280';
}

export function SettingsModal({ open, onClose, settings, onSave, initialSection, gender, onGenderSwitch, onResetAll, onClearChats, onClearMemories, onResetSettings }: SettingsModalProps & { initialSection?: string }) {
  const defaultSettings = defaultState().settings;
  const mergeSettings = (incoming: Settings): Settings => ({
    ...defaultSettings,
    ...incoming,
    skillsDir: incoming.skillsDir || defaultSettings.skillsDir,
    skills: Array.isArray(incoming.skills) ? incoming.skills : defaultSettings.skills,
    channels: Array.isArray(incoming.channels) ? incoming.channels : defaultSettings.channels,
    integrations: Array.isArray(incoming.integrations) ? incoming.integrations : defaultSettings.integrations,
    integrationConfigs: {
      ...defaultSettings.integrationConfigs,
      ...(incoming.integrationConfigs ?? {}),
    },
    externalSessions: Array.isArray(incoming.externalSessions) ? incoming.externalSessions : defaultSettings.externalSessions,
    themeVars: incoming.themeVars && typeof incoming.themeVars === 'object' ? incoming.themeVars : defaultSettings.themeVars,
  });

  const [draft, setDraft] = useState<Settings>(() => mergeSettings(settings));
  const [activeSection, setActiveSection] = useState(initialSection || 'model');
  const [activeIntegration, setActiveIntegration] = useState('feishu');
  const [connectStatus, setConnectStatus] = useState('');
  const [logName, setLogName] = useState('heartbeat');
  const [logText, setLogText] = useState('');
  const [logStatus, setLogStatus] = useState('');
  const [exportStatus, setExportStatus] = useState('');
  const [memoryStats, setMemoryStats] = useState<MemoryStats | null>(null);
  const [presetName, setPresetName] = useState('');
  const [showSavePreset, setShowSavePreset] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setDraft(mergeSettings(settings));
  }, [settings, open]);

  useEffect(() => {
    if (!open) return;
    if (initialSection) {
      setActiveSection(initialSection);
      setTimeout(() => scrollTo(initialSection), 100);
    }
    const memories = loadMemories();
    const decayed = decayHeat(memories);
    setMemoryStats(computeMemoryStats(decayed));
  }, [open]);

  useEffect(() => {
    const target = bodyRef.current;
    if (!target) return;

    const onScroll = () => {
      const scrollTop = target.scrollTop + 16;
      let current = sections[0].id;
      sections.forEach((s) => {
        const node = sectionRefs.current[s.id];
        if (node && node.offsetTop <= scrollTop) current = s.id;
      });
      setActiveSection(current);
    };

    target.addEventListener('scroll', onScroll);
    return () => target.removeEventListener('scroll', onScroll);
  }, []);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  const safeDraft = mergeSettings(draft);
  const providerOptions = useMemo(() => providerPresets, []);
  const logOptions = useMemo(
    () => [
      { id: 'heartbeat', label: 'Heartbeat' },
      { id: 'memory', label: 'Memory' },
      { id: 'integrations', label: 'Integrations' },
    ],
    []
  );
  const [systemVoices, setSystemVoices] = useState<Array<{ id: string; label: string }>>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const formatted = voices.map((v) => ({
        id: v.name,
        label: `${v.name} (${v.lang})`,
      }));
      setSystemVoices(formatted);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    return () => {
      if (window.speechSynthesis.onvoiceschanged) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const ttsVoices = useMemo(() => {
    if (safeDraft.ttsProvider === 'edge') {
      return getEdgeTtsVoices();
    }
    if (safeDraft.ttsProvider === 'system' && systemVoices.length > 0) {
      return systemVoices;
    }
    return [
      { id: 'marin', label: 'marin (推荐 - 自然女声)' },
      { id: 'cedar', label: 'cedar (推荐 - 自然男声)' },
      { id: 'nova', label: 'nova (明亮女声)' },
      { id: 'alloy', label: 'alloy (中性音色)' },
      { id: 'ash', label: 'ash (温暖男声)' },
      { id: 'ballad', label: 'ballad (抒情女声)' },
      { id: 'coral', label: 'coral (甜美女声)' },
      { id: 'echo', label: 'echo (沉稳男声)' },
      { id: 'fable', label: 'fable (故事讲述者)' },
      { id: 'onyx', label: 'onyx (深沉男声)' },
      { id: 'sage', label: 'sage (智慧女声)' },
      { id: 'shimmer', label: 'shimmer (灵动女声)' },
      { id: 'verse', label: 'verse (富有感情)' },
    ];
  }, [safeDraft.ttsProvider, systemVoices]);

  const ttsVoiceGroups = useMemo(() => {
    if (safeDraft.ttsProvider === 'edge') {
      return getAllEdgeTtsVoices();
    }
    return null;
  }, [safeDraft.ttsProvider]);
  const providerUrlSafe = safeDraft.providerUrl || '';
  const currentProvider = providerOptions.find((p) => p.id === safeDraft.providerPresetId)
    ?? providerOptions.find((p) => p.url && providerUrlSafe.startsWith(p.url))
    ?? providerOptions[0];
  const safeSkills = safeDraft.skills;
  const safeChannels = safeDraft.channels;
  const safeIntegrations = safeDraft.integrations;
  const safeIntegrationConfigs = safeDraft.integrationConfigs;

  useEffect(() => {
    if (!safeIntegrations.length) return;
    const exists = safeIntegrations.some((c) => c.id === activeIntegration);
    if (!exists) setActiveIntegration(safeIntegrations[0].id);
  }, [safeIntegrations, activeIntegration]);

  function handleProviderPreset(id: string) {
    const preset = providerOptions.find((p) => p.id === id) ?? providerOptions[0];
    setDraft((prev) => ({
      ...prev,
      providerPresetId: preset.id,
      providerUrl: preset.url || prev.providerUrl,
      model: preset.model || prev.model,
      embedModel: preset.embedModel || prev.embedModel,
    }));
  }

  function handleModelPreset(value: string) {
    if (!value) return;
    update('model', value);
    if (value === 'custom') {
      setShowSavePreset(true);
    }
  }

  function handleSavePreset() {
    if (!presetName.trim()) {
      setSaveStatus(safeDraft.language === 'zh-CN' ? '请填写模型提供商名称' : 'Please enter provider name');
      return;
    }
    const customProvider = {
      id: presetName.toLowerCase().replace(/\s+/g, '-'),
      label: presetName,
      url: safeDraft.providerUrl,
      model: safeDraft.model,
      embedModel: safeDraft.embedModel,
      models: [safeDraft.model],
    };
    // 保存到 localStorage
    const existing = JSON.parse(localStorage.getItem('customProviders') || '[]');
    const updated = [...existing, customProvider];
    localStorage.setItem('customProviders', JSON.stringify(updated));
    setSaveStatus(safeDraft.language === 'zh-CN' ? '已保存' : 'Saved');
    setShowSavePreset(false);
    setPresetName('');
    setTimeout(() => setSaveStatus(''), 2000);
  }

  function scrollTo(id: string) {
    setActiveSection(id);
    const node = sectionRefs.current[id];
    if (node && bodyRef.current) {
      bodyRef.current.scrollTo({ top: node.offsetTop - 8, behavior: 'smooth' });
    }
  }

  function setSectionRef(id: string) {
    return (node: HTMLDivElement | null) => {
      sectionRefs.current[id] = node;
    };
  }

  function toggleSkill(id: string) {
    setDraft((prev) => ({
      ...prev,
      skills: (prev.skills ?? []).map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    }));
  }

  function toggleChannel(id: string) {
    setDraft((prev) => ({
      ...prev,
      channels: (prev.channels ?? []).map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)),
    }));
  }

  function toggleIntegration(id: string) {
    setDraft((prev) => ({
      ...prev,
      integrations: (prev.integrations ?? []).map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c)),
    }));
  }

  function updateIntegrationField(id: string, field: string, value: string) {
    setDraft((prev) => ({
      ...prev,
      integrationConfigs: {
        ...(prev.integrationConfigs ?? {}),
        [id]: {
          ...(prev.integrationConfigs?.[id] ?? { fields: {}, connected: false }),
          fields: {
            ...(prev.integrationConfigs?.[id]?.fields ?? {}),
            [field]: value,
          },
        },
      },
    }));
  }

  function updateExternalSession(channelId: string, field: 'personaId' | 'conversationId' | 'enabled', value: string | boolean) {
    setDraft((prev) => {
      const sessions = [...(prev.externalSessions ?? [])];
      const idx = sessions.findIndex((s) => s.channelId === channelId);
      if (idx >= 0) {
        sessions[idx] = { ...sessions[idx], [field]: value };
      } else {
        sessions.push({ channelId, personaId: '', conversationId: '', enabled: false, [field]: value } as any);
      }
      return { ...prev, externalSessions: sessions };
    });
  }

  async function handleScanSkills() {
    const list = await scanSkills(safeDraft.skillsDir);
    if (!list.length) return;
    setDraft((prev) => ({
      ...prev,
      skills: list,
    }));
  }

  async function handleTestIntegration() {
    const config = safeIntegrationConfigs[activeIntegration];
    if (!config) return;
    setConnectStatus('测试中...');
    if (activeIntegration === 'telegram') {
      const token = config.fields.botToken || '';
      const res = await testTelegram(token);
      setConnectStatus(res.ok ? 'Telegram 连接成功' : `Telegram 失败：${res.message}`);
      return;
    }
    if (activeIntegration === 'feishu') {
      const res = await testFeishu(config.fields.appId || '', config.fields.appSecret || '');
      setConnectStatus(res.ok ? '飞书连接成功' : `飞书失败：${res.message}`);
      return;
    }
    if (activeIntegration === 'dingtalk') {
      const webhookUrl = config.fields.webhookUrl || '';
      const res = await testDingtalk(webhookUrl);
      setConnectStatus(res.ok ? '钉钉连接成功' : `钉钉失败：${res.message}`);
      return;
    }
    setConnectStatus('该平台需要在后端接入后启用');
  }

  async function handleConnectIntegration() {
    const config = safeIntegrationConfigs[activeIntegration];
    if (!config) return;
    setConnectStatus('连接中...');
    if (activeIntegration === 'telegram') {
      const token = config.fields.botToken || '';
      const chatId = config.fields.chatId || '';
      const res = await startTelegram(token, chatId);
      setConnectStatus(res.ok ? 'Telegram 已连接' : `Telegram 失败：${res.message}`);
      if (res.ok) {
        setDraft((prev) => ({
          ...prev,
          integrationConfigs: {
            ...(prev.integrationConfigs ?? {}),
            telegram: { ...(prev.integrationConfigs?.telegram ?? { fields: {}, connected: false }), connected: true },
          },
        }));
      }
      return;
    }
    if (activeIntegration === 'discord') {
      const token = config.fields.botToken || '';
      const channelId = config.fields.channelId || '';
      const res = await startDiscord(token, channelId);
      setConnectStatus(res.ok ? 'Discord 已连接' : `Discord 失败：${res.message}`);
      if (res.ok) {
        setDraft((prev) => ({
          ...prev,
          integrationConfigs: {
            ...(prev.integrationConfigs ?? {}),
            discord: { ...(prev.integrationConfigs?.discord ?? { fields: {}, connected: false }), connected: true },
          },
        }));
      }
      return;
    }
    if (activeIntegration === 'dingtalk') {
      const webhookUrl = config.fields.webhookUrl || '';
      const chatId = config.fields.chatId || '';
      const res = await startDingtalk(webhookUrl, chatId);
      setConnectStatus(res.ok ? '钉钉已连接' : `钉钉失败：${res.message}`);
      if (res.ok) {
        setDraft((prev) => ({
          ...prev,
          integrationConfigs: {
            ...(prev.integrationConfigs ?? {}),
            dingtalk: { ...(prev.integrationConfigs?.dingtalk ?? { fields: {}, connected: false }), connected: true },
          },
        }));
      }
      return;
    }
    setConnectStatus('该平台需要后端支持才能连接');
  }

  async function handleDisconnectIntegration() {
    if (activeIntegration === 'telegram') {
      await stopTelegram();
      setDraft((prev) => ({
        ...prev,
        integrationConfigs: {
          ...(prev.integrationConfigs ?? {}),
          telegram: { ...(prev.integrationConfigs?.telegram ?? { fields: {}, connected: false }), connected: false },
        },
      }));
      setConnectStatus('Telegram 已断开');
      return;
    }
    if (activeIntegration === 'discord') {
      await stopDiscord();
      setDraft((prev) => ({
        ...prev,
        integrationConfigs: {
          ...(prev.integrationConfigs ?? {}),
          discord: { ...(prev.integrationConfigs?.discord ?? { fields: {}, connected: false }), connected: false },
        },
      }));
      setConnectStatus('Discord 已断开');
      return;
    }
    if (activeIntegration === 'dingtalk') {
      await stopDingtalk();
      setDraft((prev) => ({
        ...prev,
        integrationConfigs: {
          ...(prev.integrationConfigs ?? {}),
          dingtalk: { ...(prev.integrationConfigs?.dingtalk ?? { fields: {}, connected: false }), connected: false },
        },
      }));
      setConnectStatus('钉钉已断开');
      return;
    }
    setConnectStatus('该平台需要后端支持才能断开');
  }

  async function handleExportMemory() {
    setExportStatus('导出中...');
    const path = await exportMemoryPackage();
    if (!path) {
      setExportStatus('导出失败');
      return;
    }
    setExportStatus(`已导出到 ${path}`);
  }

  async function refreshLog() {
    setLogStatus('加载中...');
    const text = await readLog(logName, 200);
    if (!text.trim()) {
      setLogText('');
      setLogStatus('暂无日志');
      return;
    }
    setLogText(text);
    setLogStatus('');
  }

  const integrationFields = useMemo(() => {
    switch (activeIntegration) {
      case 'telegram':
        return [
          { key: 'botToken', label: 'Bot Token' },
          { key: 'chatId', label: 'Chat ID (可选)' },
        ];
      case 'feishu':
        return [
          { key: 'appId', label: 'App ID' },
          { key: 'appSecret', label: 'App Secret' },
        ];
      case 'qq':
        return [
          { key: 'appId', label: 'App ID' },
          { key: 'appKey', label: 'App Key' },
        ];
      case 'discord':
        return [
          { key: 'botToken', label: 'Bot Token' },
          { key: 'channelId', label: 'Channel ID' },
        ];
      case 'slack':
        return [
          { key: 'botToken', label: 'Bot Token' },
          { key: 'appToken', label: 'App Token' },
        ];
      case 'dingtalk':
        return [
          { key: 'webhookUrl', label: 'Webhook URL' },
          { key: 'chatId', label: 'Chat ID / 群号 (可选)' },
        ];
      default:
        return [];
    }
  }, [activeIntegration]);

  const activeConfig = safeIntegrationConfigs[activeIntegration] ?? { fields: {}, connected: false };

  useEffect(() => {
    if (!open) return;
    refreshLog();
  }, [open, logName]);

  if (!open) return null;

  return (
    <div className="settings-overlay">
      <div className="settings-modal card">
        <div className="settings-header">
          <div className="settings-title">{t('settings', safeDraft.language)}</div>
          <button className="icon-button" onClick={onClose} title={t('close', safeDraft.language)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div className="settings-layout">
          <div className="settings-sidebar scroll-y">
            {sections.map((s) => (
              <button
                key={s.id}
                className={`settings-nav-item ${activeSection === s.id ? 'active' : ''}`}
                onClick={() => scrollTo(s.id)}
              >
                {t(s.label as any, safeDraft.language)}
              </button>
            ))}
          </div>
          <div className="settings-content">
            <div className="settings-body scroll-y" ref={bodyRef}>
              <div className="settings-section" ref={setSectionRef('model')}>
                <div className="section-title">{t('modelApi', safeDraft.language)}</div>
                <div className="section-sub">预设优先，输入框在下方可微调。</div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('providerPreset', safeDraft.language)}</div>
                    <select className="input" value={currentProvider.id} onChange={(e) => handleProviderPreset(e.target.value)}>
                      {providerOptions.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="field-label">{t('modelPreset', safeDraft.language)}</div>
                    <select className="input" value={safeDraft.model} onChange={(e) => handleModelPreset(e.target.value)}>
                      {(currentProvider.models.length ? currentProvider.models : [safeDraft.model]).map((m) => (
                        <option key={m} value={m}>{m || (safeDraft.language === 'zh-CN' ? '自定义' : 'Custom')}</option>
                      ))}
                      <option value="custom">{safeDraft.language === 'zh-CN' ? '⚙️ 保存为预设' : '⚙️ Save as Preset'}</option>
                    </select>
                  </div>
                </div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('providerUrl', safeDraft.language)}</div>
                    <input
                      className="input"
                      placeholder={safeDraft.language === 'zh-CN' ? t('providerUrlPlaceholder', safeDraft.language) : 'e.g. https://api.openai.com'}
                      value={safeDraft.providerUrl}
                      onChange={(e) => update('providerUrl', e.target.value)}
                    />
                  </div>
                  <div>
                    <div className="field-label">{t('apiKey', safeDraft.language)}</div>
                    <input
                      className="input"
                      placeholder={safeDraft.language === 'zh-CN' ? t('apiKeyPlaceholder', safeDraft.language) : 'sk-...'}
                      type="password"
                      value={safeDraft.apiKey}
                      onChange={(e) => update('apiKey', e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('chatModel', safeDraft.language)}</div>
                    <input
                      className="input"
                      placeholder={safeDraft.language === 'zh-CN' ? t('chatModelPlaceholder', safeDraft.language) : 'e.g. gpt-4o-mini'}
                      value={safeDraft.model}
                      onChange={(e) => update('model', e.target.value)}
                    />
                  </div>
                  <div>
                    <div className="field-label">{t('embedModel', safeDraft.language)}</div>
                    <input
                      className="input"
                      placeholder={safeDraft.language === 'zh-CN' ? t('embedModelPlaceholder', safeDraft.language) : 'e.g. text-embedding-3-small'}
                      value={safeDraft.embedModel}
                      onChange={(e) => update('embedModel', e.target.value)}
                    />
                  </div>
                </div>
                <div className="hint">兼容 OpenAI API 的提供商需支持 `/v1/chat/completions` 与 `/v1/embeddings`。</div>
                {showSavePreset && (
                  <div style={{ marginTop: 16, padding: 16, background: 'var(--color-panel)', borderRadius: 12, border: '1px solid var(--color-border)' }}>
                    <div className="field-label" style={{ marginBottom: 8 }}>
                      {safeDraft.language === 'zh-CN' ? '保存自定义预设' : 'Save Custom Preset'}
                    </div>
                    <input
                      className="input"
                      placeholder={safeDraft.language === 'zh-CN' ? '预设名称（如：我的 API）' : 'Preset name (e.g., My API)'}
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      style={{ marginBottom: 8 }}
                    />
                    <div className="grid-2">
                      <button className="button-primary" onClick={handleSavePreset}>
                        {safeDraft.language === 'zh-CN' ? '保存预设' : 'Save Preset'}
                      </button>
                      <button className="button-ghost" onClick={() => { setShowSavePreset(false); setPresetName(''); }}>
                        {safeDraft.language === 'zh-CN' ? '取消' : 'Cancel'}
                      </button>
                    </div>
                    {saveStatus && <div className="hint" style={{ marginTop: 8 }}>{saveStatus}</div>}
                  </div>
                )}
              </div>

              <div className="settings-section" ref={setSectionRef('memory')}>
                <div className="section-title">{t('memoryPrivacy', safeDraft.language)}</div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('dataDir', safeDraft.language)}</div>
                    <input className="input" value={safeDraft.dataDir} onChange={(e) => update('dataDir', e.target.value)} />
                  <button
                    className="button-ghost"
                    style={{ marginTop: 4, fontSize: 12 }}
                    onClick={() => update('dataDir', './data/aigf')}
                  >
                    使用软件目录
                  </button>
                  </div>
                  <div>
                    <div className="field-label">{t('heartbeatSec', safeDraft.language)}</div>
                    <input
                      className="input"
                      type="number"
                      value={safeDraft.heartbeatSec}
                      onChange={(e) => update('heartbeatSec', Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('memorySearchTopK', safeDraft.language)}</div>
                    <input
                      className="input"
                      type="number"
                      min={1}
                      value={safeDraft.memorySearchTopK}
                      onChange={(e) => update('memorySearchTopK', Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <div className="field-label">{t('memorySearchTimeoutMs', safeDraft.language)}</div>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      value={safeDraft.memorySearchTimeoutMs}
                      onChange={(e) => update('memorySearchTimeoutMs', Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('memorySnapshotLimit', safeDraft.language)}</div>
                    <input
                      className="input"
                      type="number"
                      min={10}
                      value={safeDraft.memorySnapshotLimit}
                      onChange={(e) => update('memorySnapshotLimit', Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('memorySummaryIntervalSec', safeDraft.language)}</div>
                    <input
                      className="input"
                      type="number"
                      min={30}
                      value={safeDraft.memorySummaryIntervalSec}
                      onChange={(e) => update('memorySummaryIntervalSec', Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <div className="field-label">{t('encryption', safeDraft.language)}</div>
                    <select
                      className="input"
                      value={safeDraft.memoryEncryption ? 'on' : 'off'}
                      onChange={(e) => update('memoryEncryption', e.target.value === 'on')}
                    >
                      <option value="on">{t('enabled', safeDraft.language)} (Recommended)</option>
                      <option value="off">{t('disabled', safeDraft.language)}</option>
                    </select>
                  </div>
                </div>
                {/* 记忆统计 */}
                {memoryStats && (
                  <div style={{ marginTop: 16, padding: 16, background: 'var(--color-primary-light)', borderRadius: 8, border: '1px solid var(--color-border)' }}>
                    <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                      </svg>
                      记忆统计
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-primary)' }}>{memoryStats.total}</div>
                        <div style={{ fontSize: 11, color: 'var(--color-subtext)' }}>总记忆数</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--color-primary)' }}>{memoryStats.conversationCount}</div>
                        <div style={{ fontSize: 11, color: 'var(--color-subtext)' }}>关联会话</div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 24, fontWeight: 700, color: getHeatColor(memoryStats.avgHeat) }}>{memoryStats.avgHeat}°</div>
                        <div style={{ fontSize: 11, color: 'var(--color-subtext)' }}>平均热度</div>
                      </div>
                    </div>
                    {/* 热度分布 */}
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 12, color: 'var(--color-subtext)', marginBottom: 6 }}>热度分布</div>
                      <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', background: 'var(--color-border)' }}>
                        {memoryStats.heatDistribution.map((h) => (
                          h.count > 0 && (
                            <div
                              key={h.level}
                              style={{
                                width: `${(h.count / memoryStats.total) * 100}%`,
                                background: h.color,
                                transition: 'width 0.3s',
                              }}
                              title={`${h.label}: ${h.count}`}
                            />
                          )
                        ))}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-around', marginTop: 6 }}>
                        {memoryStats.heatDistribution.map((h) => (
                          <div key={h.level} style={{ fontSize: 10, color: 'var(--color-subtext)', display: 'flex', alignItems: 'center', gap: 3 }}>
                            <div style={{ width: 6, height: 6, borderRadius: '50%', background: h.color }} />
                            {h.label} {h.count}
                          </div>
                        ))}
                      </div>
                    </div>
                    {/* 情绪分布 */}
                    {memoryStats.emotionDistribution.length > 0 && (
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, color: 'var(--color-subtext)', marginBottom: 6 }}>情绪分布</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {memoryStats.emotionDistribution.slice(0, 8).map((e) => (
                            <span key={e.emotion} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 10, background: 'var(--color-panel-solid)', border: '1px solid var(--color-border)' }}>
                              {e.emotion} ({e.count})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {/* 时间 */}
                    <div style={{ fontSize: 11, color: 'var(--color-subtext)', display: 'flex', justifyContent: 'space-between' }}>
                      <span>最早: {memoryStats.oldestMemory}</span>
                      <span>最新: {memoryStats.newestMemory}</span>
                    </div>
                  </div>
                )}
                <div>
                  <div className="field-label">{t('export', safeDraft.language)}</div>
                  <button className="button-ghost" onClick={handleExportMemory}>{t('exportMemoryPackage', safeDraft.language)}</button>
                  {exportStatus && <div className="hint">{exportStatus}</div>}
                </div>
              </div>

              <div className="settings-section" ref={setSectionRef('ui')}>
                <div className="section-title">{t('uiSound', safeDraft.language)}</div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('theme', safeDraft.language)}</div>
                    <select className="input" value={safeDraft.theme} onChange={(e) => update('theme', e.target.value as Settings['theme'])}>
                      <option value="light">{t('light', safeDraft.language)}</option>
                      <option value="dark">{t('dark', safeDraft.language)}</option>
                    </select>
                  </div>
                  <div>
                    <div className="field-label">{t('language', safeDraft.language)}</div>
                    <select
                      className="input"
                      value={safeDraft.language}
                      onChange={(e) => update('language', e.target.value as Settings['language'])}
                    >
                      <option value="zh-CN">{t('chinese', safeDraft.language)}</option>
                      <option value="en-US">{t('english', safeDraft.language)}</option>
                    </select>
                  </div>
                </div>
                {FEATURES.TTS && (
                <>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('ttsProvider', safeDraft.language)}</div>
                    <select
                      className="input"
                      value={safeDraft.ttsProvider}
                      onChange={(e) => update('ttsProvider', e.target.value as Settings['ttsProvider'])}
                    >
                      <option value="edge">Edge TTS（免费推荐）</option>
                      <option value="openai">OpenAI TTS</option>
                      <option value="system">系统语音（备选）</option>
                    </select>
                  </div>
                </div>
                <div className="grid-2">
                  {safeDraft.ttsProvider === 'openai' && (
                    <div>
                      <div className="field-label">{t('ttsModel', safeDraft.language)}</div>
                      <input className="input" value={safeDraft.ttsModel} onChange={(e) => update('ttsModel', e.target.value)} />
                    </div>
                  )}
                  <div>
                    <div className="field-label">{t('ttsVoice', safeDraft.language)}</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <select
                        className="input"
                        value={safeDraft.voice}
                        onChange={(e) => update('voice', e.target.value)}
                        style={{ flex: 1 }}
                      >
                      {ttsVoiceGroups ? (
                        ttsVoiceGroups.map((group) => (
                          <optgroup key={group.group} label={group.group}>
                            {group.voices.map((voice) => (
                              <option key={voice.id} value={voice.id}>{voice.label}</option>
                            ))}
                          </optgroup>
                        ))
                      ) : (
                        ttsVoices.map((voice) => (
                          <option key={voice.id} value={voice.id}>{voice.label}</option>
                        ))
                      )}
                      </select>
                      <button
                        className="button-primary"
                        onClick={() => {
                          const testText = safeDraft.language === 'zh-CN' ? '这是一段语音测试。' : 'This is a voice test.';
                          if (safeDraft.ttsProvider === 'edge') {
                            edgeTtsSpeak({
                              voice: safeDraft.voice || 'zh-CN-XiaoxiaoNeural',
                              speed: safeDraft.ttsSpeed ?? 1,
                              input: testText,
                            }).then((dataUrl) => {
                              if (dataUrl) {
                                const audio = new Audio(dataUrl);
                                audio.play();
                              }
                            });
                          } else {
                            ttsSpeak({
                              settings: safeDraft,
                              input: testText,
                            }).then((res) => {
                              if (res?.dataUrl) {
                                const audio = new Audio(res.dataUrl);
                                audio.play();
                              }
                            });
                          }
                        }}
                        style={{ whiteSpace: 'nowrap', padding: '8px 16px', fontSize: 14 }}
                      >
                        {t('testVoice', safeDraft.language)}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="grid-3">
                  <div>
                    <div className="field-label">{t('ttsSpeed', safeDraft.language)}</div>
                    <input
                      className="input"
                      type="number"
                      min={0.5}
                      max={2}
                      step={0.1}
                      value={safeDraft.ttsSpeed}
                      onChange={(e) => update('ttsSpeed', Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <div className="field-label">{t('ttsFormat', safeDraft.language)}</div>
                    <select
                      className="input"
                      value={safeDraft.ttsFormat}
                      onChange={(e) => update('ttsFormat', e.target.value)}
                    >
                      <option value="mp3">mp3</option>
                      <option value="wav">wav</option>
                      <option value="opus">opus</option>
                      <option value="aac">aac</option>
                      <option value="flac">flac</option>
                    </select>
                  </div>
                </div>
                </>
                )}
                <div className="grid-3">
                  <div>
                    <div className="field-label">{safeDraft.language === 'zh-CN' ? '背景颜色' : 'Background Color'}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input
                        type="color"
                        value={(() => {
                          const c = safeDraft.chatBackground;
                          const m = c.match(/#[a-fA-F0-9]{6}/);
                          return m ? m[0] : '#F8FAFC';
                        })()}
                        onChange={(e) => update('chatBackground', e.target.value)}
                        style={{ width: 40, height: 36, border: '1px solid var(--color-border)', borderRadius: 8, cursor: 'pointer', padding: 2 }}
                      />
                      <input
                        className="input"
                        value={safeDraft.chatBackground}
                        onChange={(e) => update('chatBackground', e.target.value)}
                        style={{ flex: 1 }}
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <div className="field-label">{safeDraft.language === 'zh-CN' ? '预设主题' : 'Preset Theme'}</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {themePresets.map((preset) => {
                      const mode = safeDraft.theme === 'dark' ? 'dark' : 'light';
                      const v = mode === 'dark' ? preset.dark : preset.light;
                      return (
                      <button
                        key={preset.label}
                        className="button-ghost"
                        onClick={() => {
                          const mode = safeDraft.theme === 'dark' ? 'dark' : 'light';
                          const root = document.documentElement;
                          applyThemePreset(preset, mode, root);
                          const vars = getPresetVars(preset, mode);
                          update('themeVars', vars);
                          update('theme', mode);
                          update('themePresetName', preset.label);
                          update('chatBackground', v.chatBg);
                          update('voice', preset.voice);
                        }}
                        style={{
                          fontSize: 14,
                          padding: '10px 20px',
                          border: safeDraft.themePresetName === preset.label
                            ? '2px solid ' + v.primary
                            : '1px solid ' + v.primary + '40',
                          background: v.primary + '25',
                          boxShadow: safeDraft.themePresetName === preset.label
                            ? '0 0 0 1px ' + v.primary + '60'
                            : 'none',
                          borderRadius: 8,
                        }}
                      >
                        {preset.label}
                      </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 伴侣设置 */}
              <div className="settings-section" ref={setSectionRef('partner')}>
                <div className="section-title">{safeDraft.language === 'zh-CN' ? '👫 伴侣设置' : '👫 Partner Settings'}</div>
                <div className="section-sub">{safeDraft.language === 'zh-CN' ? '切换男友/女友模式，改变默认人格和语音' : 'Switch between boyfriend/girlfriend mode'}</div>
                <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                  <button
                    className={gender === 'female' ? 'button-primary' : 'button-ghost'}
                    onClick={() => onGenderSwitch?.('female')}
                    style={{ flex: 1, padding: '14px 20px', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  >
                    👧 {safeDraft.language === 'zh-CN' ? '女友模式' : 'Girlfriend'}
                  </button>
                  <button
                    className={gender === 'male' ? 'button-primary' : 'button-ghost'}
                    onClick={() => onGenderSwitch?.('male')}
                    style={{ flex: 1, padding: '14px 20px', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  >
                    👦 {safeDraft.language === 'zh-CN' ? '男友模式' : 'Boyfriend'}
                  </button>
                </div>
                <div className="hint" style={{ marginTop: 12 }}>
                  {safeDraft.language === 'zh-CN'
                    ? '切换模式后，默认人格会自动更改。你也可以在人格管理中创建自定义人格。'
                    : 'Switching mode changes the default persona. You can also create custom personas.'}
                </div>
              </div>

              <div className="settings-section" ref={setSectionRef('skills')}>
                <div className="section-title">{t('skills', safeDraft.language)}</div>
                <div className="section-sub">对齐 OpenClaw Skills 体系，支持启用/停用与导入。</div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('skillsDir', safeDraft.language)}</div>
                    <input
                      className="input"
                      value={safeDraft.skillsDir}
                      onChange={(e) => update('skillsDir', e.target.value)}
                    />
                    <button
                      className="button-ghost"
                      style={{ marginTop: 4, fontSize: 12, padding: '2px 8px' }}
                      onClick={() => update('skillsDir', './data/aigf/skills')}
                    >
                      使用软件目录
                    </button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                    <button className="button-ghost" onClick={handleScanSkills}>{t('scanSkills', safeDraft.language)}</button>
                  </div>
                </div>
                <div className="list-card">
                  {safeSkills.map((skill) => {
                    const translation = getSkillTranslation(skill.id, safeDraft.language);
                    return (
                      <div className="list-row" key={skill.id}>
                        <div>
                          <div className="row-title">{translation.name}</div>
                          <div className="hint">{translation.description}</div>
                        </div>
                        <button className={skill.enabled ? 'button-primary' : 'button-ghost'} onClick={() => toggleSkill(skill.id)}>
                          {skill.enabled ? t('enabled', safeDraft.language) : t('disabled', safeDraft.language)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 表情包管理 */}
              <div className="settings-section">
                <div className="section-title">{safeDraft.language === 'zh-CN' ? '表情包管理' : 'Stickers'}</div>
                <div className="section-sub">{safeDraft.language === 'zh-CN' ? '通过聊天中发送图片并点击「+ 添加表情」来添加。AI 会自动识别图片内容。' : 'Send images in chat and click "+ Add" to create stickers.'}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: 8 }}>
                  {(safeDraft.userStickers || []).map((sticker) => (
                    <div key={sticker.id} style={{ position: 'relative', textAlign: 'center' }}>
                      <img
                        src={sticker.imageUrl}
                        alt={sticker.aiTag}
                        style={{
                          width: '100%',
                          height: 80,
                          objectFit: 'cover',
                          borderRadius: 8,
                          border: '1px solid var(--color-border)',
                        }}
                      />
                      <div style={{ fontSize: 11, color: 'var(--color-subtext)', marginTop: 2 }}>{sticker.aiTag}</div>
                      <button
                        onClick={() => {
                          const updated = (safeDraft.userStickers || []).filter((s) => s.id !== sticker.id);
                          update('userStickers', updated);
                        }}
                        style={{
                          position: 'absolute',
                          top: 2,
                          right: 2,
                          width: 18,
                          height: 18,
                          borderRadius: '50%',
                          background: 'rgba(0,0,0,0.5)',
                          color: '#fff',
                          border: 'none',
                          fontSize: 10,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: 1,
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                {(!safeDraft.userStickers || safeDraft.userStickers.length === 0) && (
                  <div style={{ fontSize: 12, color: 'var(--color-subtext)', textAlign: 'center', padding: '16px 0' }}>
                    {safeDraft.language === 'zh-CN' ? '还没有表情包' : 'No stickers yet'}
                  </div>
                )}
              </div>

              <div className="settings-section" ref={setSectionRef('channels')}>
                <div className="section-title">{t('channels', safeDraft.language)}</div>
                <div className="section-sub">与 OpenClaw Channels 对齐的会话入口。</div>
                <div className="list-card">
                  {safeChannels.map((c) => {
                    const translation = getChannelTranslation(c.id, safeDraft.language);
                    return (
                      <div className="list-row" key={c.id}>
                        <div>
                          <div className="row-title">{translation.name}</div>
                          <div className="hint">{translation.description}</div>
                        </div>
                        <button className={c.enabled ? 'button-primary' : 'button-ghost'} onClick={() => toggleChannel(c.id)}>
                          {c.enabled ? t('enabled', safeDraft.language) : t('disabled', safeDraft.language)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="settings-section" ref={setSectionRef('integrations')}>
                <div className="section-title">{t('integrations', safeDraft.language)}</div>
                <div className="section-sub">支持 OpenClaw 飞书、Telegram、QQ、Discord、Slack 等连接（不含微信）。</div>
                <div className="list-card">
                  {safeIntegrations.map((c) => {
                    const translation = getIntegrationTranslation(c.id, safeDraft.language);
                    return (
                      <div className="list-row" key={c.id}>
                        <div>
                          <div className="row-title">{translation.name}</div>
                          <div className="hint">{translation.description}</div>
                        </div>
                        <button className={c.enabled ? 'button-primary' : 'button-ghost'} onClick={() => toggleIntegration(c.id)}>
                          {c.enabled ? t('connected', safeDraft.language) : t('notConnected', safeDraft.language)}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="section-sub" style={{ marginTop: 8 }}>选择一个平台进行配置与测试。</div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('platform', safeDraft.language)}</div>
                    <select className="input" value={activeIntegration} onChange={(e) => setActiveIntegration(e.target.value)}>
                      {safeIntegrations.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                    <button className="button-ghost" onClick={handleTestIntegration}>{t('testConnection', safeDraft.language)}</button>
                    <button className="button-primary" onClick={handleConnectIntegration} disabled={activeConfig.connected}>{t('connect', safeDraft.language)}</button>
                    <button className="button-ghost" onClick={handleDisconnectIntegration} disabled={!activeConfig.connected}>{t('disconnect', safeDraft.language)}</button>
                  </div>
                </div>
                <div className="grid-2">
                  {integrationFields.map((f) => (
                    <div key={f.key}>
                      <div className="field-label">{f.label}</div>
                      <input
                        className="input"
                        value={activeConfig.fields[f.key] || ''}
                        onChange={(e) => updateIntegrationField(activeIntegration, f.key, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
                {connectStatus && <div className="hint">{connectStatus}</div>}

                {/* 外部会话默认人格配置 */}
                <div className="section-sub" style={{ marginTop: 16 }}>
                  {safeDraft.language === 'zh-CN' ? '外部会话默认人格/会话' : 'External Session Default Persona/Conversation'}
                </div>
                <div className="hint" style={{ marginBottom: 8 }}>
                  {safeDraft.language === 'zh-CN'
                    ? '为每个启用的集成设置默认人格和会话，来自该平台的消息将自动使用对应的配置。'
                    : 'Set default persona and conversation for each enabled integration.'}
                </div>
                <div className="list-card">
                  {safeIntegrations.filter((i) => i.enabled).map((integration) => {
                    const mapping = (safeDraft.externalSessions ?? []).find((s) => s.channelId === integration.id);
                    const personaId = mapping?.personaId ?? '';
                    const convId = mapping?.conversationId ?? '';
                    const enabled = mapping?.enabled ?? false;
                    const translation = getIntegrationTranslation(integration.id, safeDraft.language);
                    return (
                      <div key={integration.id} style={{ padding: '10px 14px', borderBottom: '1px solid var(--color-border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                          <div className="row-title">{translation.name}</div>
                          <button
                            className={enabled ? 'button-primary' : 'button-ghost'}
                            onClick={() => updateExternalSession(integration.id, 'enabled', !enabled)}
                            style={{ fontSize: 12, padding: '4px 12px' }}
                          >
                            {enabled ? (safeDraft.language === 'zh-CN' ? '已映射' : 'Mapped') : (safeDraft.language === 'zh-CN' ? '映射' : 'Map')}
                          </button>
                        </div>
                        <div className="grid-2">
                          <div>
                            <div className="field-label">{safeDraft.language === 'zh-CN' ? '默认人格' : 'Default Persona'}</div>
                            <select
                              className="input"
                              value={personaId}
                              onChange={(e) => updateExternalSession(integration.id, 'personaId', e.target.value)}
                              disabled={!enabled}
                            >
                              <option value="">{safeDraft.language === 'zh-CN' ? '不指定' : 'Not set'}</option>
                              {(defaultState().personas ?? []).map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <div className="field-label">{safeDraft.language === 'zh-CN' ? '默认会话' : 'Default Conversation'}</div>
                            <input
                              className="input"
                              value={convId}
                              onChange={(e) => updateExternalSession(integration.id, 'conversationId', e.target.value)}
                              placeholder={safeDraft.language === 'zh-CN' ? '留空自动创建' : 'Leave empty to auto-create'}
                              disabled={!enabled}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {safeIntegrations.filter((i) => i.enabled).length === 0 && (
                    <div style={{ padding: 16, textAlign: 'center', color: 'var(--color-subtext)', fontSize: 12 }}>
                      {safeDraft.language === 'zh-CN' ? '请先启用至少一个集成' : 'Enable at least one integration first'}
                    </div>
                  )}
                </div>
              </div>

              <div className="settings-section" ref={setSectionRef('logs')}>
                <div className="section-title">{t('logs', safeDraft.language)}</div>
                <div className="section-sub">查看本地心跳与系统日志（仅桌面端）。</div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('logType', safeDraft.language)}</div>
                    <select className="input" value={logName} onChange={(e) => setLogName(e.target.value)}>
                      {logOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                    <button className="button-ghost" onClick={refreshLog}>{t('refresh', safeDraft.language)}</button>
                  </div>
                </div>
                <textarea
                  className="log-view"
                  readOnly
                  value={logText}
                  placeholder="暂无日志"
                />
                {logStatus && <div className="hint">{logStatus}</div>}
              </div>

              {/* 重置板块 */}
              <div className="settings-section" ref={setSectionRef('reset')}>
                <div className="section-title">{safeDraft.language === 'zh-CN' ? '🔄 重置' : '🔄 Reset'}</div>
                <div className="section-sub">{safeDraft.language === 'zh-CN' ? '各项重置操作均需二次确认' : 'All reset operations require confirmation'}</div>
                <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
                  <div style={{ padding: 16, border: '1px solid var(--color-border)', borderRadius: 12 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                      {safeDraft.language === 'zh-CN' ? '🗑️ 清除所有数据（恢复出厂设置）' : '🗑️ Factory Reset'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-subtext)', marginBottom: 10 }}>
                      {safeDraft.language === 'zh-CN' ? '将清除所有聊天记录、记忆、人格卡和设置，恢复到全新状态。' : 'Clear all chats, memories, personas and settings.'}
                    </div>
                    <button
                      className="button-ghost"
                      style={{ color: '#EF4444', borderColor: '#EF4444' }}
                      onClick={() => {
                        if (window.confirm(safeDraft.language === 'zh-CN' ? '⚠️ 确定要清除所有数据吗？此操作不可撤销！' : '⚠️ Are you sure? This cannot be undone!')) {
                          onResetAll?.();
                          onClose();
                        }
                      }}
                    >
                      {safeDraft.language === 'zh-CN' ? '恢复出厂设置' : 'Factory Reset'}
                    </button>
                  </div>

                  <div style={{ padding: 16, border: '1px solid var(--color-border)', borderRadius: 12 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                      {safeDraft.language === 'zh-CN' ? '💬 清除所有聊天记录' : '💬 Clear All Chats'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-subtext)', marginBottom: 10 }}>
                      {safeDraft.language === 'zh-CN' ? '仅清除所有会话和消息，保留设置和人格卡。' : 'Clear all conversations and messages only.'}
                    </div>
                    <button
                      className="button-ghost"
                      onClick={() => {
                        if (window.confirm(safeDraft.language === 'zh-CN' ? '确定要清除所有聊天记录吗？' : 'Clear all chat records?')) {
                          onClearChats?.();
                        }
                      }}
                    >
                      {safeDraft.language === 'zh-CN' ? '清除聊天记录' : 'Clear Chats'}
                    </button>
                  </div>

                  <div style={{ padding: 16, border: '1px solid var(--color-border)', borderRadius: 12 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                      {safeDraft.language === 'zh-CN' ? '🧠 清除所有记忆' : '🧠 Clear All Memories'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-subtext)', marginBottom: 10 }}>
                      {safeDraft.language === 'zh-CN' ? '清除所有 AI 记忆数据，聊天记录不受影响。' : 'Clear all AI memories. Chats are not affected.'}
                    </div>
                    <button
                      className="button-ghost"
                      onClick={() => {
                        if (window.confirm(safeDraft.language === 'zh-CN' ? '确定要清除所有记忆吗？' : 'Clear all memories?')) {
                          onClearMemories?.();
                        }
                      }}
                    >
                      {safeDraft.language === 'zh-CN' ? '清除记忆' : 'Clear Memories'}
                    </button>
                  </div>

                  <div style={{ padding: 16, border: '1px solid var(--color-border)', borderRadius: 12 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                      {safeDraft.language === 'zh-CN' ? '⚙️ 重置所有设置' : '⚙️ Reset All Settings'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-subtext)', marginBottom: 10 }}>
                      {safeDraft.language === 'zh-CN' ? '恢复所有设置到默认值，聊天记录和记忆不受影响。' : 'Reset all settings to defaults.'}
                    </div>
                    <button
                      className="button-ghost"
                      onClick={() => {
                        if (window.confirm(safeDraft.language === 'zh-CN' ? '确定要重置所有设置吗？' : 'Reset all settings?')) {
                          onResetSettings?.();
                          onClose();
                        }
                      }}
                    >
                      {safeDraft.language === 'zh-CN' ? '重置设置' : 'Reset Settings'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="settings-section" ref={setSectionRef('advanced')}>
                <div className="section-title">{t('advanced', safeDraft.language)}</div>
                <div className="grid-2">
                  <div>
                    <div className="field-label">{t('temperature', safeDraft.language)}</div>
                    <input
                      className="input"
                      type="number"
                      value={safeDraft.temperature}
                      onChange={(e) => update('temperature', Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <div className="field-label">{t('maxTokens', safeDraft.language)}</div>
                    <input
                      className="input"
                      type="number"
                      value={safeDraft.maxTokens}
                      onChange={(e) => update('maxTokens', Number(e.target.value))}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-section" ref={setSectionRef('about')}>
                <div className="section-title">
                  {safeDraft.language === 'zh-CN' ? '关于 AIGF' : 'About AIGF'}
                </div>
                
                <div style={{ display: 'grid', gap: 16 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 8, color: 'var(--color-primary)' }}>
                      AIGF - AI Girlfriend
                    </div>
                    <div style={{ color: 'var(--color-subtext)', fontSize: 14, lineHeight: 1.6 }}>
                      {safeDraft.language === 'zh-CN' 
                        ? '一款基于 Tauri + React 构建的桌面端 AI 伴侣应用，支持离线记忆、多角色切换和语音对话。'
                        : 'A desktop AI companion app built with Tauri + React, featuring offline memory, multi-persona support, and voice chat.'}
                    </div>
                  </div>

                  <div style={{ border: '1px solid var(--color-border)', borderRadius: 12, padding: 14 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>
                      {safeDraft.language === 'zh-CN' ? '版本信息' : 'Version Info'}
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--color-subtext)' }}>
                      <div>Version: 0.1.0</div>
                      <div>Build: 2026.03</div>
                      <div>Framework: Tauri 1.5 + React 18</div>
                    </div>
                  </div>

                  <div style={{ border: '1px solid var(--color-border)', borderRadius: 12, padding: 14 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>
                      {safeDraft.language === 'zh-CN' ? '技术栈' : 'Tech Stack'}
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--color-subtext)', display: 'grid', gap: 6 }}>
                      <div>⚡ Tauri - 跨平台桌面框架</div>
                      <div>⚛️ React + TypeScript - 前端框架</div>
                      <div>🎨 Vite - 构建工具</div>
                      <div>🗣️ Edge TTS - 语音合成</div>
                      <div>🧠 OpenRouter / OpenAI - AI 对话</div>
                    </div>
                  </div>

                  <div style={{ border: '1px solid var(--color-border)', borderRadius: 12, padding: 14 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>
                      {safeDraft.language === 'zh-CN' ? '语音技术致谢' : 'Voice Technology Credits'}
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--color-subtext)', lineHeight: 1.6 }}>
                      {safeDraft.language === 'zh-CN' ? (
                        <>
                          本应用的语音合成功能基于{' '}
                          <a href="https://github.com/wangwangit/tts" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>
                            Edge TTS
                          </a>
                          项目，这是一个由{' '}
                          <a href="https://github.com/wangwangit" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>
                            @wangwangit
                          </a>
                          开发的微软 Edge 在线语音合成服务，可以免费使用，无需 API 密钥。
                          感谢{' '}
                          <a href="https://github.com/wangwangit/tts" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>
                            wangwangit/tts 项目
                          </a>
                          及其贡献者！
                        </>
                      ) : (
                        <>
                          Voice synthesis powered by{' '}
                          <a href="https://github.com/wangwangit/tts" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>
                            Edge TTS
                          </a>
                          , a free Microsoft Edge TTS service by{' '}
                          <a href="https://github.com/wangwangit" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>
                            @wangwangit
                          </a>
                          . No API key required!
                        </>
                      )}
                    </div>
                    <div style={{ marginTop: 10, display: 'flex', gap: 16, fontSize: 13 }}>
                      <a href="https://github.com/wangwangit/tts" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>
                        ⭐ GitHub
                      </a>
                      <a href="https://tts.wangwangit.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>
                        🌐 API
                      </a>
                    </div>
                  </div>

                  <div style={{ border: '1px solid var(--color-border)', borderRadius: 12, padding: 14 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>
                      {safeDraft.language === 'zh-CN' ? '开源致谢' : 'Open Source Credits'}
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--color-subtext)', lineHeight: 1.6 }}>
                      {safeDraft.language === 'zh-CN' ? (
                        <>
                          本项目使用了以下开源技术：
                          <ul style={{ marginTop: 8, paddingLeft: 20, display: 'grid', gap: 4 }}>
                            <li><a href="https://tauri.app" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>Tauri</a> - 构建桌面应用</li>
                            <li><a href="https://react.dev" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>React</a> - UI 框架</li>
                            <li><a href="https://vitejs.dev" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>Vite</a> - 构建工具</li>
                            <li><a href="https://github.com/rany2/edge-tts" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)' }}>edge-tts</a> - 语音合成</li>
                          </ul>
                        </>
                      ) : (
                        'Built with Tauri, React, Vite, and edge-tts. MIT License.'
                      )}
                    </div>
                  </div>

                  <div style={{ textAlign: 'center', padding: '10px 0', color: 'var(--color-muted)', fontSize: 12 }}>
                    Made with ❤️ | © 2026 AIGF
                  </div>
                </div>
              </div>
            </div>
            <div className="settings-footer">
              <button className="button-ghost" onClick={() => setDraft(safeDraft)}>{t('reset', safeDraft.language)}</button>
              <button
                className="button-primary"
                onClick={() => {
                  onSave(safeDraft);
                  onClose();
                }}
              >
                {t('save', safeDraft.language)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

