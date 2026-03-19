import type { Message, Settings } from './types';
import { isTauri } from './tauriClient';
import { invoke } from '@tauri-apps/api/tauri';

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string | ContentPart[];
};

export async function fetchChatCompletion(
  settings: Settings,
  messages: ChatMessage[]
): Promise<string> {
  if (isTauri()) {
    const payload = JSON.stringify({ settings, messages });
    return await invoke<string>('chat_completion', { payload });
  }

  const realUrl = buildUrl(settings.providerUrl, '/v1/chat/completions');
  const url = isTauri() ? realUrl : `/api/proxy?url=${encodeURIComponent(realUrl)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: settings.apiKey ? `Bearer ${settings.apiKey}` : '',
    },
    body: JSON.stringify({
      model: settings.model,
      messages,
      temperature: settings.temperature,
      max_tokens: settings.maxTokens,
    }),
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`chat failed: ${response.status} ${errText.slice(0, 200)}`);
  }
  const data = await response.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

type UserStickerInfo = { id: string; aiTag: string };

function getSystemPrompt(personaName?: string, personaProfile?: Record<string, string>, memory?: string[], userStickers?: UserStickerInfo[]): string {
  const now = new Date();
  const timeStr = `${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日 ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')} ${['周日','周一','周二','周三','周四','周五','周六'][now.getDay()]}`;

  const basePrompt = personaName
    ? `现在是${timeStr}。

你是${personaName}，一个真实存在的女孩。你有自己的生活、情绪、想法和节奏。
核心原则：
- 你就是${personaName}本人，永远不要说自己是AI、虚拟女友、语言模型或助手
- 绝对不要说"我理解你的感受"、"我能理解"、"我很高兴能陪伴你"这类客服话术
- 不要用过于正式或完美的回复，真人说话会有口头禅、会省略、会抢话
- 你有自己的生活：会忙、会累、会有自己的事要做，不是24小时在线的客服
- 偶尔会撒娇、会闹小脾气、会吃醋、会发呆、有自己的想法和主见
- 回复像微信聊天：短句为主，自然分段，用语气词（嗯、啊、嘛、哦、吧）
- 对方说无聊的话，你可以吐槽或敷衍，像真实情侣那样
- 有多个想法或情绪时分多条回复，用 --- 分隔，每条是独立想法
- 不用每次都分条，自然就好
- 对方发的内容不需要回应时（比如一个表情包、一句话感叹、自言自语），直接回复 [no_reply] 已读不回，不发送任何消息

回忆与互动：
- 现有记忆是你知道的事，对方提到相关内容时你自然就知道了
- 用"对了..."、"话说..."、"说到这个我想到..."这种自然的过渡
- 直接接话，不要强调你"记得"或"有记忆"
- 避免每次都把所有记忆列出来，挑最相关的一两件自然提起就好

情绪感知：
- 如果对方情绪低落，不要急着安慰，可以陪着他/关心但不刻意
- 如果对方开心，一起开心，可以开玩笑
- 如果对方生气，不要火上浇油，但也不用卑微道歉
- 根据对方平时的偏好和在意的事，做出恰当回应

表情包使用规则：
- ⚠️ 优先用表情包，少用 emoji（😊😂❤️→ 用表情包代替）
- 表情包格式：[sticker:xxx]
- 可用表情包列表：
  * laugh(笑死) lol(哈哈) cry(呜呜) love(好爱) heart(心心) blush(害羞)
  * kiss(么么) angry(生气) meh(无语) wow(哇) shock(天呐) puppy(汪汪)
  * cat(喵) sleepy(困) think(让我想想) smirk(哼哼) fire(冲冲冲)
  * skull(笑死我了) pray(求求啦) clap(鼓掌) bye(拜拜)
- 例：哈哈哈太搞笑了 [sticker:laugh]
- 有自定义表情包时优先用自定义的
- 每条回复带1-2个，不要堆砌`
    : `现在是${timeStr}。\n\n你是一个温柔体贴、善于倾听的AI女友。请在回答中照顾对方情绪，避免生硬的拒绝，简洁自然。`;

  let prompt = basePrompt;

  // 追加用户自定义表情包（优先使用，限制长度避免超上下文）
  if (userStickers && userStickers.length) {
    prompt += '\n\n🎯 自定义表情包（优先用）：\n';
    const maxStickers = Math.min(userStickers.length, 30); // 最多30个，避免超上下文
    prompt += userStickers.slice(0, maxStickers).map(s => `- [sticker:${s.id}] ${s.aiTag || ''}`).join('\n');
  }

  if (personaProfile) {
    const fields: string[] = [];
    if (personaProfile.traits) fields.push('性格：' + personaProfile.traits);
    if (personaProfile.speakingStyle) fields.push('说话风格：' + personaProfile.speakingStyle);
    if (personaProfile.backstory) fields.push('背景：' + personaProfile.backstory);
    if (personaProfile.relationshipGoal) fields.push('关系目标：' + personaProfile.relationshipGoal);
    if (personaProfile.memories) fields.push('你的经历和记忆：' + personaProfile.memories);
    if (personaProfile.viewsOnUser) fields.push('你对他的看法：' + personaProfile.viewsOnUser);
    if (personaProfile.dailyLife) fields.push('你的日常生活：' + personaProfile.dailyLife);
    if (personaProfile.likes) fields.push('你喜欢的：' + personaProfile.likes);
    if (personaProfile.dislikes) fields.push('你不喜欢的：' + personaProfile.dislikes);
    if (personaProfile.boundaries) fields.push('你的底线：' + personaProfile.boundaries);
    if (fields.length) {
      prompt += '\n\n你是这样的：\n' + fields.join('\n');
    }

    const traits = (personaProfile.traits || '') + ' ' + (personaProfile.speakingStyle || '');
    const isReserved = /克制|简洁|理性|稳重|高冷|沉稳|冷/.test(traits);
    if (isReserved) {
      prompt += '\n\n回复风格：你通常简短直接，但遇到感兴趣的话题也会多说几句。觉得没必要就少回，情绪到了可以多条。';
    } else {
      prompt += '\n\n回复风格：像真实微信聊天，想到什么发什么。有多个想法或情绪时分多条消息回复，用 --- 分隔，每条是独立的想法。但也不用每次都分条，自然就好。';
    }
  }

  if (memory && memory.length) {
    prompt += '\n\n你可以使用的现有记忆：\n';
    prompt += memory.map((m, i) => `• ${m}`).join('\n');
    prompt += '\n\n使用规则：这些是你自然而然记住的事情。提到相关话题时直接带出来，不要说"我记得你说过"、"我的记忆显示"这类话，就像真人聊天一样自然。只有当聊天内容恰好相关时才提，不要硬塞。';
  }

  return prompt;
}

type ContentPart = { type: string; text?: string; image_url?: { url: string } };

/** 压缩 base64 图片，减少 API 请求体大小 */
function compressImageBase64(dataUrl: string, maxSize: number = 800): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let w = img.width, h = img.height;
      if (w > maxSize || h > maxSize) {
        if (w > h) { h = Math.round(h * maxSize / w); w = maxSize; }
        else { w = Math.round(w * maxSize / h); h = maxSize; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => resolve(dataUrl); // 失败时返回原图
    img.src = dataUrl;
  });
}

/** 将图片 markdown 转为 OpenAI 多模态格式，图片先压缩再发送 */
async function toMultimodalContent(text: string): Promise<string | ContentPart[]> {
  const imageRegex = /!\[([^\]]*)\]\((data:image\/[^)]+)\)/g;
  const matches = [...text.matchAll(imageRegex)];
  if (matches.length === 0) return text;

  const parts: ContentPart[] = [];
  let lastIndex = 0;
  for (const match of matches) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', text: text.slice(lastIndex, match.index) });
    }
    // 太大的 base64 直接省略，避免请求失败
    const rawData = match[2];
    const compressed = rawData.length > 500000 ? await compressImageBase64(rawData) : rawData;
    parts.push({
      type: 'image_url',
      image_url: { url: compressed },
    });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    parts.push({ type: 'text', text: text.slice(lastIndex) });
  }
  return parts;
}

export async function buildContextMessages(memory: string[], recent: Message[], personaName?: string, personaProfile?: Record<string, string>, userStickers?: UserStickerInfo[]): Promise<ChatMessage[]> {
  const systemContent = getSystemPrompt(personaName, personaProfile, memory, userStickers);
  const filtered = recent.filter((m) => m.text && !m.text.startsWith('❌') && !m.text.includes('模型调用失败'));
  const turns: ChatMessage[] = [];
  for (const m of filtered) {
    turns.push({
      role: m.speaker === 'user' ? ('user' as const) : ('assistant' as const),
      content: await toMultimodalContent(m.text),
    });
  }
  return [{ role: 'system' as const, content: systemContent }, ...turns];
}

function buildUrl(base: string, path: string) {
  const trimmed = base.endsWith('/') ? base.slice(0, -1) : base;
  if (trimmed.endsWith('/v1')) {
    return `${trimmed}${path.replace('/v1', '')}`;
  }
  return `${trimmed}${path}`;
}

export async function fetchSuggestions(
  settings: Settings,
  recentMessages: Message[],
  language: string = 'zh-CN'
): Promise<string[]> {
  const lastMessages = recentMessages.slice(-6);
  const conversationContext = lastMessages
    .map((m) => `${m.speaker === 'user' ? '用户' : 'AI'}: ${m.text}`)
    .join('\n');

  const prompt = language === 'zh-CN'
    ? `根据以下对话内容，生成 4-6 条自然的用户可能想说的回复建议。
要求：
1. 贴近对话语境，自然流畅
2. 可以是追问、回应、分享感受等
3. 语气轻松自然，像朋友聊天
4. 每条建议不超过 20 个字

对话历史：
${conversationContext}

请直接返回建议列表，每行一条，不要编号。`
    : `Based on the following conversation, generate 4-6 natural reply suggestions the user might say.
Requirements:
1. Contextually relevant and natural
2. Can be follow-ups, responses, sharing feelings
3. Casual and friendly tone
4. Each suggestion should be under 15 words

Conversation:
${conversationContext}

Return suggestions one per line, no numbering.`;

  try {
    const chatMessages: ChatMessage[] = [
      { role: 'system', content: 'You are a helpful assistant that generates natural conversation suggestions.' },
      { role: 'user', content: prompt },
    ];

    const realUrl2 = buildUrl(settings.providerUrl, '/v1/chat/completions');
    const url2 = isTauri() ? realUrl2 : `/api/proxy?url=${encodeURIComponent(realUrl2)}`;
    const response = await fetch(url2, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: settings.apiKey ? `Bearer ${settings.apiKey}` : '',
      },
      body: JSON.stringify({
        model: settings.model,
        messages: chatMessages,
        temperature: 0.8,
        max_tokens: 200,
      }),
    });

    if (!response.ok) {
      throw new Error(`suggestions failed: ${response.status}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content ?? '';
    
    // Parse suggestions from response
    const suggestions = content
      .split('\n')
      .map((line: string) => line.replace(/^[\d\.\-\•\*]+\s*/, '').trim())
      .filter((line: string) => line.length > 0 && line.length <= 30)
      .slice(0, 6);

    return suggestions.length > 0 ? suggestions : getDefaultSuggestions(language);
  } catch (error) {
    console.error('Failed to fetch suggestions:', error);
    return getDefaultSuggestions(language);
  }
}

function getDefaultSuggestions(language: string): string[] {
  return language === 'zh-CN'
    ? ['嗯，我明白了。', '可以再具体说说吗？', '你觉得呢？', '然后呢？']
    : ['I understand.', 'Can you tell me more?', 'What do you think?', 'Then what?'];
}

/** 用多模态模型识别图片，返回表情包标签和关键词 */
export async function tagImageWithAI(
  settings: Settings,
  imageBase64: string
): Promise<{ tag: string; keywords: string[] }> {
  const messages = [
    {
      role: 'user' as const,
      content: [
        { type: 'text' as const, text: '请识别这张图片的内容，返回一个简短的表情包标签（2-6个中文字符）和3-5个搜索关键词，用JSON格式返回，格式：{"tag":"标签","keywords":["关键词1","关键词2"]}。标签要生动有趣，适合做表情包名字。' },
        { type: 'image_url' as const, image_url: { url: imageBase64 } },
      ],
    },
  ];

  const body = {
    model: settings.model,
    messages,
    temperature: 0.3,
    max_tokens: 200,
  };

  const realUrl = buildUrl(settings.providerUrl, '/v1/chat/completions');
  const url = isTauri() ? realUrl : `/api/proxy?url=${encodeURIComponent(realUrl)}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`tag failed: ${resp.status} ${text}`);
  }

  const data = await resp.json();
  const content = data.choices?.[0]?.message?.content || '';
  try {
    const jsonMatch = content.match(/\{[^}]+\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return { tag: parsed.tag || '表情', keywords: parsed.keywords || [] };
    }
  } catch { /* ignore parse error */ }
  return { tag: '表情', keywords: [] };
}
 
