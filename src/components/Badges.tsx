import type { ItemCategory, MatchLevel, PostKind, PostStatus } from '../domain/types';
import { EN } from '../i18n/en';

const BADGE_BASE =
  'inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded-pill border px-2 text-badge uppercase leading-none';

const STATUS_CLASS_MAP: Record<PostStatus, string> = {
  open: 'border-transparent bg-status-open-bg text-status-open',
  matched: 'border-transparent bg-status-matched-bg text-status-matched',
  claimed: 'border-transparent bg-status-claimed-bg text-status-claimed',
  returned: 'border-transparent bg-status-returned-bg text-status-returned',
  closed: 'border-transparent bg-status-closed-bg text-status-closed',
};

const MATCH_LEVEL_CLASS_MAP: Record<MatchLevel, string> = {
  high: 'border-transparent bg-accent-tint text-accent-text',
  medium: 'border-transparent bg-status-matched-bg text-status-matched',
  low: 'border-transparent bg-status-open-bg text-status-open',
};

interface StatusBadgeProps {
  status: PostStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`${BADGE_BASE} ${STATUS_CLASS_MAP[status]}`}>{EN.statuses[status]}</span>;
}

interface CategoryBadgeProps {
  category: ItemCategory;
}

export function CategoryBadge({ category }: CategoryBadgeProps) {
  return (
    <span className={`${BADGE_BASE} border-transparent bg-surface-subtle text-ink-secondary`}>
      {EN.categories[category]}
    </span>
  );
}

interface KindBadgeProps {
  kind: PostKind;
}

export function KindBadge({ kind }: KindBadgeProps) {
  return (
    <span className={`${BADGE_BASE} border-line bg-surface-card text-ink-secondary`}>
      {kind === 'lost' ? EN.detail.kindLostBadge : EN.detail.kindFoundBadge}
    </span>
  );
}

interface MatchLevelBadgeProps {
  level: MatchLevel;
}

export function MatchLevelBadge({ level }: MatchLevelBadgeProps) {
  return (
    <span className={`${BADGE_BASE} ${MATCH_LEVEL_CLASS_MAP[level]}`}>
      {EN.detail.matchLevels[level]}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span
      className={`${BADGE_BASE} border-dashed border-line-strong text-ink-secondary`}
      title={EN.home.feed.demoTooltip}
    >
      {EN.home.feed.demoBadge}
    </span>
  );
}
