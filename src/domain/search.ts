/**
 * Pure feed filtering, similarity-ranked keyword search, and overview metrics.
 * Zero UI or clock dependencies — `now` and `MatchContext` are injected by callers.
 */

import { HOUR_MS, scoreMatch } from './matching';
import { jaccard, levenshtein, removeStopWords, stem, tokenize } from './similarity';
import type { ItemCategory, MatchContext, MatchLevel, PostKind, PublicPost } from './types';

export type TimeRangeFilter = 'all' | '24h' | '7d' | '30d';

export interface FeedFilters {
  kind: PostKind;
  category: ItemCategory | 'all';
  locationId: string | 'all';
  timeRange: TimeRangeFilter;
  query: string;
}

export const DEFAULT_FEED_FILTERS: FeedFilters = {
  kind: 'lost',
  category: 'all',
  locationId: 'all',
  timeRange: 'all',
  query: '',
};

export const TIME_RANGE_WINDOW_MS: Readonly<Record<Exclude<TimeRangeFilter, 'all'>, number>> = {
  '24h': 24 * HOUR_MS,
  '7d': 7 * 24 * HOUR_MS,
  '30d': 30 * 24 * HOUR_MS,
};

export interface RankedSearchPost<T extends PublicPost> {
  post: T;
  /** Relevance score in (0, 1] when a keyword query is active; null otherwise. */
  relevance: number | null;
}

export interface FeedMetrics {
  openPosts: number;
  highMatchPairs: number;
  returnedPosts: number;
}

export interface BestMatchSummary {
  candidateId: string;
  total: number;
  level: MatchLevel;
}

const round3 = (value: number): number => Math.round(value * 1000) / 1000;

function extractQueryStems(query: string): string[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const filtered = removeStopWords(tokens);
  const effective = filtered.length > 0 ? filtered : tokens;
  return [...new Set(effective.map(stem))];
}

function collectStems(parts: readonly (string | undefined)[]): Set<string> {
  const stems = new Set<string>();
  for (const part of parts) {
    if (!part) continue;
    for (const token of removeStopWords(tokenize(part))) {
      stems.add(stem(token));
    }
  }
  return stems;
}

function bestTermScore(
  queryStem: string,
  primaryStems: ReadonlySet<string>,
  secondaryStems: ReadonlySet<string>,
): number {
  if (primaryStems.has(queryStem)) return 1;
  if (secondaryStems.has(queryStem)) return 0.85;

  let best = 0;
  for (const target of primaryStems) {
    if (queryStem.length >= 3 && target.startsWith(queryStem)) {
      best = Math.max(best, 0.78);
    } else if (queryStem.length >= 4 && levenshtein(queryStem, target) <= 1) {
      best = Math.max(best, 0.68);
    }
  }
  for (const target of secondaryStems) {
    if (queryStem.length >= 3 && target.startsWith(queryStem)) {
      best = Math.max(best, 0.7);
    } else if (queryStem.length >= 4 && levenshtein(queryStem, target) <= 1) {
      best = Math.max(best, 0.6);
    }
  }
  return best;
}

/**
 * Similarity score for keyword search against a public post (0 when unrelated, up to 1).
 * Combines stemmed query coverage (with light prefix & edit-distance tolerance) and Jaccard overlap.
 */
export function scoreSearchRelevance(
  post: PublicPost,
  query: string,
  context: MatchContext,
): number {
  const queryStems = extractQueryStems(query);
  if (queryStems.length === 0) return 0;

  const info = post.publicInfo;
  const location = context.locations[info.locationId];

  const primaryStems = collectStems([
    info.title,
    info.category,
    info.color,
    info.brand,
    ...info.attributes,
  ]);
  const secondaryStems = collectStems([info.description, location?.name, location?.building]);
  const allDocStems = new Set<string>([...primaryStems, ...secondaryStems]);

  let coverageSum = 0;
  let matchedTerms = 0;
  for (const qs of queryStems) {
    const score = bestTermScore(qs, primaryStems, secondaryStems);
    if (score > 0) {
      matchedTerms += 1;
      coverageSum += score;
    }
  }
  if (matchedTerms === 0) return 0;

  const coverage = coverageSum / queryStems.length;
  const jaccardScore = jaccard(queryStems, allDocStems);
  return round3(Math.min(1, coverage * 0.75 + jaccardScore * 0.25));
}

function matchesNonQueryFilters(post: PublicPost, filters: FeedFilters, now: number): boolean {
  if (post.kind !== filters.kind) return false;
  if (filters.category !== 'all' && post.publicInfo.category !== filters.category) return false;
  if (filters.locationId !== 'all' && post.publicInfo.locationId !== filters.locationId) {
    return false;
  }
  if (filters.timeRange !== 'all') {
    const windowMs = TIME_RANGE_WINDOW_MS[filters.timeRange];
    if (now - post.publicInfo.eventTime > windowMs) return false;
  }
  return true;
}

/**
 * Apply structured filters and rank by text similarity when `filters.query` is non-empty.
 * Without a query, posts are ordered newest event first (ties broken by createdAt, then id).
 */
export function filterAndSearchPosts<T extends PublicPost>(
  posts: readonly T[],
  filters: FeedFilters,
  context: MatchContext,
  now: number,
): RankedSearchPost<T>[] {
  const filtered = posts.filter((post) => matchesNonQueryFilters(post, filters, now));
  const trimmedQuery = filters.query.trim();

  if (trimmedQuery.length === 0) {
    return filtered
      .map((post) => ({ post, relevance: null }))
      .sort(
        (a, b) =>
          b.post.publicInfo.eventTime - a.post.publicInfo.eventTime ||
          b.post.createdAt - a.post.createdAt ||
          a.post.id.localeCompare(b.post.id),
      );
  }

  return filtered
    .map((post) => ({
      post,
      relevance: scoreSearchRelevance(post, trimmedQuery, context),
    }))
    .filter((entry) => entry.relevance > 0)
    .sort(
      (a, b) =>
        b.relevance - a.relevance ||
        b.post.publicInfo.eventTime - a.post.publicInfo.eventTime ||
        a.post.id.localeCompare(b.post.id),
    );
}

const isMatchableStatus = (status: PublicPost['status']): boolean =>
  status === 'open' || status === 'matched';

/** Compute live Home header statistics using the real matching engine. */
export function computeFeedMetrics(
  posts: readonly PublicPost[],
  context: MatchContext,
): FeedMetrics {
  let openPosts = 0;
  let returnedPosts = 0;
  const activeLost: PublicPost[] = [];
  const activeFound: PublicPost[] = [];

  for (const post of posts) {
    if (post.status === 'open') openPosts += 1;
    if (post.status === 'returned') returnedPosts += 1;
    if (isMatchableStatus(post.status)) {
      if (post.kind === 'lost') activeLost.push(post);
      else activeFound.push(post);
    }
  }

  let highMatchPairs = 0;
  for (const lost of activeLost) {
    for (const found of activeFound) {
      if (scoreMatch(lost, found, context).level === 'high') {
        highMatchPairs += 1;
      }
    }
  }

  return { openPosts, highMatchPairs, returnedPosts };
}

/** Find the highest-scoring active opposite-kind match for a single public post. */
export function getBestMatchSummary(
  post: PublicPost,
  allPosts: readonly PublicPost[],
  context: MatchContext,
): BestMatchSummary | null {
  if (!isMatchableStatus(post.status)) return null;

  let best: BestMatchSummary | null = null;
  for (const candidate of allPosts) {
    if (candidate.kind === post.kind || !isMatchableStatus(candidate.status)) continue;
    const result =
      post.kind === 'lost'
        ? scoreMatch(post, candidate, context)
        : scoreMatch(candidate, post, context);
    if (
      !best ||
      result.total > best.total ||
      (result.total === best.total && candidate.id.localeCompare(best.candidateId) < 0)
    ) {
      best = { candidateId: candidate.id, total: result.total, level: result.level };
    }
  }
  return best;
}
