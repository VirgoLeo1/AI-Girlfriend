import { SavedSticker } from '../types';

const STICKERS_KEY = 'aigf_stickers';

const defaultStickers: SavedSticker[] = [
  { id: '1', type: 'emoji', content: '❤️', addedAt: Date.now() },
  { id: '2', type: 'emoji', content: '😂', addedAt: Date.now() },
  { id: '3', type: 'emoji', content: '🥺', addedAt: Date.now() },
  { id: '4', type: 'emoji', content: '🥰', addedAt: Date.now() },
  { id: '5', type: 'emoji', content: '😍', addedAt: Date.now() },
  { id: '6', type: 'emoji', content: '🤗', addedAt: Date.now() },
  { id: '7', type: 'emoji', content: '😭', addedAt: Date.now() },
  { id: '8', type: 'emoji', content: '😘', addedAt: Date.now() },
  { id: '9', type: 'image', content: 'https://media.tenor.com/images/2be7ee50e8fe49969e913104e00ef0d6/tenor.gif', label: '抱抱', addedAt: Date.now() },
  { id: '10', type: 'image', content: 'https://media.tenor.com/images/e09c47d1a3e3c8f4b0e0d3a7c6b5e4f3/tenor.gif', label: '亲亲', addedAt: Date.now() },
];

export function getStickers(): SavedSticker[] {
  try {
    const data = localStorage.getItem(STICKERS_KEY);
    return data ? JSON.parse(data) : defaultStickers;
  } catch {
    return defaultStickers;
  }
}

export function saveStickers(stickers: SavedSticker[]) {
  localStorage.setItem(STICKERS_KEY, JSON.stringify(stickers));
}

export function addSticker(sticker: Omit<SavedSticker, 'id' | 'addedAt'>) {
  const stickers = getStickers();
  const newSticker: SavedSticker = {
    ...sticker,
    id: Date.now().toString(),
    addedAt: Date.now(),
  };
  stickers.unshift(newSticker);
  saveStickers(stickers);
  return newSticker;
}

export function removeSticker(id: string) {
  const stickers = getStickers().filter(s => s.id !== id);
  saveStickers(stickers);
}
