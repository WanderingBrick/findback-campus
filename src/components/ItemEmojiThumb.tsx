import type { CSSProperties } from 'react';
import type { PreviewCategory } from '../data/stage1Preview';

const CATEGORY_BG_VAR: Record<PreviewCategory, string> = {
  umbrella: 'var(--cat-umbrella-bg)',
  electronics: 'var(--cat-electronics-bg)',
  documents: 'var(--cat-documents-bg)',
  keys: 'var(--cat-keys-bg)',
  clothing: 'var(--cat-clothing-bg)',
  bottle: 'var(--cat-bottle-bg)',
  bag: 'var(--cat-bag-bg)',
  other: 'var(--cat-other-bg)',
};

interface ItemEmojiThumbProps {
  emoji: string;
  category: PreviewCategory;
}

export function ItemEmojiThumb({ emoji, category }: ItemEmojiThumbProps) {
  const style: CSSProperties = {
    backgroundColor: CATEGORY_BG_VAR[category],
  };

  return (
    <div
      style={style}
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-thumb border border-line text-2xl leading-none select-none"
    >
      {emoji}
    </div>
  );
}
