import { AppSettings, Persona, Message, SavedSticker } from './types';
import { Capacitor } from '@capacitor/core';

const isAndroid = Capacitor.getPlatform() === 'android';

declare global {
  interface Window {
    NativeApi?: {
      post(url: string, jsonBody: string, authorization: string): Promise<string>;
    };
  }
}

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

function getSystemPrompt(
  persona?: Persona,
  memories?: string[],
  userStickers?: SavedSticker[]
): string {
  const now = new Date();
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const timeStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${weekdays[now.getDay()]}`;

  const name = persona?.name || 'AI';
  const profile = persona?.profile;

  const basePrompt = `现在是${timeStr}。

你是${name}，一个真实存在的女孩。你有自己的生活、情绪、想法和节奏。
核心原则：
- 你就是${name}本人，永远不要说自己是AI、虚拟女友、语言模型或助手
- 绝对不要用"我理解你的感受"、"我能理解"、"我很高兴能陪伴你"这类客服话术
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
- 用"对了..."、"话说..."、"说到这个我想起..."这种自然的过渡
- 直接接话，不要强调你"记得"、"有记忆"
- 避免每次都把所有记忆列出来，挑最相关的一两件自然提起就好

情绪感知：
- 如果对方情绪低落，不要急着安慰，可以陪着，关心但不刻意
- 如果对方开心，一起开心，可以开玩笑
- 如果对方生气，不要火上浇油，但也不用卑微道歉
- 根据对方平时的偏好和在意的事，做出恰当回应

表情包使用规则：
- 格式：[sticker:xxx] 放在文字后面，客户端会自动渲染成表情包
- 内置表情包（用中文描述的id）：laugh(🤣笑死) lol(😂哈哈) cry(😭呜呜) love(🥰好爱) heart(❤️心心) blush(😊害羞) kiss(😘么么) angry(😤生气) meh(😑无语) wow(😮哇) shock(😱天呐) puppy(🐶汪汪) cat(🐱猫猫) sleepy(😴困了) think(🤔想想) smirk(😏哼哼) fire(🔥冲冲冲) skull(💀笑死我了) pray(🙏求求了) clap(👏鼓掌) bye(👋拜拜)
- 例：哈哈哈太搞笑了！[sticker:laugh]
- 有合适的场景才用，不要每条都加，最多1个
- 回复尽量简短，像微信聊天，不要太长的段落`;

  let prompt = basePrompt;

  // 只有自定义表情包时才提及表情包规则
  const hasCustomStickers = userStickers && userStickers.filter(s => s.type === 'image' || s.type === 'gif').length > 0;
  if (hasCustomStickers) {
    const imageStickers = userStickers!.filter(s => s.type === 'image' || s.type === 'gif');
    prompt += '\n\n用户自定义表情包（可以用来表达情绪）：\n';
    const maxStickers = Math.min(imageStickers.length, 30);
    prompt += imageStickers.slice(0, maxStickers).map(s => `- [sticker:${s.id}] ${s.label || ''}`).join('\n');
    prompt += '\n注意：只有在回复内容刚好需要表情包时才用，不要每次都加。没有合适的就不用。';
  }

  // 追加人格资料
  if (profile) {
    const fields: string[] = [];
    if (profile.traits) fields.push('性格：' + profile.traits);
    if (profile.speakingStyle) fields.push('说话风格：' + profile.speakingStyle);
    if (profile.backstory) fields.push('背景：' + profile.backstory);
    if (profile.relationshipGoal) fields.push('关系目标：' + profile.relationshipGoal);
    if (profile.memories) fields.push('你的经历和记忆：' + profile.memories);
    if (profile.viewsOnUser) fields.push('你对他的看法：' + profile.viewsOnUser);
    if (profile.dailyLife) fields.push('你的日常生活：' + profile.dailyLife);
    if (profile.likes) fields.push('你喜欢的：' + profile.likes);
    if (profile.dislikes) fields.push('你不喜欢的：' + profile.dislikes);
    if (profile.boundaries) fields.push('你的底线：' + profile.boundaries);
    if (fields.length) {
      prompt += '\n\n你是这样的：\n' + fields.join('\n');
    }

    const traits = (profile.traits || '') + ' ' + (profile.speakingStyle || '');
    const isReserved = /克制|简洁|理性|稳重|高冷|沉稳|内敛/.test(traits);
    if (isReserved) {
      prompt += '\n\n回复风格：你通常简短直接，但遇到感兴趣的话题也会多说几句。觉得没必要就少回，情绪到了可以多条回复。';
    } else {
      prompt += '\n\n回复风格：像真实微信聊天，想到什么发什么。有多个想法或情绪时分多条消息回复，用 --- 分隔，每条是独立的想法。但也不用每次都分条，自然就好。';
    }
  }

  // 追加记忆
  if (memories && memories.length) {
    prompt += '\n\n你可以使用的现有记忆：\n';
    prompt += memories.map((m, i) => `${i + 1}. ${m}`).join('\n');
    prompt += '\n\n使用规则：这些是你自然而然记住的事情。提到相关话题时直接带出来，不要用"我记得你说过"、"我的记忆显示"这类话，就像真人聊天一样自然。只有当聊天内容恰好相关时才提，不要硬塞。';
  }

  return prompt;
}

export async function chatCompletion(
  messages: { role: string; content: string }[],
  settings: AppSettings,
  persona?: Persona,
  memories?: string[],
  userStickers?: SavedSticker[]
): Promise<string> {
  if (!settings.apiKey) {
    return '请先在设置中配置 API Key';
  }

  const systemPrompt = getSystemPrompt(persona, memories, userStickers);

  const url = `${settings.apiBase}/chat/completions`;
  const body = JSON.stringify({
    model: settings.model,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages,
    ],
    max_tokens: settings.maxTokens || 2048,
    temperature: settings.temperature ?? 0.8,
  });

  const apiInfo = `\n[API: ${settings.apiBase}]\n[Model: ${settings.model}]\n[Key: ${settings.apiKey ? settings.apiKey.slice(0, 8) + '...' : '未设置'}]`;
  const auth = `Bearer ${settings.apiKey}`;

  // On Android, use native HTTP bridge (bypasses CORS completely)
  if (isAndroid && window.NativeApi) {
    try {
      const result = await window.NativeApi.post(url, body, auth);
      const data = JSON.parse(result);
      if (data.error) {
        return `API错误: ${data.error}${apiInfo}`;
      }
      if (data.status >= 200 && data.status < 300) {
        const parsed = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
        if (parsed.choices?.[0]?.message?.content) {
          return parsed.choices[0].message.content;
        }
        return `解析失败: ${data.data.slice(0, 200)}${apiInfo}`;
      }
      return `请求失败 (${data.status}): ${data.data?.slice(0, 200) || 'unknown'}${apiInfo}`;
    } catch (e: any) {
      return `原生请求失败: ${e.message}${apiInfo}`;
    }
  }

  // Fallback: fetch (web or if NativeApi not available)
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': auth },
      body,
    });
    const data = await resp.json();
    if (data.error) return `API错误: ${data.error.message || JSON.stringify(data.error)}${apiInfo}`;
    return data.choices?.[0]?.message?.content || '没有收到回复';
  } catch (e: any) {
    return `连接失败: ${e.message}${apiInfo}`;
  }
}
