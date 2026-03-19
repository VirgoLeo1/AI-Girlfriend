/**
 * Edge TTS 客户端
 * 基于 Microsoft Edge TTS 的免费在线语音合成服务
 * GitHub: https://github.com/wangwangit/tts
 * API: https://tts.wangwangit.com
 */

const EDGE_TTS_BASE_URL = 'https://tts.wangwangit.com';

export interface EdgeTtsOptions {
  input: string;
  voice: string;
  speed?: number;
  pitch?: number;
  volume?: number;
}

export async function edgeTtsSpeak(options: EdgeTtsOptions): Promise<string | null> {
  try {
    const response = await fetch(`${EDGE_TTS_BASE_URL}/v1/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: options.input,
        voice: options.voice,
        speed: options.speed ?? 1.0,
        pitch: String(options.pitch ?? 0),
        volume: String(options.volume ?? 0),
      }),
    });

    if (!response.ok) {
      console.error('Edge TTS error:', response.status);
      return null;
    }

    const audioBlob = await response.blob();
    const base64 = await blobToBase64(audioBlob);
    return `data:audio/mp3;base64,${base64}`;
  } catch (error) {
    console.error('Edge TTS failed:', error);
    return null;
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * 获取可用的 Edge TTS 语音列表
 */
export function getEdgeTtsVoices(): Array<{ id: string; label: string }> {
  return getAllEdgeTtsVoices().flatMap((g) => g.voices);
}

export function getAllEdgeTtsVoices(): Array<{ group: string; voices: Array<{ id: string; label: string }> }> {
  return [
    {
      group: '👩 女声',
      voices: [
        { id: 'zh-CN-XiaoxiaoNeural', label: '晓晓 (温柔)' },
        { id: 'zh-CN-XiaoyiNeural', label: '晓伊 (甜美)' },
        { id: 'zh-CN-XiaochenNeural', label: '晓辰 (知性)' },
        { id: 'zh-CN-XiaohanNeural', label: '晓涵 (优雅)' },
        { id: 'zh-CN-XiaomengNeural', label: '晓梦 (梦幻)' },
        { id: 'zh-CN-XiaomoNeural', label: '晓墨 (文艺)' },
        { id: 'zh-CN-XiaoqiuNeural', label: '晓秋 (成熟)' },
        { id: 'zh-CN-XiaoruiNeural', label: '晓睿 (智慧)' },
        { id: 'zh-CN-XiaoshuangNeural', label: '晓双 (活泼)' },
        { id: 'zh-CN-XiaoxuanNeural', label: '晓萱 (清新)' },
        { id: 'zh-CN-XiaoyanNeural', label: '晓颜 (柔美)' },
        { id: 'zh-CN-XiaoyouNeural', label: '晓悠 (悠扬)' },
        { id: 'zh-CN-XiaozhenNeural', label: '晓甄 (端庄)' },
      ],
    },
    {
      group: '👨 男声',
      voices: [
        { id: 'zh-CN-YunxiNeural', label: '云希 (清朗)' },
        { id: 'zh-CN-YunyangNeural', label: '云扬 (阳光)' },
        { id: 'zh-CN-YunjianNeural', label: '云健 (稳重)' },
        { id: 'zh-CN-YunfengNeural', label: '云枫 (磁性)' },
        { id: 'zh-CN-YunhaoNeural', label: '云皓 (豪迈)' },
        { id: 'zh-CN-YunxiaNeural', label: '云夏 (热情)' },
        { id: 'zh-CN-YunyeNeural', label: '云野 (野性)' },
        { id: 'zh-CN-YunzeNeural', label: '云泽 (深沉)' },
      ],
    },
  ];
}
