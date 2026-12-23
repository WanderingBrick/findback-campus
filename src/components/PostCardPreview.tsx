import { ArrowUpRight, Clock, Lock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { PreviewPost } from '../data/stage1Preview';
import { EN } from '../i18n/en';
import { CategoryBadge, DemoBadge, StatusBadge } from './Badges';
import { ItemEmojiThumb } from './ItemEmojiThumb';

interface PostCardPreviewProps {
  post: PreviewPost;
  index: number;
}

export function PostCardPreview({ post, index }: PostCardPreviewProps) {
  const staggerDelayMs = Math.min(index, 7) * 30;

  return (
    <article
      style={{ animationDelay: `${staggerDelayMs}ms` }}
      className="animate-card-enter flex flex-col justify-between rounded-card border border-line bg-surface-card p-5 shadow-card transition-[border-color,transform] duration-fast ease-standard hover:-translate-y-px hover:border-line-strong"
    >
      <div>
        <div className="flex items-start gap-4">
          <ItemEmojiThumb emoji={post.photoEmoji} category={post.category} />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={post.category} />
                <StatusBadge status={post.status} />
              </div>
              {post.isDemo && <DemoBadge />}
            </div>

            <h2 className="mt-2 truncate text-card-title text-ink-primary">
              <Link
                to={`/post/${post.id}`}
                className="rounded-sm transition-colors duration-fast hover:text-primary-text"
              >
                {post.title}
              </Link>
            </h2>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 text-body text-ink-secondary">{post.description}</p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {post.attributes.map((attr) => (
            <span
              key={attr}
              className="rounded-[6px] bg-surface-subtle px-2 py-1 text-caption text-ink-secondary"
            >
              {attr}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-2 text-caption text-ink-secondary">
          <span className="inline-flex min-w-0 items-center gap-2">
            <MapPin
              size={16}
              strokeWidth={1.5}
              className="shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <span className="truncate">{post.locationName}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
            <Clock size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
            {post.relativeTime}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-caption">
          {post.hasHighMatchHint ? (
            <span className="inline-flex items-center gap-2 font-medium text-accent-text">
              <span aria-hidden="true" className="h-2 w-2 rounded-pill bg-accent" />
              {EN.home.feed.highMatchHint}
            </span>
          ) : post.kind === 'found' ? (
            <span className="inline-flex items-center gap-2 text-ink-secondary">
              <Lock size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
              {EN.home.feed.privacyProtected}
            </span>
          ) : (
            <span />
          )}

          <Link
            to={`/post/${post.id}`}
            className="inline-flex items-center gap-1 font-medium text-primary-text transition-colors duration-fast hover:underline"
          >
            {EN.home.feed.viewDetails}
            <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
