import { describe, expect, it } from 'vitest';
import { HOUR, LOCATIONS, T0, makeFound, makeLost } from './__fixtures__/posts';
import { toPublicPost } from './privacy';
import {
  DEFAULT_FEED_FILTERS,
  computeFeedMetrics,
  filterAndSearchPosts,
  getBestMatchSummary,
  scoreSearchRelevance,
} from './search';
import type { MatchContext, PublicPost } from './types';

const context: MatchContext = { locations: LOCATIONS };
const NOW = T0 + 10 * HOUR;

const umbrellaLost: PublicPost = toPublicPost(
  makeLost(
    {
      category: 'umbrella',
      title: 'Black folding umbrella',
      description: 'Matte handle left near the quiet study window',
      color: 'black',
      brand: 'Muji',
      attributes: ['folding', 'black', 'sticker'],
      locationId: 'library-study',
      eventTime: NOW - 4 * HOUR,
    },
    { id: 'lost-umbrella', createdAt: NOW - 3 * HOUR },
  ),
);

const earbudsLost: PublicPost = toPublicPost(
  makeLost(
    {
      category: 'electronics',
      title: 'White wireless earbuds case',
      description: 'Dropped near power strip after engineering lecture',
      color: 'white',
      brand: 'Apple',
      attributes: ['white', 'wireless', 'scratch'],
      locationId: 'eng-hall',
      eventTime: NOW - 3 * 24 * HOUR,
    },
    { id: 'lost-earbuds', createdAt: NOW - 70 * HOUR },
  ),
);

const oldBottleLost: PublicPost = toPublicPost(
  makeLost(
    {
      category: 'bottle',
      title: 'Navy insulated bottle',
      description: 'Stainless metal flask left outside locker room',
      color: 'navy',
      brand: undefined,
      attributes: ['navy', 'metal'],
      locationId: 'athletic',
      eventTime: NOW - 15 * 24 * HOUR,
    },
    { id: 'lost-bottle', createdAt: NOW - 15 * 24 * HOUR },
  ),
);

const umbrellaFound: PublicPost = toPublicPost(
  makeFound(
    {
      category: 'umbrella',
      title: 'Black folding umbrella at library desk',
      description: 'Compact umbrella turned in to front desk',
      color: 'black',
      brand: 'Muji',
      attributes: ['folding', 'black', 'sticker'],
      locationId: 'library-desk',
      eventTime: NOW - 2 * HOUR,
    },
    { id: 'found-umbrella', createdAt: NOW - 2 * HOUR },
  ),
);

const returnedFound: PublicPost = toPublicPost(
  makeFound(
    {
      category: 'keys',
      title: 'Silver dorm keys',
      description: 'Keys returned to owner',
      color: 'silver',
      brand: undefined,
      attributes: ['silver'],
      locationId: 'cafeteria',
      eventTime: NOW - 5 * HOUR,
    },
    { id: 'found-keys-returned', status: 'returned', createdAt: NOW - 5 * HOUR },
  ),
);

describe('scoreSearchRelevance', () => {
  it('returns 0 for empty or symbol-only queries', () => {
    expect(scoreSearchRelevance(umbrellaLost, '', context)).toBe(0);
    expect(scoreSearchRelevance(umbrellaLost, '   ---  ', context)).toBe(0);
  });

  it('ranks primary field matches higher than secondary or unrelated posts', () => {
    const exact = scoreSearchRelevance(umbrellaLost, 'black umbrella', context);
    const partial = scoreSearchRelevance(umbrellaLost, 'black keyboard', context);
    const unrelated = scoreSearchRelevance(earbudsLost, 'black umbrella', context);

    expect(exact).toBeGreaterThan(partial);
    expect(partial).toBeGreaterThan(0);
    expect(unrelated).toBe(0);
  });

  it('matches inflected stems, location names, prefixes, and 1-edit typos', () => {
    expect(scoreSearchRelevance(umbrellaLost, 'umbrellas', context)).toBeGreaterThan(0);
    expect(scoreSearchRelevance(umbrellaLost, 'library', context)).toBeGreaterThan(0);
    expect(scoreSearchRelevance(umbrellaLost, 'fold', context)).toBeGreaterThan(0);
    expect(scoreSearchRelevance(umbrellaLost, 'umbr', context)).toBeGreaterThan(0);
    expect(scoreSearchRelevance(umbrellaLost, 'umbrela', context)).toBeGreaterThan(0);
    expect(scoreSearchRelevance(umbrellaLost, 'windo', context)).toBeGreaterThan(0);
    expect(scoreSearchRelevance(umbrellaLost, 'stud', context)).toBeGreaterThan(0);
  });

  it('handles stop-word-only queries gracefully without crashing', () => {
    expect(scoreSearchRelevance(umbrellaLost, 'the near', context)).toBe(0);
  });

  it('handles missing locations safely', () => {
    const unknownLoc = toPublicPost(makeLost({ locationId: 'missing-id' }));
    expect(scoreSearchRelevance(unknownLoc, 'umbrella', context)).toBeGreaterThan(0);
  });
});

describe('filterAndSearchPosts', () => {
  const allPosts = [oldBottleLost, earbudsLost, umbrellaLost, umbrellaFound, returnedFound];

  it('filters by kind and sorts newest event first when query is empty', () => {
    const lost = filterAndSearchPosts(allPosts, DEFAULT_FEED_FILTERS, context, NOW);
    expect(lost.map((e) => e.post.id)).toEqual(['lost-umbrella', 'lost-earbuds', 'lost-bottle']);
    expect(lost.every((e) => e.relevance === null)).toBe(true);

    const found = filterAndSearchPosts(
      allPosts,
      { ...DEFAULT_FEED_FILTERS, kind: 'found' },
      context,
      NOW,
    );
    expect(found.map((e) => e.post.id)).toEqual(['found-umbrella', 'found-keys-returned']);
  });

  it('filters by category, location, and timestamp time range', () => {
    const byCat = filterAndSearchPosts(
      allPosts,
      { ...DEFAULT_FEED_FILTERS, category: 'electronics' },
      context,
      NOW,
    );
    expect(byCat.map((e) => e.post.id)).toEqual(['lost-earbuds']);

    const byLoc = filterAndSearchPosts(
      allPosts,
      { ...DEFAULT_FEED_FILTERS, locationId: 'library-study' },
      context,
      NOW,
    );
    expect(byLoc.map((e) => e.post.id)).toEqual(['lost-umbrella']);

    const within24h = filterAndSearchPosts(
      allPosts,
      { ...DEFAULT_FEED_FILTERS, timeRange: '24h' },
      context,
      NOW,
    );
    expect(within24h.map((e) => e.post.id)).toEqual(['lost-umbrella']);

    const within7d = filterAndSearchPosts(
      allPosts,
      { ...DEFAULT_FEED_FILTERS, timeRange: '7d' },
      context,
      NOW,
    );
    expect(within7d.map((e) => e.post.id)).toEqual(['lost-umbrella', 'lost-earbuds']);

    const within30d = filterAndSearchPosts(
      allPosts,
      { ...DEFAULT_FEED_FILTERS, timeRange: '30d' },
      context,
      NOW,
    );
    expect(within30d).toHaveLength(3);
  });

  it('ranks results by text similarity descending when a keyword query is provided', () => {
    const strongBlack = toPublicPost(
      makeLost(
        {
          title: 'Black folding umbrella',
          attributes: ['black', 'folding'],
          eventTime: NOW - 8 * HOUR,
        },
        { id: 'older-strong' },
      ),
    );
    const weakBlack = toPublicPost(
      makeLost(
        {
          category: 'bottle',
          title: 'Water bottle',
          description: 'Has a black cap',
          color: 'navy',
          brand: undefined,
          attributes: ['metal'],
          eventTime: NOW - 1 * HOUR,
        },
        { id: 'newer-weak' },
      ),
    );

    const ranked = filterAndSearchPosts(
      [weakBlack, strongBlack],
      { ...DEFAULT_FEED_FILTERS, query: 'black folding umbrella' },
      context,
      NOW,
    );

    expect(ranked.map((e) => e.post.id)).toEqual(['older-strong', 'newer-weak']);
    expect(ranked[0]?.relevance ?? 0).toBeGreaterThan(ranked[1]?.relevance ?? 0);
  });

  it('breaks ties deterministically by eventTime, createdAt, and id', () => {
    const a = toPublicPost(makeLost({ eventTime: NOW - HOUR }, { id: 'a', createdAt: NOW }));
    const b = toPublicPost(makeLost({ eventTime: NOW - HOUR }, { id: 'b', createdAt: NOW }));
    const c = toPublicPost(makeLost({ eventTime: NOW - HOUR }, { id: 'c', createdAt: NOW - HOUR }));

    const noQuery = filterAndSearchPosts([b, c, a], DEFAULT_FEED_FILTERS, context, NOW);
    expect(noQuery.map((e) => e.post.id)).toEqual(['a', 'b', 'c']);

    const withQuery = filterAndSearchPosts(
      [b, a],
      { ...DEFAULT_FEED_FILTERS, query: 'umbrella' },
      context,
      NOW,
    );
    expect(withQuery.map((e) => e.post.id)).toEqual(['a', 'b']);
  });
});

describe('computeFeedMetrics', () => {
  it('computes open posts, high match pairs, and returned count from real scores', () => {
    const metrics = computeFeedMetrics(
      [umbrellaLost, earbudsLost, umbrellaFound, returnedFound],
      context,
    );
    expect(metrics).toEqual({
      openPosts: 3,
      highMatchPairs: 1,
      returnedPosts: 1,
    });
  });

  it('excludes closed or returned posts from open count and high match pairs', () => {
    const closedFound = toPublicPost(makeFound({}, { id: 'closed-f', status: 'closed' }));
    const metrics = computeFeedMetrics([umbrellaLost, closedFound], context);
    expect(metrics).toEqual({ openPosts: 1, highMatchPairs: 0, returnedPosts: 0 });
  });
});

describe('getBestMatchSummary', () => {
  it('returns the highest-scoring opposite-kind match for both lost and found posts', () => {
    const posts = [umbrellaLost, earbudsLost, umbrellaFound, returnedFound];
    const forLost = getBestMatchSummary(umbrellaLost, posts, context);
    expect(forLost?.candidateId).toBe('found-umbrella');
    expect(forLost?.level).toBe('high');
    expect(forLost?.total ?? 0).toBeGreaterThanOrEqual(85);

    const forFound = getBestMatchSummary(umbrellaFound, posts, context);
    expect(forFound?.candidateId).toBe('lost-umbrella');
    expect(forFound?.level).toBe('high');
  });

  it('returns null for inactive posts or when no opposite-kind active posts exist', () => {
    expect(getBestMatchSummary(returnedFound, [umbrellaLost, returnedFound], context)).toBeNull();
    expect(getBestMatchSummary(umbrellaLost, [umbrellaLost, earbudsLost], context)).toBeNull();
  });

  it('breaks equal score ties deterministically by candidate id', () => {
    const foundB = toPublicPost(makeFound({ eventTime: NOW - 2 * HOUR }, { id: 'found-b' }));
    const foundA = toPublicPost(makeFound({ eventTime: NOW - 2 * HOUR }, { id: 'found-a' }));
    const best = getBestMatchSummary(umbrellaLost, [umbrellaLost, foundB, foundA], context);
    expect(best?.candidateId).toBe('found-a');
  });
});
