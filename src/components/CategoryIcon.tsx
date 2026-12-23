import {
  Backpack,
  CupSoda,
  FileText,
  Headphones,
  KeyRound,
  Shapes,
  Shirt,
  Umbrella,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import type { ItemCategory } from '../domain/types';

const CATEGORY_ICON_MAP: Record<ItemCategory, LucideIcon> = {
  umbrella: Umbrella,
  electronics: Headphones,
  documents: FileText,
  keys: KeyRound,
  clothing: Shirt,
  bottle: CupSoda,
  bag: Backpack,
  other: Shapes,
};

const CATEGORY_STYLE_MAP: Record<ItemCategory, { bg: string; ink: string }> = {
  umbrella: { bg: 'var(--cat-umbrella-bg)', ink: 'var(--cat-umbrella-ink)' },
  electronics: { bg: 'var(--cat-electronics-bg)', ink: 'var(--cat-electronics-ink)' },
  documents: { bg: 'var(--cat-documents-bg)', ink: 'var(--cat-documents-ink)' },
  keys: { bg: 'var(--cat-keys-bg)', ink: 'var(--cat-keys-ink)' },
  clothing: { bg: 'var(--cat-clothing-bg)', ink: 'var(--cat-clothing-ink)' },
  bottle: { bg: 'var(--cat-bottle-bg)', ink: 'var(--cat-bottle-ink)' },
  bag: { bg: 'var(--cat-bag-bg)', ink: 'var(--cat-bag-ink)' },
  other: { bg: 'var(--cat-other-bg)', ink: 'var(--cat-other-ink)' },
};

interface CategoryIconProps {
  category: ItemCategory;
}

/**
 * 48x48 rounded category tile pairing a 1.5px Lucide linear icon with a restrained,
 * low-saturation token tint derived from the FindBack Campus palette.
 */
export function CategoryIcon({ category }: CategoryIconProps) {
  const Icon = CATEGORY_ICON_MAP[category];
  const palette = CATEGORY_STYLE_MAP[category];

  const style: CSSProperties = {
    backgroundColor: palette.bg,
    color: palette.ink,
  };

  return (
    <div
      style={style}
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 select-none items-center justify-center rounded-thumb border border-line"
    >
      <Icon size={20} strokeWidth={1.5} />
    </div>
  );
}
