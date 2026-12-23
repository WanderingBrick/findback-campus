/**
 * Explainable five-factor matching engine.
 *
 * Pure and deterministic: no randomness, no clock access, no I/O. Reference data (campus
 * locations) is injected through `MatchContext`. The engine only accepts `PublicPost`, so hidden
 * verification data cannot influence a score or appear in a reason.
 */

import { haversineMeters } from './geo';
import { indexTerms, jaccard, stem, textTerms } from './similarity';
import type {
  ItemCategory,
  MatchCap,
  MatchContext,
  MatchLevel,
  MatchResult,
  PublicPost,
  ScoreFactor,
  ScoreFactorKey,
} from './types';

/** Maximum points per factor. Sums to 100. */
export const SCORE_WEIGHTS: Readonly<Record<ScoreFactorKey, number>> = {
  category: 30,
  location: 20,
  time: 20,
  attributes: 20,
  uniqueMark: 10,
};

export const LEVEL_THRESHOLDS = { high: 70, medium: 50 } as const;

/** Total score ceiling when the two items are in different categories. */
export const CATEGORY_MISMATCH_CAP = 49;
/** Total score ceiling when the found time precedes the lost time. */
export const TIME_CONTRADICTION_CAP = 39;

/** Category pairs close enough to be the same physical item (e.g. a wallet filed under bag). */
export const RELATED_CATEGORY_PAIRS: readonly (readonly [ItemCategory, ItemCategory])[] = [
  ['bag', 'clothing'],
  ['bag', 'documents'],
];
export const RELATED_CATEGORY_POINTS = 10;

export const SAME_BUILDING_POINTS = 14;
/** Cross-building score ceiling so another building never outscores the same building. */
export const DIFFERENT_BUILDING_MAX_POINTS = 13;
/** Distance (m) over which cross-building location points decay by a factor of e. */
export const LOCATION_DECAY_METERS = 800;

export const HOUR_MS = 3_600_000;
export const FULL_SCORE_WINDOW_HOURS = 48;
export const DECAY_WINDOW_HOURS = 7 * 24;
export const TIME_DECAY_FLOOR_POINTS = 8;
export const TIME_STALE_POINTS = 3;

export const TAG_JACCARD_WEIGHT = 10;
export const TEXT_SIMILARITY_WEIGHT = 6;
export const COLOR_MATCH_POINTS = 2;
export const BRAND_MATCH_POINTS = 2;

/** Rare, identifying marks. A shared one is strong evidence of the same item. */
export const RARE_MARK_WORDS: readonly string[] = [
  'sticker',
  'scratch',
  'engraving',
  'charm',
  'tape',
  'dent',
  'crack',
  'stain',
  'patch',
  'keychain',
  'ribbon',
  'initials',
];
export const NEUTRAL_MARK_POINTS = 4;

const RARE_MARK_STEMS: ReadonlySet<string> = new Set(RARE_MARK_WORDS.map(stem));

interface FactorOutcome {
  factor: ScoreFactor;
  cap?: MatchCap;
}

const round1 = (value: number): number => Math.round(value * 10) / 10;
const normalizeLabel = (value: string | undefined): string => (value ?? '').trim().toLowerCase();

export function classifyLevel(total: number): MatchLevel {
  if (total >= LEVEL_THRESHOLDS.high) return 'high';
  if (total >= LEVEL_THRESHOLDS.medium) return 'medium';
  return 'low';
}

function formatDuration(ms: number): string {
  const hours = ms / HOUR_MS;
  return hours < FULL_SCORE_WINDOW_HOURS ? `${round1(hours)} h` : `${round1(hours / 24)} days`;
}

function makeFactor(factor: ScoreFactorKey, points: number, reason: string): ScoreFactor {
  return { factor, points, maxPoints: SCORE_WEIGHTS[factor], reason };
}

function areRelatedCategories(a: ItemCategory, b: ItemCategory): boolean {
  return RELATED_CATEGORY_PAIRS.some(
    ([first, second]) => (first === a && second === b) || (first === b && second === a),
  );
}

function scoreCategory(lost: PublicPost, found: PublicPost): FactorOutcome {
  const a = lost.publicInfo.category;
  const b = found.publicInfo.category;
  const max = SCORE_WEIGHTS.category;

  if (a === b) {
    return { factor: makeFactor('category', max, `Same category: ${a} (+${max})`) };
  }
  if (areRelatedCategories(a, b)) {
    return {
      factor: makeFactor(
        'category',
        RELATED_CATEGORY_POINTS,
        `Related categories: ${a} and ${b} (+${RELATED_CATEGORY_POINTS})`,
      ),
    };
  }
  return {
    factor: makeFactor(
      'category',
      0,
      `Different categories: ${a} vs ${b} (+0). Total capped at ${CATEGORY_MISMATCH_CAP}`,
    ),
    cap: { limit: CATEGORY_MISMATCH_CAP, cause: 'category' },
  };
}

function scoreLocation(lost: PublicPost, found: PublicPost, context: MatchContext): FactorOutcome {
  const lostId = lost.publicInfo.locationId;
  const foundId = found.publicInfo.locationId;
  const lostLocation = context.locations[lostId];
  const foundLocation = context.locations[foundId];
  const max = SCORE_WEIGHTS.location;

  if (lostId === foundId) {
    const name = lostLocation?.name ?? lostId;
    return { factor: makeFactor('location', max, `Same location: ${name} (+${max})`) };
  }
  if (!lostLocation || !foundLocation) {
    return {
      factor: makeFactor('location', 0, 'Location data unavailable for at least one post (+0)'),
    };
  }
  if (normalizeLabel(lostLocation.building) === normalizeLabel(foundLocation.building)) {
    return {
      factor: makeFactor(
        'location',
        SAME_BUILDING_POINTS,
        `Same building (${lostLocation.building}), different area (+${SAME_BUILDING_POINTS})`,
      ),
    };
  }

  const meters = haversineMeters(lostLocation, foundLocation);
  const rawPoints = Math.round(max * Math.exp(-meters / LOCATION_DECAY_METERS));
  const points = Math.min(DIFFERENT_BUILDING_MAX_POINTS, Math.max(0, rawPoints));
  return {
    factor: makeFactor(
      'location',
      points,
      `Different buildings, about ${Math.round(meters)} m apart (+${points})`,
    ),
  };
}

function scoreTime(lost: PublicPost, found: PublicPost): FactorOutcome {
  const delta = found.publicInfo.eventTime - lost.publicInfo.eventTime;
  const max = SCORE_WEIGHTS.time;

  if (delta < 0) {
    return {
      factor: makeFactor(
        'time',
        0,
        `Found ${formatDuration(-delta)} before it was lost: time contradiction (+0). Total capped at ${TIME_CONTRADICTION_CAP}`,
      ),
      cap: { limit: TIME_CONTRADICTION_CAP, cause: 'time' },
    };
  }

  const hours = delta / HOUR_MS;
  if (hours <= FULL_SCORE_WINDOW_HOURS) {
    return {
      factor: makeFactor(
        'time',
        max,
        `Found ${formatDuration(delta)} after the loss, within the ${FULL_SCORE_WINDOW_HOURS} h window (+${max})`,
      ),
    };
  }
  if (hours <= DECAY_WINDOW_HOURS) {
    const progress =
      (hours - FULL_SCORE_WINDOW_HOURS) / (DECAY_WINDOW_HOURS - FULL_SCORE_WINDOW_HOURS);
    const points = Math.round(max - (max - TIME_DECAY_FLOOR_POINTS) * progress);
    return {
      factor: makeFactor(
        'time',
        points,
        `Found ${formatDuration(delta)} after the loss, inside the 2 to 7 day decay window (+${points})`,
      ),
    };
  }
  return {
    factor: makeFactor(
      'time',
      TIME_STALE_POINTS,
      `Found ${formatDuration(delta)} after the loss, more than 7 days later (+${TIME_STALE_POINTS})`,
    ),
  };
}

function sharedWords(a: Map<string, string>, b: Map<string, string>): string[] {
  const shared: string[] = [];
  for (const [key, word] of a) {
    if (b.has(key)) shared.push(word);
  }
  return shared;
}

function attributeTerms(attributes: readonly string[]): Map<string, string> {
  return indexTerms(attributes.map(normalizeLabel).filter((tag) => tag.length > 0));
}

function describeExactMatch(
  label: string,
  lostValue: string | undefined,
  foundValue: string | undefined,
): { matched: boolean; text: string } {
  const a = normalizeLabel(lostValue);
  const b = normalizeLabel(foundValue);
  if (a.length === 0 || b.length === 0) {
    return { matched: false, text: `${label}: not provided on one or both posts` };
  }
  if (a === b) {
    return { matched: true, text: `${label}: both ${lostValue?.trim()}` };
  }
  return { matched: false, text: `${label}: different` };
}

function scoreAttributes(lost: PublicPost, found: PublicPost): FactorOutcome {
  const lostInfo = lost.publicInfo;
  const foundInfo = found.publicInfo;

  const lostTags = attributeTerms(lostInfo.attributes);
  const foundTags = attributeTerms(foundInfo.attributes);
  const tagPoints = jaccard(lostTags.keys(), foundTags.keys()) * TAG_JACCARD_WEIGHT;
  const sharedTags = sharedWords(lostTags, foundTags);

  const lostText = textTerms(`${lostInfo.title} ${lostInfo.description}`);
  const foundText = textTerms(`${foundInfo.title} ${foundInfo.description}`);
  const textPoints = jaccard(lostText.keys(), foundText.keys()) * TEXT_SIMILARITY_WEIGHT;
  const sharedText = sharedWords(lostText, foundText);

  const color = describeExactMatch('Color', lostInfo.color, foundInfo.color);
  const brand = describeExactMatch('Brand', lostInfo.brand, foundInfo.brand);
  const colorPoints = color.matched ? COLOR_MATCH_POINTS : 0;
  const brandPoints = brand.matched ? BRAND_MATCH_POINTS : 0;

  const points = round1(tagPoints + textPoints + colorPoints + brandPoints);
  const listOrNone = (words: string[]): string => (words.length > 0 ? words.join(', ') : 'none');
  const reason = [
    `Shared tags: ${listOrNone(sharedTags)} (+${round1(tagPoints)})`,
    `Shared wording: ${listOrNone(sharedText)} (+${round1(textPoints)})`,
    `${color.text} (+${colorPoints})`,
    `${brand.text} (+${brandPoints})`,
  ].join('; ');

  return { factor: makeFactor('attributes', points, reason) };
}

function markTerms(attributes: readonly string[]): Map<string, string> {
  const marks = new Map<string, string>();
  for (const [key, word] of attributeTerms(attributes)) {
    if (RARE_MARK_STEMS.has(key)) marks.set(key, word);
  }
  return marks;
}

function scoreUniqueMark(lost: PublicPost, found: PublicPost): FactorOutcome {
  const lostMarks = markTerms(lost.publicInfo.attributes);
  const foundMarks = markTerms(found.publicInfo.attributes);
  const max = SCORE_WEIGHTS.uniqueMark;

  if (lostMarks.size === 0 && foundMarks.size === 0) {
    return {
      factor: makeFactor(
        'uniqueMark',
        NEUTRAL_MARK_POINTS,
        `Neither item lists a distinguishing mark: neutral (+${NEUTRAL_MARK_POINTS})`,
      ),
    };
  }

  const shared = sharedWords(lostMarks, foundMarks);
  if (shared.length > 0) {
    return {
      factor: makeFactor(
        'uniqueMark',
        max,
        `Both items list the same distinguishing mark: ${shared.join(', ')} (+${max})`,
      ),
    };
  }

  const list = (marks: Map<string, string>): string => [...marks.values()].join(', ');
  if (lostMarks.size === 0) {
    return {
      factor: makeFactor(
        'uniqueMark',
        NEUTRAL_MARK_POINTS,
        `Only the found item lists a distinguishing mark (${list(foundMarks)}): neutral (+${NEUTRAL_MARK_POINTS})`,
      ),
    };
  }
  if (foundMarks.size === 0) {
    return {
      factor: makeFactor(
        'uniqueMark',
        NEUTRAL_MARK_POINTS,
        `Only the lost item lists a distinguishing mark (${list(lostMarks)}): neutral (+${NEUTRAL_MARK_POINTS})`,
      ),
    };
  }
  return {
    factor: makeFactor(
      'uniqueMark',
      0,
      `Distinguishing marks differ: lost ${list(lostMarks)} vs found ${list(foundMarks)} (+0)`,
    ),
  };
}

/**
 * Score how likely a found post is the item described by a lost post.
 * Throws if the arguments are not a lost post followed by a found post.
 */
export function scoreMatch(
  lost: PublicPost,
  found: PublicPost,
  context: MatchContext,
): MatchResult {
  if (lost.kind !== 'lost') {
    throw new Error(`scoreMatch expects a lost post as first argument, received "${lost.kind}".`);
  }
  if (found.kind !== 'found') {
    throw new Error(
      `scoreMatch expects a found post as second argument, received "${found.kind}".`,
    );
  }

  const outcomes = [
    scoreCategory(lost, found),
    scoreLocation(lost, found, context),
    scoreTime(lost, found),
    scoreAttributes(lost, found),
    scoreUniqueMark(lost, found),
  ];

  const breakdown = outcomes.map((outcome) => outcome.factor);
  const caps = outcomes.flatMap((outcome) => (outcome.cap ? [outcome.cap] : []));
  const rawTotal = Math.round(round1(breakdown.reduce((sum, factor) => sum + factor.points, 0)));
  const total = Math.min(rawTotal, ...caps.map((cap) => cap.limit));

  return { total, level: classifyLevel(total), breakdown, caps };
}

export interface RankedMatch<T extends PublicPost> {
  post: T;
  result: MatchResult;
}

export interface RankOptions {
  /** Drop candidates scoring below this total. Defaults to 0 (keep all). */
  minScore?: number;
  /** Include closed/claimed/returned candidates. Defaults to false (open/matched only). */
  includeInactive?: boolean;
}

/**
 * Score every found post against a lost post and sort by total, descending.
 * Non-found candidates are ignored. Ties break by newer post first, then by id, so the
 * order is fully deterministic.
 */
export function rankMatches<T extends PublicPost>(
  lost: PublicPost,
  candidates: readonly T[],
  context: MatchContext,
  options: RankOptions = {},
): RankedMatch<T>[] {
  const minScore = options.minScore ?? 0;
  return candidates
    .filter((candidate) => candidate.kind === 'found')
    .map((post) => ({ post, result: scoreMatch(lost, post, context) }))
    .filter((entry) => entry.result.total >= minScore)
    .sort(
      (x, y) =>
        y.result.total - x.result.total ||
        y.post.createdAt - x.post.createdAt ||
        x.post.id.localeCompare(y.post.id),
    );
}

/**
 * Bidirectional ranking for a detail page: scores opposite-kind candidates for either a lost
 * or a found post, keeping open/matched items by default, sorted descending by total score.
 */
export function rankMatchesForPost<T extends PublicPost>(
  subject: PublicPost,
  allPosts: readonly T[],
  context: MatchContext,
  options: RankOptions = {},
): RankedMatch<T>[] {
  const minScore = options.minScore ?? 0;
  const includeInactive = options.includeInactive ?? false;

  return allPosts
    .filter((candidate) => {
      if (candidate.id === subject.id || candidate.kind === subject.kind) return false;
      if (!includeInactive && candidate.status !== 'open' && candidate.status !== 'matched') {
        return false;
      }
      return true;
    })
    .map((post) => ({
      post,
      result:
        subject.kind === 'lost'
          ? scoreMatch(subject, post, context)
          : scoreMatch(post, subject, context),
    }))
    .filter((entry) => entry.result.total >= minScore)
    .sort(
      (x, y) =>
        y.result.total - x.result.total ||
        y.post.createdAt - x.post.createdAt ||
        x.post.id.localeCompare(y.post.id),
    );
}
