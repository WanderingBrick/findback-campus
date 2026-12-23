import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { PostCardPreview } from '../components/PostCardPreview';
import {
  STAGE1_PREVIEW_LOCATIONS,
  STAGE1_PREVIEW_METRICS,
  STAGE1_PREVIEW_POSTS,
  type PreviewCategory,
} from '../data/stage1Preview';
import { EN } from '../i18n/en';

const CATEGORY_KEYS: PreviewCategory[] = [
  'umbrella',
  'electronics',
  'documents',
  'keys',
  'clothing',
  'bottle',
  'bag',
  'other',
];

export function HomePage() {
  const [activeKind, setActiveKind] = useState<'lost' | 'found'>('lost');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const lostCount = STAGE1_PREVIEW_POSTS.filter((p) => p.kind === 'lost').length;
  const foundCount = STAGE1_PREVIEW_POSTS.filter((p) => p.kind === 'found').length;
  const visiblePosts = STAGE1_PREVIEW_POSTS.filter((p) => p.kind === activeKind);

  return (
    <div className="pt-8">
      {/* Compact top summary: strictly within top 1/4 of viewport; feed stays the focal point */}
      <section className="border-b border-line pb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-page-title text-ink-primary">{EN.home.pageTitle}</h1>
            <p className="mt-1 text-body text-ink-secondary">{EN.home.subtitle}</p>
          </div>

          <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-ink-secondary tabular-nums">
            <div className="flex items-baseline gap-2">
              <dd className="text-[15px] font-semibold text-ink-primary">
                {STAGE1_PREVIEW_METRICS.openPosts}
              </dd>
              <dt>{EN.home.metrics.openPosts}</dt>
            </div>
            <span aria-hidden="true" className="h-4 w-px bg-line" />
            <div className="flex items-baseline gap-2">
              <dd className="text-[15px] font-semibold text-accent-text">
                {STAGE1_PREVIEW_METRICS.highMatches}
              </dd>
              <dt>{EN.home.metrics.highMatches}</dt>
            </div>
            <span aria-hidden="true" className="h-4 w-px bg-line" />
            <div className="flex items-baseline gap-2">
              <dd className="text-[15px] font-semibold text-ink-primary">
                {STAGE1_PREVIEW_METRICS.returned}
              </dd>
              <dt>{EN.home.metrics.returned}</dt>
            </div>
          </dl>
        </div>
      </section>

      {/* Main two-column workspace: 240px left filter sidebar + right card feed */}
      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[240px_1fr]">
        <aside aria-label={EN.home.filters.heading} className="w-full">
          {/* Mobile filter accordion trigger */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            className="flex h-10 w-full items-center justify-between rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-primary lg:hidden"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal size={16} strokeWidth={1.5} aria-hidden="true" />
              {EN.home.filters.mobileToggle}
            </span>
            <ChevronDown
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
              className={`transition-transform duration-fast ${mobileFiltersOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <div
            className={`${mobileFiltersOpen ? 'mt-4 block' : 'hidden'} space-y-5 lg:mt-0 lg:block`}
          >
            <div>
              <label
                htmlFor="stage1-search"
                className="mb-2 block text-caption font-medium text-ink-secondary"
              >
                {EN.home.filters.searchLabel}
              </label>
              <div className="relative">
                <Search
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id="stage1-search"
                  type="search"
                  readOnly
                  value=""
                  placeholder={EN.home.filters.searchPlaceholder}
                  className="h-10 w-full rounded-control border border-line-input bg-surface-card pl-9 pr-3 text-body text-ink-primary placeholder:text-ink-muted transition-colors duration-fast"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="stage1-category"
                className="mb-2 block text-caption font-medium text-ink-secondary"
              >
                {EN.home.filters.categoryLabel}
              </label>
              <div className="relative">
                <select
                  id="stage1-category"
                  defaultValue="all"
                  className="h-10 w-full appearance-none rounded-control border border-line-input bg-surface-card pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast"
                >
                  <option value="all">{EN.home.filters.allCategories}</option>
                  {CATEGORY_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {EN.categories[key]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="stage1-location"
                className="mb-2 block text-caption font-medium text-ink-secondary"
              >
                {EN.home.filters.locationLabel}
              </label>
              <div className="relative">
                <select
                  id="stage1-location"
                  defaultValue="all"
                  className="h-10 w-full appearance-none rounded-control border border-line-input bg-surface-card pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast"
                >
                  <option value="all">{EN.home.filters.allLocations}</option>
                  {STAGE1_PREVIEW_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="stage1-time"
                className="mb-2 block text-caption font-medium text-ink-secondary"
              >
                {EN.home.filters.timeRangeLabel}
              </label>
              <div className="relative">
                <select
                  id="stage1-time"
                  defaultValue="any"
                  className="h-10 w-full appearance-none rounded-control border border-line-input bg-surface-card pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast"
                >
                  <option value="any">{EN.home.filters.timeAny}</option>
                  <option value="24h">{EN.home.filters.time24h}</option>
                  <option value="7d">{EN.home.filters.time7d}</option>
                  <option value="30d">{EN.home.filters.time30d}</option>
                </select>
                <ChevronDown
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
              </div>
            </div>

            <p className="border-t border-line pt-4 text-caption text-ink-secondary">
              {EN.home.filters.stageNote}
            </p>
          </div>
        </aside>

        <section aria-label={EN.home.tabs.listLabel}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div
              role="tablist"
              aria-label={EN.home.tabs.listLabel}
              className="inline-flex rounded-control bg-surface-subtle p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeKind === 'lost'}
                onClick={() => setActiveKind('lost')}
                className={`inline-flex h-8 items-center gap-2 rounded-[6px] px-4 text-body font-medium transition-colors duration-fast ${
                  activeKind === 'lost'
                    ? 'bg-surface-card text-ink-primary shadow-card'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                <span>{EN.home.tabs.lost}</span>
                <span className="text-caption text-ink-secondary tabular-nums">{lostCount}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeKind === 'found'}
                onClick={() => setActiveKind('found')}
                className={`inline-flex h-8 items-center gap-2 rounded-[6px] px-4 text-body font-medium transition-colors duration-fast ${
                  activeKind === 'found'
                    ? 'bg-surface-card text-ink-primary shadow-card'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                <span>{EN.home.tabs.found}</span>
                <span className="text-caption text-ink-secondary tabular-nums">{foundCount}</span>
              </button>
            </div>

            <p className="text-caption text-ink-secondary tabular-nums">
              {EN.home.feed.showingLabel}{' '}
              <strong className="font-medium text-ink-primary">{visiblePosts.length}</strong>{' '}
              {EN.home.feed.itemsUnit}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {visiblePosts.map((post, index) => (
              <PostCardPreview key={post.id} post={post} index={index} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
