import { ChevronDown, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CountUpNumber } from '../components/CountUpNumber';
import { EmptyState } from '../components/EmptyState';
import { PostCard } from '../components/PostCard';
import { ITEM_CATEGORIES } from '../data/constants';
import { CAMPUS_LOCATION_MAP, CAMPUS_LOCATIONS } from '../data/locations';
import { toPublicPost } from '../domain/privacy';
import {
  computeFeedMetrics,
  filterAndSearchPosts,
  getBestMatchSummary,
  type TimeRangeFilter,
} from '../domain/search';
import type { ItemCategory } from '../domain/types';
import { EN } from '../i18n/en';
import { usePostStore } from '../store/postStore';

const MATCH_CONTEXT = { locations: CAMPUS_LOCATION_MAP };

export function HomePage() {
  const posts = usePostStore((state) => state.posts);
  const filters = usePostStore((state) => state.filters);
  const setKind = usePostStore((state) => state.setKind);
  const setCategory = usePostStore((state) => state.setCategory);
  const setLocationId = usePostStore((state) => state.setLocationId);
  const setTimeRange = usePostStore((state) => state.setTimeRange);
  const setQuery = usePostStore((state) => state.setQuery);
  const resetFilters = usePostStore((state) => state.resetFilters);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  // Capture a stable reference timestamp per mount so pure domain calls remain deterministic per render.
  const [renderNow] = useState(() => Date.now());

  // Physically strip verification & handoverInfo before any feed calculation or rendering.
  const publicPosts = useMemo(() => posts.map(toPublicPost), [posts]);

  const metrics = useMemo(() => computeFeedMetrics(publicPosts, MATCH_CONTEXT), [publicPosts]);

  const lostResults = useMemo(
    () => filterAndSearchPosts(publicPosts, { ...filters, kind: 'lost' }, MATCH_CONTEXT, renderNow),
    [publicPosts, filters, renderNow],
  );
  const foundResults = useMemo(
    () =>
      filterAndSearchPosts(publicPosts, { ...filters, kind: 'found' }, MATCH_CONTEXT, renderNow),
    [publicPosts, filters, renderNow],
  );

  const visibleEntries = filters.kind === 'lost' ? lostResults : foundResults;

  const bestMatchById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getBestMatchSummary>>();
    for (const { post } of visibleEntries) {
      map.set(post.id, getBestMatchSummary(post, publicPosts, MATCH_CONTEXT));
    }
    return map;
  }, [visibleEntries, publicPosts]);

  const activeFilterCount =
    (filters.category !== 'all' ? 1 : 0) +
    (filters.locationId !== 'all' ? 1 : 0) +
    (filters.timeRange !== 'all' ? 1 : 0) +
    (filters.query.trim().length > 0 ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;
  const hasQuery = filters.query.trim().length > 0;
  const countUnit =
    visibleEntries.length === 1 ? EN.home.feed.itemSingular : EN.home.feed.itemPlural;

  return (
    <div className="pt-8">
      {/* Compact top summary: stays within top 1/4 of viewport; feed stays the focal point */}
      <section className="border-b border-line pb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-page-title text-ink-primary">{EN.home.pageTitle}</h1>
            <p className="mt-1 text-body text-ink-secondary">{EN.home.subtitle}</p>
          </div>

          <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 text-caption text-ink-secondary tabular-nums">
            <div className="flex items-baseline gap-2">
              <dd className="text-[15px] font-semibold text-ink-primary">
                <CountUpNumber value={metrics.openPosts} />
              </dd>
              <dt>{EN.home.metrics.openPosts}</dt>
            </div>
            <span aria-hidden="true" className="h-4 w-px bg-line" />
            <div className="flex items-baseline gap-2">
              <dd className="text-[15px] font-semibold text-accent-text">
                <CountUpNumber value={metrics.highMatchPairs} />
              </dd>
              <dt>{EN.home.metrics.highMatches}</dt>
            </div>
            <span aria-hidden="true" className="h-4 w-px bg-line" />
            <div className="flex items-baseline gap-2">
              <dd className="text-[15px] font-semibold text-ink-primary">
                <CountUpNumber value={metrics.returnedPosts} />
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
              <span>{EN.home.filters.mobileToggle}</span>
              {hasActiveFilters && (
                <span className="inline-flex items-center rounded-pill bg-primary-tint px-2 py-0.5 text-badge text-primary-text tabular-nums">
                  {activeFilterCount}
                </span>
              )}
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
                htmlFor="feed-search"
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
                  id="feed-search"
                  type="text"
                  value={filters.query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={EN.home.filters.searchPlaceholder}
                  className={`h-10 w-full rounded-control border border-line-input bg-surface-card pl-9 text-body text-ink-primary placeholder:text-ink-muted transition-colors duration-fast ${
                    hasQuery ? 'pr-9' : 'pr-3'
                  }`}
                />
                {hasQuery && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label={EN.home.filters.clearSearchLabel}
                    className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[6px] text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
                  >
                    <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                )}
              </div>
              {hasQuery && (
                <p className="mt-2 text-caption text-primary-text">
                  {EN.home.filters.rankedBySimilarity}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="feed-category"
                className="mb-2 block text-caption font-medium text-ink-secondary"
              >
                {EN.home.filters.categoryLabel}
              </label>
              <div className="relative">
                <select
                  id="feed-category"
                  value={filters.category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory | 'all')}
                  className="h-10 w-full appearance-none rounded-control border border-line-input bg-surface-card pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast"
                >
                  <option value="all">{EN.home.filters.allCategories}</option>
                  {ITEM_CATEGORIES.map((key) => (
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
                htmlFor="feed-location"
                className="mb-2 block text-caption font-medium text-ink-secondary"
              >
                {EN.home.filters.locationLabel}
              </label>
              <div className="relative">
                <select
                  id="feed-location"
                  value={filters.locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="h-10 w-full appearance-none rounded-control border border-line-input bg-surface-card pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast"
                >
                  <option value="all">{EN.home.filters.allLocations}</option>
                  {CAMPUS_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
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
                htmlFor="feed-time"
                className="mb-2 block text-caption font-medium text-ink-secondary"
              >
                {EN.home.filters.timeRangeLabel}
              </label>
              <div className="relative">
                <select
                  id="feed-time"
                  value={filters.timeRange}
                  onChange={(e) => setTimeRange(e.target.value as TimeRangeFilter)}
                  className="h-10 w-full appearance-none rounded-control border border-line-input bg-surface-card pl-3 pr-9 text-body text-ink-primary transition-colors duration-fast"
                >
                  <option value="all">{EN.home.filters.timeAny}</option>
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

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-secondary transition-colors duration-fast hover:border-line-strong hover:text-ink-primary"
              >
                <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
                {EN.home.filters.clearAll}
              </button>
            )}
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
                aria-selected={filters.kind === 'lost'}
                onClick={() => setKind('lost')}
                className={`inline-flex h-8 items-center gap-2 rounded-[6px] px-4 text-body font-medium transition-colors duration-fast ${
                  filters.kind === 'lost'
                    ? 'bg-surface-card text-ink-primary shadow-card'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                <span>{EN.home.tabs.lost}</span>
                <span className="text-caption text-ink-secondary tabular-nums">
                  {lostResults.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={filters.kind === 'found'}
                onClick={() => setKind('found')}
                className={`inline-flex h-8 items-center gap-2 rounded-[6px] px-4 text-body font-medium transition-colors duration-fast ${
                  filters.kind === 'found'
                    ? 'bg-surface-card text-ink-primary shadow-card'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                <span>{EN.home.tabs.found}</span>
                <span className="text-caption text-ink-secondary tabular-nums">
                  {foundResults.length}
                </span>
              </button>
            </div>

            <p className="text-caption text-ink-secondary tabular-nums">
              {EN.home.feed.showingLabel}{' '}
              <strong className="font-medium text-ink-primary">{visibleEntries.length}</strong>{' '}
              {countUnit}
            </p>
          </div>

          {visibleEntries.length === 0 ? (
            <EmptyState hasActiveFilters={hasActiveFilters} onResetFilters={resetFilters} />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {visibleEntries.map(({ post }, index) => (
                <PostCard
                  key={post.id}
                  post={post}
                  locationName={
                    CAMPUS_LOCATION_MAP[post.publicInfo.locationId]?.name ??
                    EN.home.feed.unknownLocation
                  }
                  bestMatch={bestMatchById.get(post.id) ?? null}
                  now={renderNow}
                  index={index}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
