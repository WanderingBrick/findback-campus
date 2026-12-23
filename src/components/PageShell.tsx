import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EN } from '../i18n/en';

interface PageShellProps {
  title: string;
  description: string;
  nextStage: string;
  metaLabel?: string;
  metaValue?: string;
}

export function PageShell({ title, description, nextStage, metaLabel, metaValue }: PageShellProps) {
  return (
    <section className="py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-control text-body font-medium text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
        {EN.shells.backToFeed}
      </Link>

      <div className="mt-6 max-w-2xl rounded-card border border-line bg-surface-card p-6 shadow-card">
        <span className="inline-flex items-center rounded-pill bg-surface-subtle px-3 py-1 text-badge uppercase text-ink-secondary">
          {EN.shells.stageBadge}
        </span>
        <h1 className="mt-3 text-page-title text-ink-primary">{title}</h1>
        <p className="mt-2 text-body text-ink-secondary">{description}</p>

        {metaLabel && metaValue && (
          <div className="mt-4 flex items-center gap-2 border-t border-line pt-4 text-caption text-ink-secondary">
            <span>{metaLabel}:</span>
            <code className="rounded-[6px] bg-surface-subtle px-2 py-1 text-ink-primary">
              {metaValue}
            </code>
          </div>
        )}

        <p className="mt-4 text-caption text-ink-secondary">{nextStage}</p>
      </div>
    </section>
  );
}
