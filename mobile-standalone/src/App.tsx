import React, { useState, useEffect, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { Page, Message, Persona, AppSettings, Memory } from './types';
import {
  getPersonas, savePersonas, getSettings, saveSettings,
  getActivePersonaId, setActivePersonaId,
  deleteMessage, clearAllMessages, deletePersona, createPersona,
  updatePersona, togglePin, toggleArchive,
  getMemories, addMemory, deleteMemory, clearAllMemories,
  exportAllData, importData, resetAllData,
} from './store';
import { App as CapacitorApp } from '@capacitor/app';
import { chatCompletion } from './ai';
import { getStickers } from './store/stickers';
import ChatList from './pages/ChatList';
import ChatView from './pages/ChatView';
import MemoryPage from './pages/MemoryPage';
import AffinityPage from './pages/AffinityPage';
import SettingsPage from './pages/SettingsPage';

// Helper: update persona state AND persist to localStorage in one step
function updatePersonasState(prev: Persona[], personaId: string, mutator: (p: Persona) => Persona): Persona[] {
  const updated = prev.map(p => p.id === personaId ? mutator(p) : p);
  // Defer localStorage write to avoid blocking the render cycle
  Promise.resolve().then(() => savePersonas(updated));
  return updated;
}

export default function App() {
  const [page, setPage] = useState<Page>('chats');
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [activeId, setActiveId] = useState('');
  const [settings, setSettings] = useState<AppSettings>(getSettings());

  useEffect(() => {
    setPersonas(getPersonas());
    setMemories(getMemories());
    setActiveId(getActivePersonaId());
    setSettings(getSettings());
  }, []);

  // Android back button handling
  useEffect(() => {
    let handle: any;
    CapacitorApp.addListener('backButton', () => {
      if (page === 'chat') {
        setPage('chats');
      } else if (page !== 'chats') {
        setPage('chats');
      }
    }).then(h => { handle = h; });
    return () => { handle?.remove(); };
  }, [page]);

  const refreshPersonas = () => setPersonas(getPersonas());
  const refreshMemories = () => setMemories(getMemories());

  const activePersona = personas.find(p => p.id === activeId) || personas[0];

  const handleSelectPersona = (id: string) => {
    setActiveId(id);
    setActivePersonaId(id);
    setPage('chat');
  };

  const handleSendMessage = useCallback(async (content: string) => {
    if (!activePersona) return;
    const now = new Date();
    const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content, time };

    // Build API messages from current messages + new user message (avoid side-effect in updater)
    const msgsForApi = [...activePersona.messages, userMsg].map(m => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.content,
    }));

    // Force immediate render of user message + typing indicator
    flushSync(() => {
      setPersonas(prev => updatePersonasState(prev, activeId, p => ({
        ...p,
        messages: [...p.messages, userMsg],
      })));
    });

    // Wait for browser to paint the UI before starting the blocking API call
    await new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));

    // Now start AI reply (typing indicator shows immediately)
    const stickers = getStickers();
    const personaMemories = activePersona.profile?.memories ? [activePersona.profile.memories] : [];
    try {
      const reply = await chatCompletion(msgsForApi, settings, activePersona, personaMemories, stickers);

      // 解析 --- 分隔的多条消息（与桌面版一致）
      const parts = reply.split(/\n---\n/).filter(s => s.trim() && !s.includes('[no_reply]'));
      const aiMsgs: Message[] = parts.map((text, i) => ({
        id: (Date.now() + i + 1).toString(),
        role: 'ai' as const,
        content: text.trim(),
        time,
      }));

      // 逐条添加消息（带微小延迟实现"一条接一条"效果）
      for (let i = 0; i < aiMsgs.length; i++) {
        if (i > 0) await new Promise(r => setTimeout(r, 300));
        setPersonas(prev => updatePersonasState(prev, activeId, p => ({
          ...p,
          messages: [...p.messages, aiMsgs[i]],
        })));
      }
    } catch (err) {
      console.error('AI reply failed:', err);
      const errMsg: Message = { id: (Date.now() + 1).toString(), role: 'ai', content: '⚠️ 回复失败，请检查网络或API设置', time };
      setPersonas(prev => updatePersonasState(prev, activeId, p => ({
        ...p,
        messages: [...p.messages, errMsg],
      })));
    }
  }, [activePersona, activeId, settings]);

  const handleSendImage = useCallback(async (url: string, label?: string) => {
    if (!activePersona) return;
    const now = new Date();
    const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const content = label ? `${url} [label:${label}]` : url;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content, time };

    const msgsForApi = [...activePersona.messages, userMsg].map(m => ({
      role: m.role === 'ai' ? 'assistant' : 'user',
      content: m.content,
    }));

    flushSync(() => {
      setPersonas(prev => updatePersonasState(prev, activeId, p => ({
        ...p,
        messages: [...p.messages, userMsg],
      })));
    });

    await new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));

    const stickers = getStickers();
    const personaMemories = activePersona.profile?.memories ? [activePersona.profile.memories] : [];
    try {
      const reply = await chatCompletion(msgsForApi, settings, activePersona, personaMemories, stickers);
      const parts = reply.split(/\n---\n/).filter(s => s.trim() && !s.includes('[no_reply]'));
      const aiMsgs: Message[] = parts.map((text, i) => ({
        id: (Date.now() + i + 1).toString(), role: 'ai' as const, content: text.trim(), time,
      }));
      for (let i = 0; i < aiMsgs.length; i++) {
        if (i > 0) await new Promise(r => setTimeout(r, 300));
        setPersonas(prev => updatePersonasState(prev, activeId, p => ({ ...p, messages: [...p.messages, aiMsgs[i]] })));
      }
    } catch (err) {
      console.error('AI reply failed:', err);
      const errMsg: Message = { id: (Date.now() + 1).toString(), role: 'ai', content: '⚠️ 回复失败，请检查网络或API设置', time };
      setPersonas(prev => updatePersonasState(prev, activeId, p => ({
        ...p,
        messages: [...p.messages, errMsg],
      })));
    }
  }, [activePersona, activeId, settings]);

  const handleRegenerate = useCallback(async (msgId: string) => {
    if (!activePersona) return;

    // Use functional updater to get current state (avoids stale closure)
    let msgsToResend: { role: string; content: string }[] = [];
    let userContent = '';

    setPersonas(prev => {
      const persona = prev.find(p => p.id === activeId);
      if (!persona) return prev;
      const idx = persona.messages.findIndex(m => m.id === msgId);
      if (idx < 1) return prev;

      // Remove the AI message and the user message before it
      const newMessages = persona.messages.slice(0, idx - 1);
      userContent = persona.messages[idx - 1]?.content || '';
      msgsToResend = newMessages.map(m => ({
        role: m.role === 'ai' ? 'assistant' : 'user',
        content: m.content,
      }));

      return updatePersonasState(prev, activeId, p => ({ ...p, messages: newMessages }));
    });

    if (!userContent) return;

    const stickers = getStickers();
    const personaMemories = activePersona.profile?.memories ? [activePersona.profile.memories] : [];
    try {
      const reply = await chatCompletion(msgsToResend, settings, activePersona, personaMemories, stickers);
      const now = new Date();
      const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      const parts = reply.split(/\n---\n/).filter(s => s.trim() && !s.includes('[no_reply]'));
      const aiMsgs: Message[] = parts.map((text, i) => ({
        id: (Date.now() + i + 1).toString(), role: 'ai' as const, content: text.trim(), time,
      }));
      for (let i = 0; i < aiMsgs.length; i++) {
        if (i > 0) await new Promise(r => setTimeout(r, 300));
        setPersonas(prev => updatePersonasState(prev, activeId, p => ({ ...p, messages: [...p.messages, aiMsgs[i]] })));
      }
    } catch (err) {
      console.error('Regenerate failed:', err);
    }
  }, [activePersona, activeId, settings]);

  const handleDeleteMsg = (msgId: string) => {
    deleteMessage(activeId, msgId);
    refreshPersonas();
  };

  const handleDeletePersona = (id: string) => {
    deletePersona(id);
    refreshPersonas();
    if (activeId === id) {
      const ps = getPersonas();
      if (ps.length > 0) {
        setActiveId(ps[0].id);
        setActivePersonaId(ps[0].id);
      }
    }
  };

  const handleCreatePersona = (data: { name: string; emoji: string; desc: string; color: string; systemPrompt?: string }) => {
    createPersona(data);
    refreshPersonas();
  };

  const handleUpdatePersona = (id: string, data: Partial<Persona>) => {
    updatePersona(id, data);
    refreshPersonas();
  };

  const handleTogglePin = (id: string) => {
    togglePin(id);
    refreshPersonas();
  };

  const handleToggleArchive = (id: string) => {
    toggleArchive(id);
    refreshPersonas();
  };

  const handleSaveSettings = (s: AppSettings) => {
    setSettings(s);
    saveSettings(s);
  };

  const handleAddMemory = (text: string, tags: string[]) => {
    addMemory(activeId, text, tags);
    refreshMemories();
  };

  const handleDeleteMemory = (id: string) => {
    deleteMemory(id);
    refreshMemories();
  };

  const handleExport = () => {
    const data = exportAllData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aigf-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (json: string): boolean => {
    const ok = importData(json);
    if (ok) {
      refreshPersonas();
      refreshMemories();
      setSettings(getSettings());
      setActiveId(getActivePersonaId());
    }
    return ok;
  };

  const handleClearMessages = (id: string) => {
    clearAllMessages(id);
    refreshPersonas();
  };

  const handleClearAllMemories = () => {
    clearAllMemories();
    refreshMemories();
  };

  const handleResetAll = () => {
    resetAllData();
  };

  return (
    <div style={styles.root}>
      {page === 'chats' && (
        <ChatList
          personas={personas}
          onSelect={handleSelectPersona}
          onNewChat={() => {
            // Create a new persona and open chat
            const p = createPersona({ name: '新伙伴', emoji: '😊', desc: '新的AI伙伴', color: '#007AFF' });
            refreshPersonas();
            setActiveId(p.id);
            setActivePersonaId(p.id);
            setPage('chat');
          }}
          onDelete={handleDeletePersona}
          onArchive={handleToggleArchive}
          onPin={handleTogglePin}
          onSwitchPage={setPage}
          activePage={page}
        />
      )}
      {page === 'chat' && activePersona && (
        <ChatView
          persona={activePersona}
          onBack={() => setPage('chats')}
          onSend={handleSendMessage}
          onSendImage={handleSendImage}
          onRegenerate={handleRegenerate}
          onDeleteMsg={handleDeleteMsg}
          onSettings={() => setPage('settings')}
          onUpdatePersona={handleUpdatePersona}
          onSwitchPage={setPage}
          activePage={page}
        />
      )}
      {page === 'memory' && (
        <MemoryPage
          memories={memories}
          personas={personas}
          activePersonaId={activeId}
          onSelectPersona={setActiveId}
          onAdd={handleAddMemory}
          onDelete={handleDeleteMemory}
          onSwitchPage={setPage}
          activePage={page}
        />
      )}
      {page === 'affinity' && (
        <AffinityPage
          personas={personas}
          activeId={activeId}
          onSelect={handleSelectPersona}
          onSwitchPage={setPage}
          onCreatePersona={handleCreatePersona}
          onUpdatePersona={handleUpdatePersona}
          onDeletePersona={handleDeletePersona}
          activePage={page}
        />
      )}
      {page === 'settings' && (
        <SettingsPage
          settings={settings}
          personas={personas}
          onSave={handleSaveSettings}
          onCreatePersona={handleCreatePersona}
          onEditPersona={handleUpdatePersona}
          onDeletePersona={handleDeletePersona}
          onExport={handleExport}
          onImport={handleImport}
          onClearMessages={handleClearMessages}
          onClearAllMemories={handleClearAllMemories}
          onResetAll={handleResetAll}
          activeId={activeId}
          onBack={() => setPage('chats')}
          onSwitchPage={setPage}
          activePage={page}
        />
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    background: '#FFFFFF',
    overflow: 'hidden',
  },
};
