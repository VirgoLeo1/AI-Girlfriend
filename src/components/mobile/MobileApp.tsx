import React, { useEffect, useMemo, useState } from 'react';
import { ChatList } from './ChatList';
import { ChatView } from './ChatView';
import { MemoryPage } from './MemoryPage';
import { AffinityPage } from './AffinityPage';
import { SettingsPage } from './SettingsPage';
import { loadStateMobile, saveStateMobile } from '../../api/mobile';
import { defaultState } from '../../seed';
import { fetchChatCompletion, buildContextMessages } from '../../aiClient';
import type { AppState, Message } from '../../types';

type Tab = 'chat' | 'memory' | 'affinity' | 'settings';

export function MobileApp() {
  const [state, setState] = useState<AppState>(() => defaultState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const [chatMode, setChatMode] = useState<'list' | 'view'>('list');
  const [draft, setDraft] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // 加载状态
  useEffect(() => {
    loadStateMobile().then((loaded) => {
      setState(loaded);
      setHydrated(true);
    });
  }, []);

  // 自动保存
  useEffect(() => {
    if (!hydrated) return;
    saveStateMobile(state);
  }, [state, hydrated]);

  // 当前人格
  const activePersona = useMemo(
    () => state.personas.find((p) => p.id === state.activePersonaId) ?? state.personas[0] ?? null,
    [state.personas, state.activePersonaId]
  );

  // 当前人格的会话
  const sortedConversations = useMemo(
    () =>
      [...state.conversations]
        .filter((c) => c.personaId === state.activePersonaId)
        .sort((a, b) => {
          if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
          return a.title.localeCompare(b.title);
        }),
    [state.conversations, state.activePersonaId]
  );

  // 当前会话消息
  const activeMessages = state.messagesByConversation[state.activeConversationId] ?? [];

  // 当前会话标题
  const activeConversationTitle = useMemo(
    () => state.conversations.find((c) => c.id === state.activeConversationId)?.title ?? '对话',
    [state.conversations, state.activeConversationId]
  );

  function updateState(next: Partial<AppState>) {
    setState((prev) => ({ ...prev, ...next }));
  }

  function handleSelectConversation(id: string) {
    updateState({ activeConversationId: id });
    setChatMode('view');
  }

  function handleNewConversation() {
    const id = `c_${Date.now()}`;
    const title = `对话 ${state.conversations.length + 1}`;
    updateState({
      conversations: [
        { id, title, last: '刚刚', personaId: state.activePersonaId },
        ...state.conversations,
      ],
      messagesByConversation: { ...state.messagesByConversation, [id]: [] },
      activeConversationId: id,
    });
    setChatMode('view');
  }

  function handleDeleteConversation(id: string) {
    const remaining = state.conversations.filter((c) => c.id !== id);
    const nextConversations = remaining.length
      ? remaining
      : [{ id: `c_${Date.now()}`, title: '新对话', last: '刚刚', pinned: false }];
    const nextActive =
      state.activeConversationId === id ? nextConversations[0].id : state.activeConversationId;
    const nextMessages = { ...state.messagesByConversation };
    delete nextMessages[id];
    updateState({
      conversations: nextConversations,
      activeConversationId: nextActive,
      messagesByConversation: nextMessages,
    });
  }

  function handleSelectPersona(id: string) {
    const persona = state.personas.find((p) => p.id === id);
    const personaConversations = state.conversations.filter((c) => c.personaId === id);
    const patch: Partial<AppState> = { activePersonaId: id };
    if (personaConversations.length === 0) {
      const newId = `c_${Date.now()}`;
      const title = `${persona?.name ?? '新'} 的对话`;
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

  function handleEditPersona(id: string) {
    // 移动端暂用 prompt，后续可做专门的编辑页
    const persona = state.personas.find((p) => p.id === id);
    if (!persona) return;
    const newName = prompt('修改人格名称', persona.name);
    if (!newName || !newName.trim()) return;
    updateState({
      personas: state.personas.map((p) =>
        p.id === id ? { ...p, name: newName.trim() } : p
      ),
    });
  }

  function handleDeleteMemory(id: string) {
    updateState({
      memories: state.memories.filter((m) => m.id !== id),
    });
  }

  function handleSaveSettings(next: any) {
    updateState({ settings: next });
  }

  function handleResetAll() {
    const fresh = defaultState();
    fresh.hasOnboarded = false;
    setState(fresh);
    saveStateMobile(fresh);
  }

  function handleClearChats() {
    setState((prev) => {
      const next = {
        ...prev,
        conversations: [],
        messagesByConversation: {},
        activeConversationId: '',
      };
      saveStateMobile(next);
      return next;
    });
  }

  function handleClearMemories() {
    setState((prev) => {
      const next = { ...prev, memories: [] };
      saveStateMobile(next);
      return next;
    });
  }

  async function handleSend() {
    const text = draft.trim();
    if (!text) return;
    if (!state.settings.providerUrl || !state.settings.model) {
      setActiveTab('settings');
      return;
    }

    const conversationId = state.activeConversationId;
    const ts = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

    const userMessage: Message = {
      id: `m_${Date.now()}`,
      speaker: 'user',
      text,
      ts,
      emotion: 'neutral',
    };

    const currentMessages = state.messagesByConversation[conversationId] ?? [];
    const recentMessages = [...currentMessages, userMessage];

    updateState({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: recentMessages,
      },
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, last: ts } : c
      ),
    });

    setDraft('');
    setIsTyping(true);

    try {
      const recent = recentMessages.slice(-12);
      const messages = await buildContextMessages([], recent, activePersona?.name);
      const reply = await fetchChatCompletion(state.settings, messages);

      if (reply.trim() === '[no_reply]') {
        setIsTyping(false);
        return;
      }

      const replyText = reply || '我在听。';
      const parts = replyText.split(/\n*---\n*/).map((s) => s.trim()).filter(Boolean);
      const baseTime = Date.now();
      const aiMessages: Message[] = parts.map((part, i) => ({
        id: `m_${baseTime}_${i}`,
        speaker: 'ai' as const,
        text: part,
        ts: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        emotion: 'care',
      }));

      setState((prev) => {
        const current = prev.messagesByConversation[conversationId] ?? [];
        return {
          ...prev,
          messagesByConversation: {
            ...prev.messagesByConversation,
            [conversationId]: [...current, ...aiMessages],
          },
        };
      });
    } catch (e: any) {
      const errorMsg = e?.message || String(e);
      const aiMessage: Message = {
        id: `m_${Date.now()}`,
        speaker: 'ai',
        text: `❌ 调用失败: ${errorMsg}\n请检查 API 设置。`,
        ts: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        emotion: 'care',
      };
      setState((prev) => {
        const current = prev.messagesByConversation[conversationId] ?? [];
        return {
          ...prev,
          messagesByConversation: {
            ...prev.messagesByConversation,
            [conversationId]: [...current, aiMessage],
          },
        };
      });
    } finally {
      setIsTyping(false);
    }
  }

  // 渲染当前 Tab 内容
  function renderContent() {
    if (activeTab === 'chat') {
      if (chatMode === 'view' && state.activeConversationId) {
        return (
          <ChatView
            messages={activeMessages}
            conversationTitle={activeConversationTitle}
            isTyping={isTyping}
            draft={draft}
            onDraftChange={setDraft}
            onSend={handleSend}
            onBack={() => setChatMode('list')}
          />
        );
      }
      return (
        <ChatList
          conversations={sortedConversations}
          activeConversationId={state.activeConversationId}
          activePersonaName={activePersona?.name ?? 'Luna'}
          onSelectConversation={handleSelectConversation}
          onNewConversation={handleNewConversation}
          onDeleteConversation={handleDeleteConversation}
        />
      );
    }

    if (activeTab === 'memory') {
      return (
        <MemoryPage
          memories={state.memories.filter((m) => m.personaId === state.activePersonaId)}
          onDeleteMemory={handleDeleteMemory}
        />
      );
    }

    if (activeTab === 'affinity') {
      return (
        <AffinityPage
          personas={state.personas}
          activePersonaId={state.activePersonaId}
          onSelectPersona={handleSelectPersona}
          onEditPersona={handleEditPersona}
        />
      );
    }

    if (activeTab === 'settings') {
      return (
        <SettingsPage
          settings={state.settings}
          onSave={handleSaveSettings}
          onResetAll={handleResetAll}
          onClearChats={handleClearChats}
          onClearMemories={handleClearMemories}
        />
      );
    }

    return null;
  }

  if (!hydrated) {
    return (
      <div style={styles.loading}>
        <div style={styles.loadingSpinner}>⏳</div>
        <div style={styles.loadingText}>加载中...</div>
      </div>
    );
  }

  return (
    <div style={styles.app}>
      <div style={styles.content}>{renderContent()}</div>

      {/* 底部导航栏 */}
      <div style={styles.tabBar}>
        {([
          { key: 'chat' as Tab, icon: '💬', label: '消息' },
          { key: 'memory' as Tab, icon: '🧠', label: '记忆' },
          { key: 'affinity' as Tab, icon: '❤️', label: '关系' },
          { key: 'settings' as Tab, icon: '⚙️', label: '设置' },
        ]).map((tab) => (
          <div
            key={tab.key}
            style={{
              ...styles.tab,
              ...(activeTab === tab.key ? styles.tabActive : {}),
            }}
            onClick={() => {
              setActiveTab(tab.key);
              if (tab.key !== 'chat') setChatMode('list');
            }}
          >
            <span style={styles.tabIcon}>{tab.icon}</span>
            <span style={{
              ...styles.tabLabel,
              ...(activeTab === tab.key ? styles.tabLabelActive : {}),
            }}>
              {tab.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  app: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    width: '100%',
    maxWidth: 430,
    margin: '0 auto',
    background: '#FFFFFF',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    overflow: 'hidden',
  },
  tabBar: {
    display: 'flex',
    borderTop: '1px solid #E5E5EA',
    background: '#FFFFFF',
    paddingBottom: 'env(safe-area-inset-bottom)',
  },
  tab: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '8px 0 6px',
    cursor: 'pointer',
    transition: 'color 0.15s',
    color: '#8E8E93',
  },
  tabActive: {
    color: '#007AFF',
  },
  tabIcon: {
    fontSize: 22,
    marginBottom: 2,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: 500,
  },
  tabLabelActive: {
    color: '#007AFF',
    fontWeight: 600,
  },
  loading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    background: '#FFFFFF',
  },
  loadingSpinner: {
    fontSize: 48,
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#8E8E93',
  },
};
