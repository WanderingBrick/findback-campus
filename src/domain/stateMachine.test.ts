import { describe, expect, it } from 'vitest';
import { T0, makeFound, makeLost } from './__fixtures__/posts';
import {
  POST_EVENTS,
  applyEvents,
  availableEvents,
  canTransition,
  claimVerifiedPost,
  transition,
  type PostEvent,
} from './stateMachine';
import type { PostStatus } from './types';

const ALL_STATUSES: readonly PostStatus[] = ['open', 'matched', 'claimed', 'returned', 'closed'];

const LEGAL_MATRIX: ReadonlyArray<readonly [PostStatus, PostEvent, PostStatus]> = [
  ['open', 'confirmMatch', 'matched'],
  ['open', 'close', 'closed'],
  ['matched', 'verifyClaim', 'claimed'],
  ['matched', 'close', 'closed'],
  ['claimed', 'completeHandover', 'returned'],
];

const LEGAL_KEY_SET = new Set(LEGAL_MATRIX.map(([s, e]) => `${s}:${e}`));

describe('stateMachine: exhaustive transition matrix', () => {
  it.each(LEGAL_MATRIX)('allows legal transition %s --(%s)--> %s', (from, event, expected) => {
    expect(canTransition(from, event)).toBe(true);
    expect(transition(from, event)).toEqual({ ok: true, status: expected });
  });

  const illegalCases: Array<readonly [PostStatus, PostEvent]> = [];
  for (const status of ALL_STATUSES) {
    for (const event of POST_EVENTS) {
      if (!LEGAL_KEY_SET.has(`${status}:${event}`)) {
        illegalCases.push([status, event]);
      }
    }
  }

  it.each(illegalCases)('rejects illegal transition %s --(%s)--> error', (from, event) => {
    expect(canTransition(from, event)).toBe(false);
    const result = transition(from, event);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('invalid_transition');
      expect(result.error.message).toContain(event);
      expect(result.error.message).toContain(from);
    }
  });

  it('lists exact available events for every status', () => {
    expect(availableEvents('open')).toEqual(['confirmMatch', 'close']);
    expect(availableEvents('matched')).toEqual(['verifyClaim', 'close']);
    expect(availableEvents('claimed')).toEqual(['completeHandover']);
    expect(availableEvents('returned')).toEqual([]);
    expect(availableEvents('closed')).toEqual([]);
  });
});

describe('applyEvents', () => {
  it('executes full valid lifecycle open -> matched -> claimed -> returned', () => {
    const result = applyEvents('open', ['confirmMatch', 'verifyClaim', 'completeHandover']);
    expect(result).toEqual({ ok: true, status: 'returned' });
  });

  it('returns the current status for an empty event list', () => {
    expect(applyEvents('open', [])).toEqual({ ok: true, status: 'open' });
  });

  it('stops and returns an error at the first illegal transition in a sequence', () => {
    const skipMatch = applyEvents('open', ['verifyClaim']);
    expect(skipMatch.ok).toBe(false);

    const reopenReturned = applyEvents('open', [
      'confirmMatch',
      'verifyClaim',
      'completeHandover',
      'close',
    ]);
    expect(reopenReturned.ok).toBe(false);
    if (!reopenReturned.ok) {
      expect(reopenReturned.error.message).toContain('returned');
    }
  });
});

describe('claimVerifiedPost', () => {
  it('steps an open found post explicitly through open -> matched -> claimed and records verifiedAt', () => {
    const found = makeFound({}, { status: 'open' });
    const result = claimVerifiedPost(found, T0 + 5_000);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.steps).toEqual(['matched', 'claimed']);
      expect(result.post.status).toBe('claimed');
      expect(result.post.verifiedAt).toBe(T0 + 5_000);
      expect(found.status).toBe('open'); // original not mutated
    }
  });

  it('steps an already-matched found post directly to claimed', () => {
    const found = makeFound({}, { status: 'matched' });
    const result = claimVerifiedPost(found, T0 + 8_000);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.steps).toEqual(['claimed']);
      expect(result.post.status).toBe('claimed');
      expect(result.post.verifiedAt).toBe(T0 + 8_000);
    }
  });

  it('rejects lost posts and non-claimable statuses (claimed, returned, closed)', () => {
    const lostResult = claimVerifiedPost(makeLost(), T0);
    expect(lostResult.ok).toBe(false);
    if (!lostResult.ok) {
      expect(lostResult.error.code).toBe('not_claimable');
    }

    for (const status of ['claimed', 'returned', 'closed'] as const) {
      const res = claimVerifiedPost(makeFound({}, { status }), T0);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error.code).toBe('invalid_transition');
      }
    }
  });
});
