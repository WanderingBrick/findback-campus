import { describe, expect, it } from 'vitest';
import { scoreMatch } from '../domain/matching';
import { toPublicPost } from '../domain/privacy';
import { computeFeedMetrics } from '../domain/search';
import { createDemoPosts } from './demoPosts';
import { CAMPUS_LOCATION_MAP } from './locations';

const FIXED_NOW = Date.UTC(2026, 11, 23, 12, 0, 0);
const context = { locations: CAMPUS_LOCATION_MAP };

describe('demoPosts dataset', () => {
  const posts = createDemoPosts(FIXED_NOW);
  const lostPosts = posts.filter((p) => p.kind === 'lost');
  const foundPosts = posts.filter((p) => p.kind === 'found');

  it('contains 8 demo posts (4 lost and 4 found), all explicitly marked isDemo', () => {
    expect(posts).toHaveLength(8);
    expect(lostPosts).toHaveLength(4);
    expect(foundPosts).toHaveLength(4);
    expect(posts.every((p) => p.isDemo)).toBe(true);
    expect(posts.every((p) => Boolean(CAMPUS_LOCATION_MAP[p.publicInfo.locationId]))).toBe(true);
  });

  it('scores the flagship black folding umbrella storyline at >= 85 (high)', () => {
    const lost = posts.find((p) => p.id === 'demo-lost-umbrella');
    const found = posts.find((p) => p.id === 'demo-found-umbrella');
    if (!lost || !found) throw new Error('Flagship demo posts missing');

    const result = scoreMatch(toPublicPost(lost), toPublicPost(found), context);
    expect(result.level).toBe('high');
    expect(result.total).toBeGreaterThanOrEqual(85);
    expect(found.verification?.question).toBe('What animal is on the sticker on the handle?');
    expect(found.verification?.acceptedAnswers).toEqual(['cat', 'kitty']);
  });

  it('forms at least 2 high pairs, 1 medium pair, and multiple low pairs across all pairs', () => {
    let high = 0;
    let medium = 0;
    let low = 0;

    for (const lost of lostPosts) {
      for (const found of foundPosts) {
        const result = scoreMatch(toPublicPost(lost), toPublicPost(found), context);
        if (result.level === 'high') high += 1;
        else if (result.level === 'medium') medium += 1;
        else low += 1;
      }
    }

    expect(high).toBeGreaterThanOrEqual(2);
    expect(medium).toBeGreaterThanOrEqual(1);
    expect(low).toBeGreaterThanOrEqual(6);

    const metrics = computeFeedMetrics(posts.map(toPublicPost), context);
    expect(metrics.openPosts).toBe(8);
    expect(metrics.highMatchPairs).toBe(high);
    expect(metrics.returnedPosts).toBe(0);
  });

  it('keeps hidden verification and handover info exclusively on found posts and out of public views', () => {
    for (const post of lostPosts) {
      expect(post.verification).toBeUndefined();
      expect(post.handoverInfo).toBeUndefined();
    }
    for (const post of foundPosts) {
      expect(post.verification?.hiddenDetail.length).toBeGreaterThan(0);
      expect(post.verification?.question.length).toBeGreaterThan(0);
      expect(post.verification?.acceptedAnswers.length).toBeGreaterThan(0);
      expect(post.handoverInfo?.length).toBeGreaterThan(0);

      const serializedPublic = JSON.stringify(toPublicPost(post));
      expect(serializedPublic).not.toContain(post.verification?.hiddenDetail ?? '');
      expect(serializedPublic).not.toContain(post.handoverInfo ?? '');
    }
  });
});
