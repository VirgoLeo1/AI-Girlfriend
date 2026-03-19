/**
 * 表情包库
 * 每个表情包有 id、emoji、背景色、文字标签
 * AI 在回复中可以用 [sticker:id] 来发送表情包
 */

export type StickerDef = {
  id: string;
  emoji?: string;   // emoji（保留兼容）
  img?: string;     // 图片 URL（网络表情包）
  bg: string;       // 背景色
  color: string;    // 文字色
  label: string;    // 中文标签
  tags?: string[];  // 搜索标签
};

export const stickerLibrary: StickerDef[] = [
  // emoji 表情包（兼容旧版）
  { id: 'laugh',   emoji: '🤣', bg: '#FFE066', color: '#8B6914', label: '笑死' },
  { id: 'lol',     emoji: '😂', bg: '#FFE066', color: '#8B6914', label: '哈哈' },
  { id: 'rofl',    emoji: '😆', bg: '#FFD93D', color: '#6B5B00', label: '笑翻' },
  { id: 'cry',     emoji: '😭', bg: '#87CEEB', color: '#1A5276', label: '呜呜' },
  { id: 'sob',     emoji: '🥺', bg: '#DDA0DD', color: '#4A235A', label: '求求' },
  { id: 'tears',   emoji: '😢', bg: '#AED6F1', color: '#2C3E50', label: '难过' },
  { id: 'love',    emoji: '🥰', bg: '#FFB6C1', color: '#8B1A4A', label: '好爱' },
  { id: 'heart',   emoji: '❤️', bg: '#FF6B81', color: '#FFFFFF', label: '心心' },
  { id: 'blush',   emoji: '😊', bg: '#FFD1DC', color: '#AD1457', label: '害羞' },
  { id: 'kiss',    emoji: '😘', bg: '#FFB6C1', color: '#880E4F', label: '么么' },
  { id: 'angry',   emoji: '😤', bg: '#FF6B6B', color: '#7B241C', label: '哼!' },
  { id: 'huff',    emoji: '😡', bg: '#E74C3C', color: '#FFFFFF', label: '气死' },
  { id: 'meh',     emoji: '😑', bg: '#BDC3C7', color: '#2C3E50', label: '无语' },
  { id: 'sweat',   emoji: '😅', bg: '#F9E79F', color: '#7D6608', label: '汗' },
  { id: 'wow',     emoji: '😮', bg: '#85C1E9', color: '#1B4F72', label: '哇' },
  { id: 'shock',   emoji: '😱', bg: '#F4D03F', color: '#7D6608', label: '天呐' },
  { id: 'think',   emoji: '🤔', bg: '#FCF3CF', color: '#7D6608', label: '想想' },
  { id: 'smirk',   emoji: '😏', bg: '#E8DAEF', color: '#4A235A', label: '哼哼' },
  { id: 'prayer',  emoji: '🙏', bg: '#FADBD8', color: '#78281F', label: '求求啦' },
  { id: 'clap',    emoji: '👏', bg: '#F9E79F', color: '#7D6608', label: '鼓掌' },
  { id: 'fire',    emoji: '🔥', bg: '#F1948A', color: '#FFFFFF', label: '冲冲冲' },
  { id: 'skull',   emoji: '💀', bg: '#ABB2B9', color: '#2C3E50', label: '笑死我了' },
];

/**
 * GIF 搜索结果
 */
export type GifResult = {
  id: string;
  url: string;        // 小图 URL
  original: string;   // 原图 URL
  label: string;
};

/**
 * 搜索 GIF 表情包（使用 GIPHY 公共 API）
 */
export async function searchGifStickers(query: string, limit: number = 12): Promise<GifResult[]> {
  if (!query.trim()) return [];
  try {
    const apiKey = 'dc6zaTOxFJmzC'; // GIPHY 公共 beta key
    const url = `https://api.giphy.com/v1/gifs/search?api_key=${apiKey}&q=${encodeURIComponent(query)}&limit=${limit}&rating=g&lang=zh`;
    const res = await fetch(url);
    const data = await res.json();
    return (data.data || []).map((item: any) => ({
      id: item.id,
      url: item.images.fixed_width_small.url,
      original: item.images.original.url,
      label: item.title || query,
    }));
  } catch {
    return [];
  }
}

const stickerMap: Record<string, StickerDef> = Object.fromEntries(
  stickerLibrary.map((s) => [s.id, s])
);

export function getSticker(id: string): StickerDef | undefined {
  return stickerMap[id];
}

/**
 * 从文本中解析 sticker 标记
 * 支持格式: [sticker:laugh] 或 [表情包:laugh]
 * 返回第一个匹配的 sticker id，没有则返回 undefined
 */
export function parseStickerFromText(text: string): string | undefined {
  const match = text.match(/\[(?:sticker|表情包):(\w+)\]/);
  return match ? match[1] : undefined;
}

/**
 * 从文本中移除 sticker 标记，只保留文字
 */
export function stripStickerMarkers(text: string): string {
  return text.replace(/\[(?:sticker|表情包):\w+\]/g, '').trim();
}
