import { Plus, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EN } from '../i18n/en';
import { EmptyStateIllustration } from './EmptyStateIllustration';

interface EmptyStateProps {
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function EmptyState({ hasActiveFilters, onResetFilters }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-line bg-surface-card px-6 py-12 text-center shadow-card">
      <EmptyStateIllustration />

      <p className="mt-4 max-w-md text-body text-ink-secondary">
        {hasActiveFilters ? EN.home.empty.filteredMessage : EN.home.empty.emptyFeedMessage}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex h-9 items-center gap-2 rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-primary transition-colors duration-fast hover:border-line-strong"
          >
            <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
            {EN.home.empty.resetAction}
          </button>
        )}

        <Link
          to="/publish"
          className="inline-flex h-9 items-center gap-2 rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
          {EN.home.empty.postAction}
        </Link>
      </div>
    </div>
  );
}
