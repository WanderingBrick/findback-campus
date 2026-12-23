import type { ItemCategory } from '../domain/types';

export const ITEM_CATEGORIES: readonly ItemCategory[] = [
  'umbrella',
  'electronics',
  'documents',
  'keys',
  'clothing',
  'bottle',
  'bag',
  'other',
];

export const CATEGORY_EMOJIS: Readonly<Record<ItemCategory, string>> = {
  umbrella: '☂️',
  electronics: '🎧',
  documents: '🪪',
  keys: '🔑',
  clothing: '🧥',
  bottle: '💧',
  bag: '🎒',
  other: '📦',
};

export const SUGGESTED_ATTRIBUTES: readonly string[] = [
  'folding',
  'black',
  'white',
  'navy',
  'silver',
  'wireless',
  'metal',
  'insulated',
  'lanyard',
  'sticker',
  'scratch',
  'engraving',
  'charm',
  'tape',
];

export const SUGGESTED_COLORS: readonly string[] = [
  'black',
  'white',
  'navy',
  'blue',
  'gray',
  'silver',
  'red',
  'green',
  'brown',
  'clear',
];
