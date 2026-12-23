/**
 * Explicit item status state machine. Components never assign `status` strings directly;
 * every change goes through `transition` / `claimVerifiedPost` and invalid moves are
 * rejected with an error value (never thrown, never silently applied).
 *
 *   open --confirmMatch--> matched --verifyClaim--> claimed --completeHandover--> returned
 *   open | matched --close--> closed
 */

import type { Post, PostStatus } from './types';

export type PostEvent = 'confirmMatch' | 'verifyClaim' | 'completeHandover' | 'close';

export const POST_EVENTS: readonly PostEvent[] = [
  'confirmMatch',
  'verifyClaim',
  'completeHandover',
  'close',
];

/** Legal transitions. Any (status, event) pair not listed here is rejected. */
const TRANSITIONS: Readonly<Record<PostStatus, Partial<Record<PostEvent, PostStatus>>>> = {
  open: { confirmMatch: 'matched', close: 'closed' },
  matched: { verifyClaim: 'claimed', close: 'closed' },
  claimed: { completeHandover: 'returned' },
  returned: {},
  closed: {},
};

export type TransitionErrorCode = 'invalid_transition' | 'not_claimable';

export interface TransitionError {
  code: TransitionErrorCode;
  message: string;
}

export type TransitionResult =
  { ok: true; status: PostStatus } | { ok: false; error: TransitionError };

export function canTransition(status: PostStatus, event: PostEvent): boolean {
  return TRANSITIONS[status][event] !== undefined;
}

/** Events that are legal from `status`. */
export function availableEvents(status: PostStatus): PostEvent[] {
  return POST_EVENTS.filter((event) => canTransition(status, event));
}

export function transition(status: PostStatus, event: PostEvent): TransitionResult {
  const next = TRANSITIONS[status][event];
  if (next === undefined) {
    return {
      ok: false,
      error: {
        code: 'invalid_transition',
        message: `Cannot apply "${event}" to a post with status "${status}".`,
      },
    };
  }
  return { ok: true, status: next };
}

/** Apply events in order, stopping at the first illegal one. */
export function applyEvents(status: PostStatus, events: readonly PostEvent[]): TransitionResult {
  let current = status;
  for (const event of events) {
    const result = transition(current, event);
    if (!result.ok) return result;
    current = result.status;
  }
  return { ok: true, status: current };
}

export type ClaimResult =
  { ok: true; post: Post; steps: PostStatus[] } | { ok: false; error: TransitionError };

/**
 * Finalize a successful claim verification. The application layer runs
 * open -> matched -> claimed in sequence (the state machine never jumps open -> claimed).
 * A post that is already matched only needs the last step. The input post is not mutated.
 */
export function claimVerifiedPost(post: Post, now: number): ClaimResult {
  if (post.kind !== 'found') {
    return {
      ok: false,
      error: { code: 'not_claimable', message: 'Only found posts can be claimed.' },
    };
  }

  const events: PostEvent[] =
    post.status === 'open' ? ['confirmMatch', 'verifyClaim'] : ['verifyClaim'];

  const steps: PostStatus[] = [];
  let current = post.status;
  for (const event of events) {
    const result = transition(current, event);
    if (!result.ok) return result;
    current = result.status;
    steps.push(current);
  }

  return { ok: true, post: { ...post, status: current, verifiedAt: now }, steps };
}
