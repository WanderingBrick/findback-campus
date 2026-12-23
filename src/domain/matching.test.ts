import { describe, expect, it } from 'vitest';
import { HOUR, LOCATIONS, T0, makeFound, makeLost } from './__fixtures__/posts';
import { haversineMeters } from './geo';
import {
  CATEGORY_MISMATCH_CAP,
  DIFFERENT_BUILDING_MAX_POINTS,
  NEUTRAL_MARK_POINTS,
  RARE_MARK_WORDS,
  SAME_BUILDING_POINTS,
  SCORE_WEIGHTS,
  TIME_CONTRADICTION_CAP,
  classifyLevel,
  rankMatches,
  rankMatchesForPost,
  scoreMatch,
} from './matching';
import { toPublicPost } from './privacy';
import type { MatchContext, MatchResult, Post, ScoreFactor, ScoreFactorKey } from './types';

const context: MatchContext = { locations: LOCATIONS };

function factorOf(result: MatchResult, key: ScoreFactorKey): ScoreFactor {
  const found = result.breakdown.find((factor) => factor.factor === key);
  if (!found) throw new Error(`Missing factor ${key}`);
  return found;
}

const score = (lost: Post, found: Post): MatchResult => scoreMatch(lost, found, context);

/** A lost/found pair that shares only category, place and time: exactly 70 points. */
function sparsePair(foundInfo: Partial<Post['publicInfo']> = {}): [Post, Post] {
  const lost = makeLost({
    title: 'Umbrella',
    description: '',
    attributes: ['sticker'],
    color: 'black',
    brand: 'Totes',
  });
  const found = makeFound({
    title: 'Parasol',
    description: '',
    attributes: ['scratch'],
    color: 'white',
    brand: 'Acme',
    ...foundInfo,
  });
  return [lost, found];
}

describe('score weights', () => {
  it('add up to 100', () => {
    const sum = Object.values(SCORE_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(sum).toBe(100);
  });
});

describe('scoreMatch: perfect match', () => {
  const result = score(makeLost(), makeFound());

  it('scores 100 and is rated high', () => {
    expect(result.total).toBe(100);
    expect(result.level).toBe('high');
    expect(result.caps).toEqual([]);
  });

  it('returns the five factors in order, each at its maximum', () => {
    expect(result.breakdown.map((factor) => factor.factor)).toEqual([
      'category',
      'location',
      'time',
      'attributes',
      'uniqueMark',
    ]);
    for (const factor of result.breakdown) {
      expect(factor.points).toBe(factor.maxPoints);
      expect(factor.reason.length).toBeGreaterThan(0);
    }
  });

  it('explains each factor in plain English', () => {
    expect(factorOf(result, 'category').reason).toBe('Same category: umbrella (+30)');
    expect(factorOf(result, 'location').reason).toBe('Same location: Library 3F Study Area (+20)');
    expect(factorOf(result, 'time').reason).toContain('2 h after the loss');
    expect(factorOf(result, 'attributes').reason).toContain('Shared tags: folding, black, sticker');
    expect(factorOf(result, 'uniqueMark').reason).toContain('sticker');
  });

  it('is deterministic', () => {
    expect(score(makeLost(), makeFound())).toEqual(result);
  });
});

describe('scoreMatch: argument validation', () => {
  it('rejects a found post in the lost position', () => {
    expect(() => score(makeFound(), makeFound())).toThrow(/lost post as first argument/);
  });

  it('rejects a lost post in the found position', () => {
    expect(() => score(makeLost(), makeLost())).toThrow(/found post as second argument/);
  });
});

describe('category factor and cap', () => {
  it('caps the total at 49 when categories differ, even if everything else is perfect', () => {
    const result = score(makeLost(), makeFound({ category: 'bag' }));
    const category = factorOf(result, 'category');
    expect(category.points).toBe(0);
    expect(category.reason).toContain('Different categories: umbrella vs bag');
    expect(category.reason).toContain(`capped at ${CATEGORY_MISMATCH_CAP}`);
    expect(result.caps).toEqual([{ limit: 49, cause: 'category' }]);
    // 0 + 20 + 20 + 20 + 10 = 70 uncapped
    expect(result.total).toBe(49);
    expect(result.level).toBe('low');
  });

  it('gives 10 points and no cap to related categories, in either direction', () => {
    const forward = score(makeLost({ category: 'bag' }), makeFound({ category: 'clothing' }));
    const reverse = score(makeLost({ category: 'clothing' }), makeFound({ category: 'bag' }));
    for (const result of [forward, reverse]) {
      expect(factorOf(result, 'category').points).toBe(10);
      expect(factorOf(result, 'category').reason).toContain('Related categories');
      expect(result.caps).toEqual([]);
      expect(result.total).toBe(80);
    }
  });

  it('does not treat unrelated categories as related', () => {
    const result = score(makeLost({ category: 'keys' }), makeFound({ category: 'clothing' }));
    expect(factorOf(result, 'category').points).toBe(0);
  });
});

describe('time factor and cap', () => {
  const timeFor = (hoursAfterLoss: number): MatchResult =>
    score(makeLost(), makeFound({ eventTime: T0 + hoursAfterLoss * HOUR }));

  it.each([
    [0, 20],
    [47.9, 20],
    [48, 20],
    [108, 14], // halfway through the 48 h to 7 d decay window
    [168, 8], // exactly 7 days
    [168.5, 3],
    [400, 3],
  ])('awards points for a find %s h after the loss: %s', (hours, expected) => {
    expect(factorOf(timeFor(hours), 'time').points).toBe(expected);
  });

  it('never rewards waiting longer', () => {
    let previous = Infinity;
    for (let hours = 0; hours <= 240; hours += 6) {
      const points = factorOf(timeFor(hours), 'time').points;
      expect(points).toBeLessThanOrEqual(previous);
      previous = points;
    }
  });

  it('describes long gaps in days', () => {
    expect(factorOf(timeFor(108), 'time').reason).toContain('4.5 days');
    expect(factorOf(timeFor(400), 'time').reason).toContain('more than 7 days');
  });

  it('scores a contradiction (found before lost) as 0 and caps the total at 39', () => {
    const result = timeFor(-1);
    const time = factorOf(result, 'time');
    expect(time.points).toBe(0);
    expect(time.reason).toContain('time contradiction');
    expect(time.reason).toContain('1 h before it was lost');
    expect(result.caps).toEqual([{ limit: TIME_CONTRADICTION_CAP, cause: 'time' }]);
    // 30 + 20 + 0 + 20 + 10 = 80 uncapped
    expect(result.total).toBe(39);
    expect(result.level).toBe('low');
  });

  it('applies the lower cap when both caps trigger', () => {
    const result = score(makeLost(), makeFound({ category: 'bag', eventTime: T0 - HOUR }));
    expect(result.caps).toHaveLength(2);
    expect(result.total).toBe(39);
  });

  it('treats a find at the exact same instant as inside the full-score window', () => {
    expect(factorOf(timeFor(0), 'time').points).toBe(20);
  });
});

describe('location factor', () => {
  const locationFor = (locationId: string): ScoreFactor =>
    factorOf(score(makeLost(), makeFound({ locationId })), 'location');

  it('awards 20 for the same location', () => {
    expect(locationFor('library-study').points).toBe(20);
  });

  it('awards 14 for the same building, different area', () => {
    const factor = locationFor('library-desk');
    expect(factor.points).toBe(14);
    expect(factor.reason).toBe('Same building (Library), different area (+14)');
  });

  it('decays by distance across buildings and states the distance in meters', () => {
    const near = locationFor('eng-hall');
    const mid = locationFor('cafeteria');
    const far = locationFor('athletic');
    const remote = locationFor('remote-gym');

    expect([near.points, mid.points, far.points, remote.points]).toEqual([12, 7, 3, 0]);
    expect(near.reason).toMatch(/Different buildings, about 400 m apart \(\+12\)/);
    expect(mid.reason).toMatch(/about 80\d m apart/);
    expect(remote.reason).toMatch(/about 5\d{3} m apart \(\+0\)/);
  });

  it('caps close cross-building distances at 13 so they stay below same-building (14)', () => {
    const adjacent: MatchContext = {
      locations: {
        a: { id: 'a', name: 'Library East Exit', building: 'Library', lat: 31.23, lng: 121.47 },
        b: {
          id: 'b',
          name: 'Annex West Door',
          building: 'Library Annex',
          lat: 31.2304,
          lng: 121.47,
        },
      },
    };
    const result = scoreMatch(
      makeLost({ locationId: 'a' }),
      makeFound({ locationId: 'b' }),
      adjacent,
    );
    const factor = factorOf(result, 'location');
    expect(factor.points).toBe(DIFFERENT_BUILDING_MAX_POINTS);
    expect(factor.points).toBeLessThan(SAME_BUILDING_POINTS);
    expect(factor.reason).toMatch(/Different buildings, about 4\d m apart \(\+13\)/);
  });

  it('matches the documented formula round(20 * exp(-d / 800)) when below the cross-building cap', () => {
    const lostLocation = LOCATIONS['library-study'];
    const targetLocation = LOCATIONS['eng-hall'];
    if (!lostLocation || !targetLocation) throw new Error('fixture missing');
    const meters = haversineMeters(lostLocation, targetLocation);
    expect(locationFor('eng-hall').points).toBe(Math.round(20 * Math.exp(-meters / 800)));
  });

  it('never increases as the found item gets farther away', () => {
    const locations: MatchContext['locations'] = { ...LOCATIONS };
    const sweep: Record<string, (typeof LOCATIONS)[string]> = { ...locations };
    const base = LOCATIONS['library-study'];
    if (!base) throw new Error('fixture missing');
    for (let step = 1; step <= 60; step += 1) {
      const id = `sweep-${step}`;
      sweep[id] = {
        id,
        name: id,
        building: `Building ${step}`,
        lat: base.lat + step * 0.0005,
        lng: base.lng,
      };
    }

    let previous = Infinity;
    for (let step = 1; step <= 60; step += 1) {
      const result = scoreMatch(makeLost(), makeFound({ locationId: `sweep-${step}` }), {
        locations: sweep,
      });
      const points = factorOf(result, 'location').points;
      expect(points).toBeLessThanOrEqual(previous);
      previous = points;
    }
    expect(previous).toBe(0);
  });

  it('scores 0 with an explanation when location data is missing', () => {
    const factor = locationFor('not-a-real-place');
    expect(factor.points).toBe(0);
    expect(factor.reason).toContain('unavailable');
  });

  it('still awards the same-location score when the shared id is missing from the lookup', () => {
    const result = scoreMatch(
      makeLost({ locationId: 'ghost' }),
      makeFound({ locationId: 'ghost' }),
      { locations: {} },
    );
    expect(factorOf(result, 'location').points).toBe(20);
    expect(factorOf(result, 'location').reason).toContain('ghost');
  });

  it('compares building names case-insensitively', () => {
    const custom: MatchContext = {
      locations: {
        a: { id: 'a', name: 'North Wing', building: 'Science Hall', lat: 31.23, lng: 121.47 },
        b: { id: 'b', name: 'South Wing', building: ' science hall ', lat: 31.24, lng: 121.48 },
      },
    };
    const result = scoreMatch(
      makeLost({ locationId: 'a' }),
      makeFound({ locationId: 'b' }),
      custom,
    );
    expect(factorOf(result, 'location').points).toBe(14);
  });
});

describe('attributes factor (three-way fusion)', () => {
  const attributesFor = (
    lostInfo: Partial<Post['publicInfo']>,
    foundInfo: Partial<Post['publicInfo']>,
  ): ScoreFactor => factorOf(score(makeLost(lostInfo), makeFound(foundInfo)), 'attributes');

  it('is worth 20 when tags, wording, color and brand all agree', () => {
    expect(attributesFor({}, {}).points).toBe(20);
  });

  it('blends tag overlap (Jaccard x 10) with the other signals', () => {
    // tags: 2 of 3 shared = 6.67; wording identical = 6; color 2; brand 2
    const factor = attributesFor({}, { attributes: ['folding', 'black'] });
    expect(factor.points).toBeCloseTo(16.7, 1);
    expect(factor.reason).toContain('Shared tags: folding, black (+6.7)');
  });

  it('scores wording similarity on its own (Jaccard x 6 after stop-word removal and stemming)', () => {
    const factor = attributesFor(
      { title: 'Blue notebook', description: '', attributes: [], color: 'blue', brand: undefined },
      {
        title: 'Blue notebooks cover',
        description: '',
        attributes: [],
        color: 'red',
        brand: undefined,
      },
    );
    // wording: {blue, notebook} vs {blue, notebook, cover} = 2/3 x 6 = 4; nothing else matches
    expect(factor.points).toBe(4);
    expect(factor.reason).toContain('Shared wording: blue, notebook (+4)');
    expect(factor.reason).toContain('Shared tags: none (+0)');
    expect(factor.reason).toContain('Color: different (+0)');
    expect(factor.reason).toContain('Brand: not provided on one or both posts (+0)');
  });

  it('recognizes inflected words as the same term', () => {
    const factor = attributesFor(
      { title: 'Folding umbrellas', description: '', attributes: [], color: '', brand: undefined },
      { title: 'Folded umbrella', description: '', attributes: [], color: '', brand: undefined },
    );
    expect(factor.points).toBe(6);
    expect(factor.reason).toContain('Shared wording: folding, umbrellas (+6)');
  });

  it('matches color and brand exactly, ignoring case and surrounding spaces', () => {
    const matching = attributesFor({}, { color: ' BLACK ', brand: 'TOTES' });
    expect(matching.points).toBe(20);
    expect(matching.reason).toContain('Color: both black');
    expect(matching.reason).toContain('Brand: both Totes');

    const different = attributesFor({}, { color: 'blue', brand: 'Acme' });
    expect(different.points).toBe(16);
    expect(different.reason).toContain('Color: different');
    expect(different.reason).toContain('Brand: different');
  });

  it('gives no color or brand credit when either side is blank', () => {
    const factor = attributesFor({ color: '', brand: undefined }, { color: '', brand: undefined });
    expect(factor.points).toBe(16);
    expect(factor.reason).toContain('Color: not provided on one or both posts');
  });

  it('gives no credit for two empty tag lists and two empty texts', () => {
    const factor = attributesFor(
      { title: '', description: '', attributes: [], color: '', brand: undefined },
      { title: '', description: '', attributes: [], color: '', brand: undefined },
    );
    expect(factor.points).toBe(0);
  });

  it('ignores blank tags', () => {
    const factor = attributesFor({ attributes: ['black', '  '] }, { attributes: ['black'] });
    expect(factor.reason).toContain('Shared tags: black (+10)');
  });
});

describe('unique mark factor', () => {
  const markFor = (lostTags: string[], foundTags: string[]): ScoreFactor =>
    factorOf(
      score(makeLost({ attributes: lostTags }), makeFound({ attributes: foundTags })),
      'uniqueMark',
    );

  it('awards 10 when both list the same rare mark', () => {
    const factor = markFor(['black', 'sticker'], ['sticker', 'folding']);
    expect(factor.points).toBe(10);
    expect(factor.reason).toContain('same distinguishing mark: sticker');
  });

  it('matches plural and inflected forms of a mark', () => {
    expect(markFor(['sticker'], ['stickers']).points).toBe(10);
    expect(markFor(['engraving'], ['engraved']).points).toBe(10);
  });

  it('awards 10 when at least one of several marks is shared', () => {
    const factor = markFor(['sticker', 'scratch'], ['scratch', 'charm']);
    expect(factor.points).toBe(10);
    expect(factor.reason).toContain('scratch');
  });

  it('awards 0 when both list marks but none are shared', () => {
    const factor = markFor(['sticker'], ['scratch']);
    expect(factor.points).toBe(0);
    expect(factor.reason).toContain('Distinguishing marks differ: lost sticker vs found scratch');
  });

  it('awards the neutral 4 when neither lists a mark', () => {
    const factor = markFor(['black', 'folding'], ['black']);
    expect(factor.points).toBe(4);
    expect(factor.reason).toContain('neutral');
  });

  it('awards the neutral 4 when only one side lists a mark, and says which', () => {
    const lostOnly = markFor(['sticker'], ['black']);
    expect(lostOnly.points).toBe(NEUTRAL_MARK_POINTS);
    expect(lostOnly.reason).toContain('Only the lost item');
    expect(lostOnly.reason).toContain('neutral');

    const foundOnly = markFor(['black'], ['sticker']);
    expect(foundOnly.points).toBe(NEUTRAL_MARK_POINTS);
    expect(foundOnly.reason).toContain('Only the found item');
    expect(foundOnly.reason).toContain('neutral');
  });

  it('keeps a rare-mark vocabulary that includes the documented examples', () => {
    for (const word of ['sticker', 'scratch', 'engraving', 'charm', 'tape']) {
      expect(RARE_MARK_WORDS).toContain(word);
    }
  });
});

describe('levels and boundaries', () => {
  it.each([
    [100, 'high'],
    [85, 'high'],
    [70, 'high'],
    [69, 'medium'],
    [50, 'medium'],
    [49, 'low'],
    [0, 'low'],
  ] as const)('classifies %s as %s', (total, level) => {
    expect(classifyLevel(total)).toBe(level);
  });

  it('rates an exact 70 as high', () => {
    const [lost, found] = sparsePair();
    const result = score(lost, found);
    // 30 category + 20 location + 20 time + 0 attributes + 0 unique mark
    expect(result.breakdown.map((factor) => factor.points)).toEqual([30, 20, 20, 0, 0]);
    expect(result.total).toBe(70);
    expect(result.level).toBe('high');
  });

  it('rates an exact 50 as medium', () => {
    const [lost, found] = sparsePair({ locationId: 'remote-gym' });
    const result = score(lost, found);
    // 30 + 0 (remote) + 20 + 0 + 0
    expect(result.total).toBe(50);
    expect(result.level).toBe('medium');
  });

  it('rates 64 as medium (same building instead of same place)', () => {
    const [lost, found] = sparsePair({ locationId: 'library-desk' });
    const result = score(lost, found);
    expect(result.total).toBe(64);
    expect(result.level).toBe('medium');
  });

  it('rates 49 as low', () => {
    const result = score(makeLost(), makeFound({ category: 'electronics' }));
    expect(result.total).toBe(49);
    expect(result.level).toBe('low');
  });

  it('rounds the factor sum to a whole-number total', () => {
    const result = score(makeLost(), makeFound({ attributes: ['folding', 'black'] }));
    // 30 + 20 + 20 + 16.7 + 4 (one-sided mark neutral) = 90.7 -> 91
    expect(result.total).toBe(91);
    expect(Number.isInteger(result.total)).toBe(true);
  });
});

describe('privacy of scoring', () => {
  const secret = 'zebra-pattern hidden marker 9917';
  const withSecret = makeFound(
    {},
    {
      verification: {
        hiddenDetail: secret,
        question: 'What pattern is on the handle?',
        acceptedAnswers: ['zebra'],
      },
      handoverInfo: 'Room 9917, ask for Dana',
    },
  );

  it('produces the same result with or without hidden verification data', () => {
    expect(score(makeLost(), withSecret)).toEqual(score(makeLost(), makeFound()));
  });

  it('never exposes hidden text in any reason', () => {
    const serialized = JSON.stringify(score(makeLost(), withSecret));
    expect(serialized).not.toContain('zebra');
    expect(serialized).not.toContain('9917');
    expect(serialized).not.toContain('Dana');
  });

  it('accepts public views, which cannot carry hidden data at all', () => {
    const result = scoreMatch(toPublicPost(makeLost()), toPublicPost(withSecret), context);
    expect(result.total).toBe(100);
  });
});

describe('rankMatches', () => {
  const lost = makeLost();
  const best = makeFound({}, { id: 'found-best' });
  const sameBuilding = makeFound({ locationId: 'library-desk' }, { id: 'found-building' });
  const wrongCategory = makeFound({ category: 'bag' }, { id: 'found-bag' });
  const candidates = [wrongCategory, sameBuilding, best];

  it('sorts by total score, highest first', () => {
    const ranked = rankMatches(lost, candidates, context);
    expect(ranked.map((entry) => entry.post.id)).toEqual([
      'found-best',
      'found-building',
      'found-bag',
    ]);
    expect(ranked.map((entry) => entry.result.total)).toEqual([100, 94, 49]);
  });

  it('filters by minimum score, keeping the boundary value', () => {
    expect(rankMatches(lost, candidates, context, { minScore: 50 })).toHaveLength(2);
    expect(rankMatches(lost, candidates, context, { minScore: 49 })).toHaveLength(3);
    expect(rankMatches(lost, candidates, context, { minScore: 101 })).toHaveLength(0);
  });

  it('ignores candidates that are not found posts', () => {
    const ranked = rankMatches(lost, [makeLost({}, { id: 'another-lost' }), best], context);
    expect(ranked.map((entry) => entry.post.id)).toEqual(['found-best']);
  });

  it('breaks ties by newer post first, then by id', () => {
    const older = makeFound({}, { id: 'b', createdAt: T0 + 1 * HOUR });
    const newer = makeFound({}, { id: 'a', createdAt: T0 + 5 * HOUR });
    const sameTimeA = makeFound({}, { id: 'c-a', createdAt: T0 + 2 * HOUR });
    const sameTimeB = makeFound({}, { id: 'c-b', createdAt: T0 + 2 * HOUR });
    const ranked = rankMatches(lost, [sameTimeB, older, sameTimeA, newer], context);
    expect(ranked.map((entry) => entry.post.id)).toEqual(['a', 'c-a', 'c-b', 'b']);
  });

  it('returns an empty list for no candidates and does not mutate its input', () => {
    expect(rankMatches(lost, [], context)).toEqual([]);
    const input = [...candidates];
    rankMatches(lost, input, context);
    expect(input).toEqual(candidates);
  });

  it('preserves the original post objects', () => {
    const ranked = rankMatches(lost, [best], context);
    expect(ranked[0]?.post).toBe(best);
  });
});

describe('rankMatchesForPost', () => {
  const lost = makeLost({}, { id: 'lost-main' });
  const foundHigh = makeFound({}, { id: 'found-high', createdAt: T0 + 4 * HOUR });
  const foundTieOlder = makeFound({}, { id: 'found-a', createdAt: T0 + 2 * HOUR });
  const foundTieSame = makeFound({}, { id: 'found-b', createdAt: T0 + 2 * HOUR });
  const foundClosed = makeFound({}, { id: 'found-closed', status: 'closed' });
  const foundLow = makeFound({ category: 'keys' }, { id: 'found-low' });

  it('ranks active opposite-kind candidates for a lost post and skips inactive by default', () => {
    const ranked = rankMatchesForPost(
      lost,
      [lost, foundLow, foundTieSame, foundClosed, foundTieOlder, foundHigh],
      context,
    );
    expect(ranked.map((e) => e.post.id)).toEqual(['found-high', 'found-a', 'found-b', 'found-low']);
  });

  it('ranks opposite-kind lost candidates when given a found post', () => {
    const otherLost = makeLost({ category: 'bottle' }, { id: 'lost-other' });
    const ranked = rankMatchesForPost(foundHigh, [foundHigh, otherLost, lost], context);
    expect(ranked.map((e) => e.post.id)).toEqual(['lost-main', 'lost-other']);
    expect(ranked[0]?.result.total).toBe(100);
    expect(ranked[1]?.result.total).toBe(49);
  });

  it('respects minScore and includeInactive options', () => {
    const withInactive = rankMatchesForPost(lost, [foundClosed, foundLow], context, {
      includeInactive: true,
      minScore: 70,
    });
    expect(withInactive.map((e) => e.post.id)).toEqual(['found-closed']);
  });
});
