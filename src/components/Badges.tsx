import { EN } from '../i18n/en';
import type { PreviewCategory, PreviewStatus } from '../data/stage1Preview';

const STATUS_CLASS_MAP: Record<PreviewStatus, string> = {
  open: 'bg-status-open-bg text-status-open',
  matched: 'bg-status-matched-bg text-status-matched',
  claimed: 'bg-status-claimed-bg text-status-claimed',
  returned: 'bg-status-returned-bg text-status-returned',
  closed: 'bg-status-closed-bg text-status-closed',
};

interface StatusBadgeProps {
  status: PreviewStatus;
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
  category: PreviewCategory;
}

export function CategoryBadge({ category }: CategoryBadgeProps) {
  return (
    <span className="inline-flex items-center rounded-pill bg-surface-subtle px-2 py-1 text-badge uppercase text-ink-secondary">
      {EN.categories[category]}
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
