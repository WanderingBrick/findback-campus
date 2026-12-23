import type { ItemCategory, MatchLevel, PostKind, PostStatus } from '../domain/types';
import { EN } from '../i18n/en';

const STATUS_CLASS_MAP: Record<PostStatus, string> = {
  open: 'bg-status-open-bg text-status-open',
  matched: 'bg-status-matched-bg text-status-matched',
  claimed: 'bg-status-claimed-bg text-status-claimed',
  returned: 'bg-status-returned-bg text-status-returned',
  closed: 'bg-status-closed-bg text-status-closed',
};

const MATCH_LEVEL_CLASS_MAP: Record<MatchLevel, string> = {
  high: 'bg-accent-tint text-accent-text',
  medium: 'bg-status-matched-bg text-status-matched',
  low: 'bg-status-open-bg text-status-open',
};

interface StatusBadgeProps {
  status: PostStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-pill px-2 py-1 text-badge uppercase ${STATUS_CLASS_MAP[status]}`}
    >
      {EN.statuses[status]}
    </span>
  );
}

interface CategoryBadgeProps {
  category: ItemCategory;
}

export function CategoryBadge({ category }: CategoryBadgeProps) {
  return (
    <span className="inline-flex items-center rounded-pill bg-surface-subtle px-2 py-1 text-badge uppercase text-ink-secondary">
      {EN.categories[category]}
    </span>
  );
}

interface KindBadgeProps {
  kind: PostKind;
}

export function KindBadge({ kind }: KindBadgeProps) {
  return (
    <span className="inline-flex items-center rounded-pill border border-line bg-surface-card px-2 py-1 text-badge uppercase text-ink-secondary">
      {kind === 'lost' ? EN.detail.kindLostBadge : EN.detail.kindFoundBadge}
    </span>
  );
}

interface MatchLevelBadgeProps {
  level: MatchLevel;
}

export function MatchLevelBadge({ level }: MatchLevelBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-pill px-2 py-1 text-badge uppercase ${MATCH_LEVEL_CLASS_MAP[level]}`}
    >
      {EN.detail.matchLevels[level]}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span
      className="inline-flex items-center rounded-pill border border-dashed border-line-strong px-2 py-1 text-badge uppercase text-ink-secondary"
      title={EN.home.feed.demoTooltip}
    >
      {EN.home.feed.demoBadge}
    </span>
  );
}
