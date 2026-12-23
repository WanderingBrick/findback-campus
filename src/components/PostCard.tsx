import { ArrowUpRight, Clock, Lock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BestMatchSummary } from '../domain/search';
import type { PublicPost } from '../domain/types';
import { EN } from '../i18n/en';
import { formatRelativeTime } from '../utils/formatTime';
import { CategoryBadge, DemoBadge, StatusBadge } from './Badges';
import { CategoryIcon } from './CategoryIcon';

interface PostCardProps {
  /** PublicPost guarantees hidden verification & handover fields cannot reach list cards. */
  post: PublicPost;
  locationName: string;
  bestMatch: BestMatchSummary | null;
  now: number;
  index: number;
  interactive?: boolean;
}

export function PostCard({
  post,
  locationName,
  bestMatch,
  now,
  index,
  interactive = true,
}: PostCardProps) {
  const { publicInfo } = post;
  const staggerDelayMs = Math.min(index, 7) * 30;
  const relativeTime = formatRelativeTime(publicInfo.eventTime, now);

  return (
    <article
      style={{ animationDelay: `${staggerDelayMs}ms` }}
      className="animate-card-enter flex flex-col justify-between rounded-card border border-line bg-surface-card p-5 shadow-card transition-[border-color,transform] duration-fast ease-standard hover:-translate-y-px hover:border-line-strong"
    >
      <div>
        <div className="flex items-start gap-4">
          <CategoryIcon category={publicInfo.category} />

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <CategoryBadge category={publicInfo.category} />
                <StatusBadge status={post.status} />
              </div>
              {post.isDemo && <DemoBadge />}
            </div>

            <h2 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-[1.45] tracking-[-0.015em] text-ink-primary">
              {interactive ? (
                <Link
                  to={`/post/${post.id}`}
                  className="rounded-sm transition-colors duration-fast hover:text-primary-text"
                >
                  {publicInfo.title}
                </Link>
              ) : (
                <span>{publicInfo.title}</span>
              )}
            </h2>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 text-body text-ink-secondary">{publicInfo.description}</p>

        {publicInfo.attributes.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {publicInfo.attributes.map((attr) => (
              <span
                key={attr}
                className="inline-flex h-6 items-center rounded-[6px] border border-line bg-surface-subtle px-2 text-caption leading-none text-ink-secondary"
              >
                {attr}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-3 text-caption leading-none text-ink-secondary">
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin
              size={16}
              strokeWidth={1.5}
              className="shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <span className="truncate leading-snug">{locationName}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
            <Clock size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
            <span>{relativeTime}</span>
          </span>
        </div>

        <div className="mt-3 flex min-h-[20px] items-center justify-between gap-2 text-caption leading-none">
          {bestMatch?.level === 'high' ? (
            <span className="inline-flex items-center gap-2 font-medium text-accent-text tabular-nums">
              <span aria-hidden="true" className="h-2 w-2 rounded-pill bg-accent" />
              <span>
                {EN.home.feed.highMatchPrefix} · {bestMatch.total}%
              </span>
            </span>
          ) : post.kind === 'found' ? (
            <span className="inline-flex items-center gap-1 text-ink-secondary">
              <Lock size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
              <span>{EN.home.feed.privacyProtected}</span>
            </span>
          ) : (
            <span />
          )}

          {interactive ? (
            <Link
              to={`/post/${post.id}`}
              className="inline-flex shrink-0 items-center gap-1 font-medium text-primary-text transition-colors duration-fast hover:underline"
            >
              <span>{EN.home.feed.viewDetails}</span>
              <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          ) : (
            <span className="text-caption text-ink-secondary">
              {EN.home.feed.previewFooterLabel}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
