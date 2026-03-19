import React, { useEffect, useMemo, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { TopBar } from './components/TopBar';
import { SideNav } from './components/SideNav';
import { ChatPane } from './components/ChatPane';
import { __pendingImages, __clearPendingImages } from './components/Composer';
import { MemoryDrawer } from './components/MemoryDrawer';
import { SettingsModal } from './components/SettingsModal';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PersonaModal } from './components/PersonaModal';
import { loadStateAsync, saveStateAsync } from './persistence';
import type { AppState, MemoryItem, Message, Settings } from './types';
import { appendMessage, heartbeat, isTauri, ttsSpeak, writeMemorySnapshot } from './tauriClient';
import { updateAffinity, getCurrentExp } from './affinity';
import { themePresets, applyThemePreset, getPresetVars } from './themePresets';
import { defaultState } from './seed';
import { canRecognize, canSpeak, speak, stopSpeaking } from './audio';
import { edgeTtsSpeak } from './edgeTtsClient';
import { fetchChatCompletion, buildContextMessages, fetchSuggestions, tagImageWithAI } from './aiClient';
import { parseStickerFromText, stripStickerMarkers } from './stickers';
import { indexMemory, searchMemory, summarizeConversation } from './memoryClient';
import { sendDingtalkMessage } from './integrationClient';
import { ErrorBoundary } from './components/ErrorBoundary';
import { logger, initErrorCapture } from './logger';
import { t } from './i18n';

function App() {
  const [state, setState] = useState<AppState>(() => defaultState());
  const [hydrated, setHydrated] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsSection, setSettingsSection] = useState<string | undefined>(undefined);
  const [draft, setDraft] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [currentEmotion, setCurrentEmotion] = useState('express');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [affinityExp, setAffinityExp] = useState(getCurrentExp(state.activePersonaId));
  const [listening, setListening] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [personaModalOpen, setPersonaModalOpen] = useState(false);
  const [editingPersonaId, setEditingPersonaId] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const recognitionRef = useRef<any>(null);
  const stateRef = useRef<AppState>(state);
  const lastHeartbeatMessageId = useRef<string | null>(null);
  const lastSummaryAtRef = useRef<Record<string, number>>({});
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const [pendingStickers, setPendingStickers] = useState<Message[]>([]);

  useEffect(() => {
    initErrorCapture();
    loadStateAsync().then((loaded) => {
      setState(loaded);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveStateAsync(state);
  }, [state, hydrated]);

  // Apply theme CSS variables from settings
  useEffect(() => {
    const vars = state.settings.themeVars;
    if (vars && typeof vars === 'object') {
      const root = document.documentElement;
      Object.entries(vars).forEach(([key, value]) => {
        root.style.setProperty(key, value as string);
      });
      root.setAttribute('data-theme', state.settings.theme);
    }
  }, [state.settings.themeVars, state.settings.theme]);

  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | null = null;
    listen('integration_message', (event) => {
      const payload = event.payload as any;
      if (!payload) return;
      const conversationId = payload.conversationId as string;
      const conversationTitle = payload.conversationTitle as string;
      const text = payload.text as string;
      const sender = payload.sender as string;
      const ts = formatExternalTimestamp(payload.ts as string);

      // TODO: 外部会话默认人格/会话映射
      // 根据 payload.channelId（如 'dingtalk'、'telegram'）查找 externalSessions 配置
      // const sessionMapping = state.settings.externalSessions?.find(
      //   (s) => s.channelId === payload.platform && s.enabled
      // );
      // const personaId = sessionMapping?.personaId || state.activePersonaId;
      // const mappedConversationId = sessionMapping?.conversationId || conversationId;
      // 后续使用 personaId 作为人格，mappedConversationId 作为会话 ID

      const message: Message = {
        id: `ext_${Date.now()}`,
        speaker: 'user',
        text: `${sender}: ${text}`,
        ts,
        emotion: 'external',
      };

      setState((prev) => {
        const exists = prev.conversations.some((c) => c.id === conversationId);
        const nextConversations = exists
          ? prev.conversations.map((c) =>
              c.id === conversationId ? { ...c, last: ts, title: conversationTitle } : c
            )
          : [{ id: conversationId, title: conversationTitle, last: ts }, ...prev.conversations];

        const current = prev.messagesByConversation[conversationId] ?? [];
        return {
          ...prev,
          conversations: nextConversations,
          messagesByConversation: {
            ...prev.messagesByConversation,
            [conversationId]: [...current, message],
          },
          memories: updateMemories(prev.memories, conversationId, prev.activePersonaId, [message]),
        };
      });

      appendMessage(conversationId, message);
      indexMemory(state.settings, conversationId, state.activePersonaId, message);
    }).then((off) => {
      unlisten = off;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }, [state.settings, state.activePersonaId]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    document.body.dataset.theme = state.settings.theme;
    if (state.settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state.settings.theme]);

  useEffect(() => {
    if (!voiceEnabled) {
      stopSpeaking();
      stopTtsAudio();
    }
  }, [voiceEnabled]);

  const activeMessages = state.messagesByConversation[state.activeConversationId] ?? [];

  useEffect(() => {
    lastHeartbeatMessageId.current = null;
  }, [state.activeConversationId]);

  // Fetch AI suggestions when messages change
  useEffect(() => {
    if (!state.settings.providerUrl || !state.settings.model) return;
    if (activeMessages.length === 0) {
      setAiSuggestions([]);
      return;
    }

    // Debounce suggestion fetching
    const timer = setTimeout(() => {
      setSuggestionsLoading(true);
      fetchSuggestions(state.settings, activeMessages, state.settings.language)
        .then((suggestions) => {
          setAiSuggestions(suggestions);
        })
        .catch(() => {
          setAiSuggestions([]);
        })
        .finally(() => {
          setSuggestionsLoading(false);
        });
    }, 1000);

    return () => clearTimeout(timer);
  }, [activeMessages.length, state.activeConversationId, state.settings]);
  const sortedConversations = useMemo(() => {
    return [...state.conversations]
      .filter((c) => c.personaId === state.activePersonaId) // 只显示当前人格的会话
      .sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        return a.title.localeCompare(b.title);
      });
  }, [state.conversations, state.activePersonaId]);
  const sortedPersonas = useMemo(() => {
    return [...state.personas].sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      return a.name.localeCompare(b.name);
    });
  }, [state.personas]);
  const messageCount = useMemo(
    () => Object.values(state.messagesByConversation).reduce((sum, list) => sum + list.length, 0),
    [state.messagesByConversation]
  );
  const memories = useMemo(
    () =>
      rankMemories(state.memories)
        .filter((m) => m.personaId === state.activePersonaId)
        .slice(0, 12),
    [state.memories, state.activePersonaId]
  );
  
  // Use AI suggestions if available, fallback to local
  const localSuggestions = useMemo(
    () => buildNextSuggestions(activeMessages, memories, state.settings.language),
    [activeMessages, memories, state.settings.language]
  );
  const suggestions = aiSuggestions.length > 0 ? aiSuggestions : localSuggestions;
  
  const activePersona = state.personas.find((p) => p.id === state.activePersonaId) ?? state.personas[0] ?? null;

  function updateState(next: Partial<AppState>) {
    setState((prev) => ({ ...prev, ...next }));
  }

  function handleSelectConversation(id: string) {
    updateState({ activeConversationId: id });
  }

  function handleNewConversation() {
    const id = `c_${Date.now()}`;
    const title = `New conversation ${state.conversations.length + 1}`;
    updateState({
      conversations: [{ id, title, last: 'Just now', personaId: state.activePersonaId }, ...state.conversations],
      messagesByConversation: { ...state.messagesByConversation, [id]: [] },
      activeConversationId: id,
    });
  }

  function handleSelectPersona(id: string) {
    const persona = state.personas.find((p) => p.id === id);
    const patch: Partial<AppState> = { activePersonaId: id };
    // 如果该人格有专属声音，切换过去
    if (persona?.voice) {
      patch.settings = { ...state.settings, voice: persona.voice };
    }
    // 如果该人格没有会话，自动创建第一个
    const personaConversations = state.conversations.filter((c) => c.personaId === id);
    if (personaConversations.length === 0) {
      const newId = `c_${Date.now()}`;
      const title = `${persona?.name ?? 'New'} 的对话`;
      patch.conversations = [
        { id: newId, title, last: '刚刚', personaId: id },
        ...state.conversations,
      ];
      patch.messagesByConversation = { ...state.messagesByConversation, [newId]: [] };
      patch.activeConversationId = newId;
    } else {
      patch.activeConversationId = personaConversations[0].id;
    }
    updateState(patch);
  }

  function handleNewPersona() {
    setEditingPersonaId(null);
    setPersonaModalOpen(true);
  }

  function handleEditPersona(id: string) {
    setEditingPersonaId(id);
    setPersonaModalOpen(true);
  }

  function handlePinConversation(id: string) {
    updateState({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, pinned: !c.pinned } : c
      ),
    });
  }

  function handleDeleteConversation(id: string) {
    const remaining = state.conversations.filter((c) => c.id !== id);
    const nextConversations = remaining.length ? remaining : [{ id: `c_${Date.now()}`, title: 'New conversation 1', last: 'Just now', pinned: false }];
    const nextActive = state.activeConversationId === id ? nextConversations[0].id : state.activeConversationId;
    const nextMessages = { ...state.messagesByConversation };
    delete nextMessages[id];
    updateState({
      conversations: nextConversations,
      activeConversationId: nextActive,
      messagesByConversation: nextMessages,
    });
  }

  function handlePinPersona(id: string) {
    updateState({
      personas: state.personas.map((p) =>
        p.id === id ? { ...p, pinned: !p.pinned } : p
      ),
    });
  }

  function handleDeletePersona(id: string) {
    const remaining = state.personas.filter((p) => p.id !== id);
    if (!remaining.length) return;
    const nextActive = state.activePersonaId === id ? remaining[0].id : state.activePersonaId;
    updateState({
      personas: remaining,
      activePersonaId: nextActive,
    });
  }

  function handleRenameConversation(id: string) {
    const target = state.conversations.find((c) => c.id === id);
    if (!target) return;
    const next = window.prompt('重命名会话', target.title);
    if (!next || !next.trim()) return;
    updateState({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, title: next.trim() } : c
      ),
    });
  }

  function stopTtsAudio() {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
      ttsAudioRef.current = null;
    }
  }

  /** 去除 emoji 和特殊 Unicode 符号，避免被 TTS 朗读 */
  function stripEmoji(text: string): string {
    return text
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')     // markdown 图片（包括 base64 图片）
      .replace(/\[表情包:\s*\w+\]/g, '')         // 表情包标记
      .replace(/[\u{1F300}-\u{1F9FF}]/gu, '')   // 杂项符号、表情
      .replace(/[\u{2600}-\u{27BF}]/gu, '')     // 杂项符号
      .replace(/[\u{FE00}-\u{FE0F}]/gu, '')     // 变体选择符
      .replace(/[\u{200D}]/gu, '')              // 零宽连接符
      .replace(/[\u{1F000}-\u{1FFFF}]/gu, '')   // 补充表情
      .replace(/[\u{2702}-\u{27B0}]/gu, '')     // 装饰符号
      .replace(/[\u{E000}-\u{F8FF}]/gu, '')     // 私用区
      .replace(/\p{Emoji_Presentation}/gu, '')  // Emoji 表示符
      .replace(/\s{2,}/g, ' ')                  // 多余空格压缩
      .trim();
  }

  async function playTts(text: string) {
    if (!voiceEnabled) return;
    const cleanText = stripEmoji(text);

    // Edge TTS：调用免费在线语音合成，浏览器和桌面端都支持
    if (state.settings.ttsProvider === 'edge') {
      const dataUrl = await edgeTtsSpeak({
        input: cleanText,
        voice: state.settings.voice || 'zh-CN-XiaoxiaoNeural',
        speed: state.settings.ttsSpeed ?? 1,
      });
      if (dataUrl) {
        stopTtsAudio();
        const audio = new Audio(dataUrl);
        ttsAudioRef.current = audio;
        await audio.play().catch(() => null);
        return;
      }
      // Edge TTS 失败时降级到浏览器内置语音
    }

    // OpenAI TTS：仅桌面端（Tauri）
    if (state.settings.ttsProvider === 'openai' && isTauri()) {
      const res = await ttsSpeak({ settings: state.settings, input: cleanText });
      if (res?.dataUrl) {
        stopTtsAudio();
        const audio = new Audio(res.dataUrl);
        ttsAudioRef.current = audio;
        await audio.play().catch(() => null);
        return;
      }
    }

    // 兜底：浏览器内置 SpeechSynthesis（人机声音）
    if (canSpeak()) {
      speak(cleanText, state.settings.voice);
    }
  }

  function handleSaveSettings(next: Settings) {
    updateState({ settings: next });
  }

  // 重置功能处理函数
  function handleResetAll() {
    const fresh = defaultState();
    fresh.hasOnboarded = false;
    setState(fresh);
    saveStateAsync(fresh);
  }
  function handleClearChats() {
    setState((prev) => {
      const next = {
        ...prev,
        conversations: [],
        messagesByConversation: {},
        activeConversationId: '',
      };
      saveStateAsync(next);
      return next;
    });
  }
  function handleClearMemories() {
    setState((prev) => {
      const next = { ...prev, memories: [] };
      saveStateAsync(next);
      return next;
    });
  }
  function handleResetSettings() {
    setState((prev) => {
      const freshSettings = defaultState().settings;
      const next = { ...prev, settings: freshSettings };
      saveStateAsync(next);
      return next;
    });
  }
  function handleGenderSwitch(gender: 'male' | 'female') {
    const targetPersonaId = gender === 'male' ? 'p_male_default' : 'p1';
    const defaultVoice = gender === 'male' ? 'zh-CN-YunxiNeural' : 'zh-CN-XiaoxiaoNeural';
    updateState({
      gender,
      activePersonaId: targetPersonaId,
      settings: { ...state.settings, voice: defaultVoice },
    });
  }

  function handleFinishOnboarding() {
    updateState({ hasOnboarded: true });
  }
  function handleWizardStepClick(step: string) {
    if (step.startsWith('gender:')) {
      const gender = step.replace('gender:', '') as 'male' | 'female';
      // 根据性别切换默认人格
      const targetPersonaId = gender === 'male' ? 'p_male_default' : 'p1';
      const defaultVoice = gender === 'male' ? 'zh-CN-YunxiNeural' : 'zh-CN-XiaoxiaoNeural';
      updateState({
        gender,
        activePersonaId: targetPersonaId,
        settings: { ...state.settings, voice: defaultVoice },
      });
      return;
    }
    if (step === 'persona') {
      setPersonaModalOpen(true);
    } else {
      setSettingsSection(step);
      setShowSettings(true);
    }
  }

  function handleSend() {
    // 检查 Composer 有没有 pending 图片要一起发送
    let finalText = draft.trim();
    let pendingStickerIds: string[] = [];
    if (__pendingImages.length > 0) {
      for (const img of __pendingImages) {
        if (img.startsWith('sticker:')) {
          const stickerId = img.split(':')[1];
          pendingStickerIds.push(stickerId);
        } else {
          finalText = (finalText ? finalText + '\n' : '') + `![image](${img})`;
        }
      }
      __clearPendingImages();
    }
    if (!finalText && pendingStickerIds.length === 0 && pendingStickers.length === 0) return;
    if (!state.settings.providerUrl || !state.settings.model) {
      setShowSettings(true);
      return;
    }
    const conversationId = state.activeConversationId;
    const timestamp = timeLabel();

    // 收集 sticker 消息（只显示 UI，不触发 AI 回复）
    const newStickerMessages: Message[] = [];
    for (const sid of pendingStickerIds) {
      const stickerMsg: Message = {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        speaker: 'user',
        text: `[表情包:${sid}]`,
        ts: timestamp,
        emotion: currentEmotion,
        sticker: sid,
      };
      newStickerMessages.push(stickerMsg);
    }
    // 合并已有挂起的 sticker + 新 sticker
    const allPendingStickers = [...pendingStickers, ...newStickerMessages];
    // 把挂起的 sticker 文本合并到 finalText 前面
    if (allPendingStickers.length > 0) {
      const stickerTexts = allPendingStickers.map((s) => s.text).join('\n');
      finalText = finalText ? `${stickerTexts}\n${finalText}` : stickerTexts;
    }

    const userMessage: Message = {
      id: `m_${Date.now()}`,
      speaker: 'user',
      text: finalText,
      ts: timestamp,
      emotion: currentEmotion,
      replyTo: replyToId || undefined,
    };

    const pendingId = `m_${Date.now() + 1}`;
    // UI 显示：去重后的 sticker（避免 onStickerSend 已经加过的重复显示）+ 文字消息
    // 用 state 中最新的 messages（非 activeMessages 闭包值，避免 stale）
    const currentMessages = state.messagesByConversation[conversationId] || [];
    const existingIds = new Set(currentMessages.map((m) => m.id));
    const stickersToAdd = allPendingStickers.filter((m) => !existingIds.has(m.id));
    const recentMessages = [...currentMessages, ...stickersToAdd, userMessage];
    const nextMemories = updateMemories(
      state.memories,
      conversationId,
      state.activePersonaId,
      [userMessage]
    );
    updateState({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: recentMessages,
      },
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, last: timestamp } : c
      ),
      memories: nextMemories,
    });
    setDraft('');
    setReplyToId(null);
    setPendingStickers([]); // 清除挂起的 sticker
    // 只持久化最终的合并消息（包含 sticker 文本），不单独持久化 sticker
    appendMessage(conversationId, userMessage);
    indexMemory(state.settings, conversationId, state.activePersonaId, userMessage);

    const recent = recentMessages.slice(-12);
    const query = userMessage.text;
    const localMemory = rankMemories(state.memories)
      .filter((m) => m.conversationId === conversationId && m.personaId === state.activePersonaId)
      .slice(0, 4)
      .map((m) => m.title);

    setIsTyping(true);
    requestAiReply({
      conversationId,
      pendingId,
      recent,
      query,
      localMemory,
    });
  }

  function replaceMessage(conversationId: string, messageId: string, next: Message) {
    setState((prev) => {
      const current = prev.messagesByConversation[conversationId] ?? [];
      return {
        ...prev,
        messagesByConversation: {
          ...prev.messagesByConversation,
          [conversationId]: current.map((m) => (m.id === messageId ? next : m)),
        },
      };
    });
  }

  async function requestAiReply(opts: {
    conversationId: string;
    pendingId: string;
    recent: Message[];
    query: string;
    localMemory: string[];
  }) {
    const { conversationId, pendingId, recent, query, localMemory } = opts;
    try {
      const remoteMemory = await memorySearchWithTimeout(
        state.settings,
        query,
        conversationId,
        state.activePersonaId
      );
      const memoryContext = remoteMemory.length ? remoteMemory : localMemory;
      const activePersona = state.personas.find((p) => p.id === state.activePersonaId);
      const profile = activePersona?.profile;
      const messages = await buildContextMessages(memoryContext, recent, activePersona?.name, profile ? profile as Record<string, string> : undefined, state.settings.userStickers?.map(s => ({ id: s.id, aiTag: s.aiTag })));
      const reply = await fetchChatCompletion(state.settings, messages);
      // AI 返回 [no_reply] 表示已读不回，不发送任何消息
      if (reply.trim() === '[no_reply]') return;
      const replyText = reply || 'I am listening.';

      // 按 --- 分隔拆分为多条消息
      const parts = replyText.split(/\n*---\n*/).map((s) => s.trim()).filter(Boolean);
      const baseTime = Date.now();
      const aiMessages: Message[] = parts.map((part, i) => {
        const stickerId = parseStickerFromText(part);
        const strippedText = stickerId ? stripStickerMarkers(part) : part;
        return {
          id: `m_${baseTime}_${i}`,
          speaker: 'ai' as const,
          text: strippedText || '',  // 空文字也保留，MessageList 会渲染 sticker
          ts: timeLabel(),
          emotion: 'care',
          sticker: stickerId,
        };
      });
      aiMessages.forEach((msg) => {
        appendMessage(conversationId, msg);
        // 更新 React 状态让 UI 显示（浏览器模式下 appendMessage 不更新状态）
        setState((prev) => ({
          ...prev,
          messagesByConversation: {
            ...prev.messagesByConversation,
            [conversationId]: [...(prev.messagesByConversation[conversationId] ?? []), msg],
          },
        }));
      });

      if (aiMessages.length > 0) {
        indexMemory(state.settings, conversationId, state.activePersonaId, aiMessages[0]);
      }

      // 更新关系经验（按当前人格）
      const allMessages = state.messagesByConversation[conversationId] ?? [];
      const userCount = allMessages.filter((m) => m.speaker === 'user').length;
      const aiCount = allMessages.filter((m) => m.speaker === 'ai').length + 1;
      const personaMemories = state.memories.filter((m) => m.personaId === state.activePersonaId);
      const stats = updateAffinity(state.activePersonaId, userCount, aiCount, personaMemories.length, 50);
      setAffinityExp(stats.gained);
      if (stats.leveled) {
        console.log(`🎉 关系升级: ${stats.level.label}! (${stats.gained}exp)`);
      }

      if (voiceEnabled && aiMessages.length) {
        const allTexts = aiMessages.map(m => m.text.trim()).filter(Boolean);
        if (allTexts.length) {
          await playTts(allTexts.join('。'));
        }
      }

      // 发送 AI 回复到外部集成（如钉钉）
      if (isTauri()) {
        try {
          const mapping = state.settings.externalSessions.find(
            (s) => s.conversationId === conversationId && s.enabled
          );
          if (mapping) {
            const config = state.settings.integrationConfigs[mapping.channelId];
            if (config?.connected) {
              if (mapping.channelId === 'dingtalk') {
                const webhookUrl = config.fields.webhookUrl;
                if (webhookUrl) {
                  // 只发送纯文本，忽略 sticker 和图片标记
                  const text = aiMessages.map(m => m.text).join('\n').trim();
                  if (text) {
                    await sendDingtalkMessage(webhookUrl, text);
                  }
                }
              }
              // 可以扩展 telegram/discord 等
            }
          }
        } catch (e) {
          console.error('发送到外部集成失败:', e);
        }
      }

      setIsTyping(false);
    } catch (e: any) {
      const errorMsg = e?.message || String(e);
      console.error('AI 回复失败:', errorMsg);
      const aiMessage: Message = {
        id: `m_${Date.now()}`,
        speaker: 'ai',
        text: '❌ 模型调用失败: ' + errorMsg + '\n\n请检查 API 设置是否正确，或稍后重试。',
        ts: timeLabel(),
        emotion: 'care',
      };
      appendMessage(conversationId, aiMessage);
      setState((prev) => ({
        ...prev,
        messagesByConversation: {
          ...prev.messagesByConversation,
          [conversationId]: [...(prev.messagesByConversation[conversationId] ?? []), aiMessage],
        },
      }));
      setIsTyping(false);
    }
  }

  async function memorySearchWithTimeout(
    settings: Settings,
    query: string,
    conversationId: string,
    personaId: string
  ) {
    const timeoutMs = Math.max(0, settings.memorySearchTimeoutMs || 0);
    if (timeoutMs === 0) {
      return [];
    }
    return Promise.race([
      searchMemory(settings, query, conversationId, personaId),
      new Promise<string[]>((resolve) => {
        window.setTimeout(() => resolve([]), timeoutMs);
      }),
    ]);
  }

  function handleVoiceInput() {
    if (!canRecognize()) return;
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!recognitionRef.current) {
      recognitionRef.current = new Recognition();
    }
    const recognition = recognitionRef.current;
    recognition.lang = 'zh-CN';
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const text = event.results?.[0]?.[0]?.transcript ?? '';
      if (text) setDraft((prev) => (prev ? `${prev} ${text}` : text));
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    if (listening) {
      recognition.stop();
      setListening(false);
      return;
    }
    setListening(true);
    recognition.start();
  }

  function handleImageUpload(image: File) {
    // 将图片转换为 base64 并添加到输入框
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setDraft((prev) => {
        const imageTag = `\n![uploaded image](${base64})\n`;
        return prev + imageTag;
      });
    };
    reader.readAsDataURL(image);
  }

  useEffect(() => {
    if (!hydrated) return;
    const intervalMs = Math.max(10, state.settings.heartbeatSec) * 1000;
    const timer = window.setInterval(() => {
      const current = stateRef.current;
      const currentMessages =
        current.messagesByConversation[current.activeConversationId] ?? [];
      const lastMessage = currentMessages[currentMessages.length - 1];

      const updatedMemories = updateMemories(
        current.memories,
        current.activeConversationId,
        current.activePersonaId,
        currentMessages.slice(-8)
      );

      if (lastMessage && lastHeartbeatMessageId.current === lastMessage.id) {
        const snapshot = JSON.stringify({
          ts: new Date().toISOString(),
          conversationId: current.activeConversationId,
          personaId: current.activePersonaId,
          lastMessages: currentMessages.slice(-20),
          memories: updatedMemories.slice(0, current.settings.memorySnapshotLimit || 40),
        });
        heartbeat(snapshot);
        return;
      }

      if (lastMessage) lastHeartbeatMessageId.current = lastMessage.id;
      setState((prev) => ({ ...prev, memories: updatedMemories }));

      const snapshot = JSON.stringify({
        ts: new Date().toISOString(),
        conversationId: current.activeConversationId,
        personaId: current.activePersonaId,
        lastMessages: currentMessages.slice(-20),
        memories: updatedMemories.slice(0, current.settings.memorySnapshotLimit || 40),
      });
      heartbeat(snapshot);
      writeMemorySnapshot(snapshot);

      const key = `${current.activeConversationId}_${current.activePersonaId}`;
      const lastSummaryAt = lastSummaryAtRef.current[key] ?? 0;
      const summaryIntervalMs = Math.max(30, current.settings.memorySummaryIntervalSec || 120) * 1000;
      if (Date.now() - lastSummaryAt > summaryIntervalMs && currentMessages.length >= 8) {
        lastSummaryAtRef.current[key] = Date.now();
        summarizeConversation(
          current.settings,
          current.activeConversationId,
          current.activePersonaId,
          currentMessages.slice(-12)
        );
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hydrated, state.settings.heartbeatSec]);

  return (
    <div className="app-shell">
      <TopBar
        onOpenSettings={() => setShowSettings(true)}
        onRefresh={() => {
          loadStateAsync().then((loaded) => setState(loaded));
          // 重新拉取 AI 建议
          if (activeMessages.length > 0 && state.settings.providerUrl && state.settings.model) {
            setSuggestionsLoading(true);
            fetchSuggestions(state.settings, activeMessages, state.settings.language)
              .then((s) => setAiSuggestions(s))
              .catch(() => setAiSuggestions([]))
              .finally(() => setSuggestionsLoading(false));
          }
        }}
        onToggleTheme={() => {
          const next = state.settings.theme === 'dark' ? 'light' : 'dark';
          const root = document.documentElement;
          // 找到当前预设，用它的 light/dark 配色
          const presetName = state.settings.themePresetName;
          const preset = themePresets.find((p) => p.label === presetName) || themePresets[0];
          applyThemePreset(preset, next, root);
          const vars = getPresetVars(preset, next);
          const v = next === 'dark' ? preset.dark : preset.light;
          updateState({
            settings: {
              ...state.settings,
              theme: next,
              themeVars: vars,
              chatBackground: v.chatBg,
            },
          });
        }}
        theme={state.settings.theme}
        personaName={isTyping ? '正在输入中...' : (activePersona?.name ?? 'Luna')}
        personaMood={activePersona?.mood ?? 'online'}
        voiceEnabled={voiceEnabled}
        onToggleVoice={() => setVoiceEnabled((prev) => !prev)}
        voiceSupported={state.settings.ttsProvider === 'openai' ? true : canSpeak()}
      />
      <div className="app-body">
        <SideNav
          conversations={sortedConversations}
          activeConversationId={state.activeConversationId}
          personas={sortedPersonas}
          activePersonaId={state.activePersonaId}
          onSelectConversation={handleSelectConversation}
          onSelectPersona={handleSelectPersona}
          onNewConversation={handleNewConversation}
          onNewPersona={handleNewPersona}
          onPinConversation={handlePinConversation}
          onDeleteConversation={handleDeleteConversation}
          onRenameConversation={handleRenameConversation}
          onPinPersona={handlePinPersona}
          onDeletePersona={handleDeletePersona}
          onEditPersona={handleEditPersona}
        />
        <ErrorBoundary name="ChatPane">
        <ChatPane
          draft={draft}
          onDraftChange={setDraft}
          onSend={handleSend}
          onRetryMessage={(id) => {
            const convoId = state.activeConversationId;
            const list = state.messagesByConversation[convoId] ?? [];
            const index = list.findIndex((m) => m.id === id);
            if (index === -1) return;
            const userMsg = [...list].slice(0, index).reverse().find((m) => m.speaker === 'user');
            if (!userMsg) return;
            // 删除旧的错误消息
            setState((prev) => {
              const current = prev.messagesByConversation[convoId] ?? [];
              return {
                ...prev,
                messagesByConversation: {
                  ...prev.messagesByConversation,
                  [convoId]: current.filter((m) => m.id !== id),
                },
              };
            });
            // 排除出错的 AI 消息本身，避免错误文本被传给 AI
            const recent = list.slice(Math.max(0, index - 10), index);
            const localMemory = rankMemories(state.memories)
              .filter((m) => m.conversationId === convoId && m.personaId === state.activePersonaId)
              .slice(0, 4)
              .map((m) => m.title);
            setIsTyping(true);
            requestAiReply({
              conversationId: convoId,
              pendingId: id,
              recent,
              query: userMsg.text,
              localMemory,
            });
          }}
          onDeleteMessage={(id) => {
            const convoId = state.activeConversationId;
            setState((prev) => {
              const current = prev.messagesByConversation[convoId] ?? [];
              return {
                ...prev,
                messagesByConversation: {
                  ...prev.messagesByConversation,
                  [convoId]: current.filter((m) => m.id !== id),
                },
              };
            });
          }}
          onSpeakMessage={(id) => {
            const convoId = state.activeConversationId;
            const allMsgs = state.messagesByConversation[convoId] ?? [];
            const idx = allMsgs.findIndex((m) => m.id === id);
            if (idx === -1) return;
            // 收集连续的 AI 消息（多条回复一起读），跳过空文本（纯 sticker）
            const texts: string[] = [];
            for (let i = idx; i < allMsgs.length && allMsgs[i].speaker === 'ai'; i++) {
              if (allMsgs[i].text.trim()) texts.push(allMsgs[i].text.trim());
            }
            if (texts.length === 0) return;
            void playTts(texts.join('。'));
          }}
          onCopyMessage={(id) => {
            const convoId = state.activeConversationId;
            const message = (state.messagesByConversation[convoId] ?? []).find((m) => m.id === id);
            if (!message) return;
            void navigator.clipboard.writeText(message.text);
          }}
          onQuoteMessage={(id) => {
            const convoId = state.activeConversationId;
            const message = (state.messagesByConversation[convoId] ?? []).find((m) => m.id === id);
            if (!message) return;
            setReplyToId(id);
          }}
          messages={activeMessages}
          replyToId={replyToId}
          onClearReply={() => setReplyToId(null)}
          replyPreview={replyToId ? (state.messagesByConversation[state.activeConversationId] ?? []).find((m) => m.id === replyToId) ?? null : null}
          onScrollToMessage={(id: string) => (window as any).__scrollToMessage?.(id)}
          allMessages={activeMessages}
          background={state.settings.chatBackground}
          onVoiceInput={handleVoiceInput}
          listening={listening}
          voiceSupported={canRecognize()}
          emotion={currentEmotion}
          onEmotionChange={setCurrentEmotion}
          showSettings={showSettings}
          showPersonaModal={personaModalOpen}
          userStickers={state.settings.userStickers || []}
          onAddUserSticker={(imageUrl: string) => {
            const newSticker = {
              id: `user_sticker_${Date.now()}`,
              imageUrl,
              aiTag: '',
              searchKeywords: [],
              createdAt: new Date().toISOString(),
            };
            const updatedStickers = [...(state.settings.userStickers || []), newSticker];
            setState((prev) => ({
              ...prev,
              settings: { ...prev.settings, userStickers: updatedStickers },
            }));
            saveStateAsync({ ...state, settings: { ...state.settings, userStickers: updatedStickers } });
          }}
          onStickerSend={(stickerId: string) => {
            const conversationId = state.activeConversationId;
            const timestamp = timeLabel();
            const userSticker = (state.settings.userStickers || []).find((s) => s.id === stickerId);
            const stickerMsg: Message = {
              id: `m_${Date.now()}`,
              speaker: 'user',
              text: userSticker ? `![user sticker](${userSticker.imageUrl})` : `[表情包: ${stickerId}]`,
              ts: timestamp,
              emotion: currentEmotion,
              sticker: userSticker ? undefined : stickerId,
            };
            // 只更新 UI 状态，不触发 AI 回复
            const updatedMessages = [...activeMessages, stickerMsg];
            updateState({
              messagesByConversation: {
                ...state.messagesByConversation,
                [conversationId]: updatedMessages,
              },
              conversations: state.conversations.map((c) =>
                c.id === conversationId ? { ...c, last: timestamp } : c
              ),
            });
            // 加入挂起队列，等用户发送文字消息时一起合并发送
            setPendingStickers((prev) => [...prev, stickerMsg]);
          }}
          onAddSticker={async (imageBase64: string) => {
            try {
              // 调用多模态 AI 识别图片
              const result = await tagImageWithAI(state.settings, imageBase64);
              // 保存到用户表情包列表
              const newSticker = {
                id: `us_${Date.now()}`,
                imageUrl: imageBase64,
                aiTag: result.tag,
                searchKeywords: result.keywords,
                createdAt: new Date().toISOString(),
              };
              const updatedStickers = [...(state.settings.userStickers || []), newSticker];
              setState((prev) => ({
                ...prev,
                settings: { ...prev.settings, userStickers: updatedStickers },
              }));
              saveStateAsync({ ...state, settings: { ...state.settings, userStickers: updatedStickers } });
              alert(`✅ 表情已添加！标签：${result.tag}`);
            } catch (e: any) {
              console.error('添加表情失败:', e);
              alert(`❌ 添加失败：${e?.message || e}`);
            }
          }}
          language={state.settings.language}
          onImageUpload={handleImageUpload}
          personaName={activePersona?.name ?? 'Luna'}
          personaId={state.activePersonaId}
          modelName={state.settings.model}
          affinityExp={affinityExp}
        />
        </ErrorBoundary>
        <ErrorBoundary name="MemoryDrawer">
        <MemoryDrawer
          suggestions={suggestions}
          onUseSuggestion={(text) => setDraft((prev) => (prev ? `${prev} ${text}` : text))}
          loading={suggestionsLoading}
          memories={state.memories.filter((m) => m.personaId === state.activePersonaId)}
          onDeleteMemory={(id) => {
            setState((prev) => ({
              ...prev,
              memories: prev.memories.filter((m) => m.id !== id),
            }));
          }}
        />
        </ErrorBoundary>
      </div>
      <ErrorBoundary>
        <SettingsModal
          key={showSettings ? 'open' : 'closed'}
          open={showSettings}
          onClose={() => { setShowSettings(false); setSettingsSection(undefined); }}
          settings={state.settings}
          onSave={handleSaveSettings}
          initialSection={settingsSection}
          gender={state.gender}
          onGenderSwitch={handleGenderSwitch}
          onResetAll={handleResetAll}
          onClearChats={handleClearChats}
          onClearMemories={handleClearMemories}
          onResetSettings={handleResetSettings}
        />
      </ErrorBoundary>
      <OnboardingWizard
        open={!state.hasOnboarded}
        onFinish={handleFinishOnboarding}
        onStepClick={handleWizardStepClick}
        messageCount={messageCount}
        personaCount={state.personas.length}
      />
      <PersonaModal
        open={personaModalOpen}
        persona={editingPersonaId ? state.personas.find((p) => p.id === editingPersonaId) : undefined}
        settings={state.settings}
        gender={state.gender}
        onCancel={() => setPersonaModalOpen(false)}
        onUpdateSettings={(patch) => updateState({ settings: { ...state.settings, ...patch } })}
        onSave={(payload) => {
          if (editingPersonaId) {
            updateState({
              personas: state.personas.map((p) =>
                p.id === editingPersonaId ? { ...p, ...payload } : p
              ),
            });
            setPersonaModalOpen(false);
            return;
          }
          const id = `p_${Date.now()}`;
          const convoId = `c_${Date.now()}`;
          updateState({
            personas: [
              { id, pinned: false, ...payload },
              ...state.personas,
            ],
            activePersonaId: id,
            conversations: [
              { id: convoId, title: `${payload.name} 的对话`, last: '刚刚', personaId: id },
              ...state.conversations,
            ],
            messagesByConversation: { ...state.messagesByConversation, [convoId]: [] },
            activeConversationId: convoId,
          });
          setPersonaModalOpen(false);
        }}
      />
    </div>
  );
}

export default App;

function timeLabel(language: string = 'zh-CN') {
  return new Date().toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' });
}

function formatExternalTimestamp(raw?: string, language: string = 'zh-CN') {
  if (!raw) return timeLabel(language);
  const numeric = Number(raw);
  if (!Number.isNaN(numeric)) {
    return new Date(numeric * 1000).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' });
  }
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' });
  }
  return timeLabel(language);
}

function rankMemories(memories: MemoryItem[]) {
  return [...memories].sort((a, b) => {
    const ha = a.heat ?? 0, hb = b.heat ?? 0;
    if (hb !== ha) return hb - ha;
    return (b.lastSeen ?? 0) - (a.lastSeen ?? 0);
  });
}

function updateMemories(
  memories: MemoryItem[],
  conversationId: string,
  personaId: string,
  recentMessages: Message[]
): MemoryItem[] {
  if (recentMessages.length === 0) return memories;

  const now = Date.now();

  // 使用新的指数衰减
  const decayed = memories.map((m) => {
    if (m.archived) return m;
    const lastSeen = m.lastSeen ?? Date.now();
    const importance = m.importance ?? 40;
    const frequency = m.frequency ?? 1;
    const heat = m.heat ?? 50;
    const emotionIntensity = m.emotionIntensity ?? 30;
    const hours = (now - lastSeen) / (1000 * 60 * 60);
    const lambda = Math.max(0.005, 0.03 - (importance / 100) * 0.025 - frequency * 0.001);
    const decayedHeat = heat * Math.exp(-lambda * hours);
    const minHeat = importance > 80 ? 20 : (importance > 60 ? 10 : 0);
    const boost = emotionIntensity > 70 ? 3 : 0;
    return { ...m, heat: Math.max(minHeat, Math.min(100, decayedHeat + boost)), importance, frequency, emotionIntensity, lastSeen };
  });

  const map = new Map(decayed.map((m) => [m.id, m]));

  // 只对有意义的消息建记忆（跳过纯表情包、纯标点等）
  recentMessages.forEach((msg) => {
    const cleanText = msg.text.replace(/\[表情包:.*?\]/g, '').replace(/\[sticker:.*?\]/g, '').trim();
    if (cleanText.length < 4) return; // 太短的消息不建记忆

    const key = `mem_${conversationId}_${personaId}_${hashText(cleanText)}`;
    const title = cleanText.length > 20 ? `${cleanText.slice(0, 20)}...` : cleanText;

    // 分析情感
    const isUser = msg.speaker === 'user';
    let emotionIntensity = 30;
    if (msg.emotion && msg.emotion !== 'record' && msg.emotion !== 'neutral') {
      emotionIntensity = 50;
    }

    // 增强情感分析
    const emotionKeywords: Record<string, number> = {
      '开心': 70, '高兴': 65, '兴奋': 85, '难过': 70, '伤心': 75,
      '生气': 75, '愤怒': 90, '爱': 85, '想你': 85, '感动': 80,
      '惊喜': 80, '害怕': 70, '担心': 65, '哈哈': 60, '呜呜': 65,
    };
    for (const [kw, intensity] of Object.entries(emotionKeywords)) {
      if (cleanText.includes(kw)) emotionIntensity = Math.max(emotionIntensity, intensity);
    }

    // 评估重要性
    let importance = isUser ? 45 : 30;
    if (/我的?名字|我叫|我姓|我住|我工作|我喜欢|我讨厌|我想要|我梦想|我生日/.test(cleanText)) {
      importance += 30;
    }
    if (emotionIntensity > 60) importance += 15;
    if (cleanText.length > 50) importance += 5;
    importance = Math.min(100, importance);

    const existing = map.get(key);
    if (existing) {
      // 已有记忆：更新频率和热度
      const newFreq = (existing.frequency ?? 1) + 1;
      const heatBoost = Math.min(15, newFreq * 3);
      map.set(key, {
        ...existing,
        frequency: newFreq,
        heat: Math.min(100, (existing.heat ?? 50) + heatBoost),
        lastSeen: now,
        emotion: msg.emotion || existing.emotion,
        emotionIntensity: Math.max(existing.emotionIntensity ?? 30, emotionIntensity),
        importance: Math.min(100, (existing.importance ?? 40) + (newFreq > 3 ? 5 : 0)),
        archived: false,
      });
    } else {
      // 新记忆
      map.set(key, {
        id: key,
        title,
        content: cleanText.length > 60 ? cleanText.slice(0, 60) + '...' : cleanText,
        heat: Math.min(100, 40 + importance * 0.4 + emotionIntensity * 0.2),
        emotion: msg.emotion || 'neutral',
        emotionIntensity,
        importance,
        frequency: 1,
        conversationId,
        personaId,
        lastSeen: now,
        createdAt: now,
        archived: false,
        tags: isUser ? ['用户'] : ['AI'],
      });
    }
  });

  // 归档检查
  let result = Array.from(map.values());
  result = result.map((m) => {
    if (m.archived) return m;
    const hoursSince = (now - m.lastSeen) / (1000 * 60 * 60);
    if (m.heat < 10 && m.frequency < 2 && hoursSince > 72) {
      return { ...m, archived: true };
    }
    return m;
  });

  return result;
}

function hashText(text: string) {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 33) ^ text.charCodeAt(i);
  }
  return Math.abs(hash).toString(36);
}

function buildNextSuggestions(messages: Message[], memories: MemoryItem[], language: string = 'zh-CN') {
  const last = messages[messages.length - 1];
  const prev = messages[messages.length - 2];
  const seed = (last?.text || prev?.text || '').trim();
  const key = extractKeyword(seed);
  const memoryHints = language === 'zh-CN' 
    ? memories.slice(0, 2).map((m) => `还记得「${m.title}」吗？`) 
    : memories.slice(0, 2).map((m) => `Remember "${m.title}"?`);
  let base: string[] = [];
  if (!last) {
    base = language === 'zh-CN' 
      ? ['我们开始聊聊今天的心情吧。', '先说说你现在最在意的事。']
      : ['Let\'s talk about how you feel today.', 'Tell me what\'s on your mind right now.'];
  } else if (last.speaker === 'ai') {
    base = language === 'zh-CN' 
      ? [
          key ? `关于「${key}」我还有一点想说。` : '我还有一点想补充。',
          '嗯，我明白了，我们继续。',
          '可以再具体一点吗？',
          '谢谢你，我想听你更多想法。',
        ]
      : [
          key ? `I have something more to say about "${key}".` : 'I have something more to add.',
          'I understand, let\'s continue.',
          'Can you be more specific?',
          'Thank you, I\'d like to hear more from you.',
        ];
  } else {
    base = language === 'zh-CN' 
      ? [
          key ? `我再补充一下「${key}」。` : '我再补充一点。',
          '其实我有点犹豫…',
          '我们换个角度说？',
          '你觉得呢？',
        ]
      : [
          key ? `Let me add more about "${key}".` : 'Let me add something more.',
          'Actually, I\'m a bit hesitant…',
          'Shall we look at it from another angle?',
          'What do you think?',
        ];
  }
  const all = [...base, ...memoryHints];
  return Array.from(new Set(all)).slice(0, 6);
}

function extractKeyword(text: string) {
  if (!text) return '';
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 10) return cleaned;
  return cleaned.slice(0, 10);
}
