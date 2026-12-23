/**
 * Hidden-feature claim verification. Pure functions only: no clock access, no I/O.
 * Callers inject `now` and persist the returned attempt state themselves.
 *
 * Answer matching:
 * 1. Normalize both sides (lowercase, drop apostrophes, punctuation to spaces, collapse
 *    whitespace, map synonyms such as kitty -> cat and grey -> gray).
 * 2. Exact match on the normalized strings always wins.
 * 3. Otherwise allow an edit distance of 1 (typo tolerance) only when BOTH strings are at
 *    least 4 characters long and contain no digits. Short answers and numeric answers
 *    (for example the last four digits of an ID) must match exactly.
 *
 * Brute-force protection: 3 consecutive wrong answers lock the item for 10 minutes.
 */

import { levenshtein } from './similarity';
import type { HiddenVerification } from './types';

export const MAX_FAILED_ATTEMPTS = 3;
export const LOCKOUT_DURATION_MS = 10 * 60_000;
/** Answers shorter than this must match exactly. */
export const MIN_FUZZY_LENGTH = 4;
export const MAX_FUZZY_DISTANCE = 1;

/** Plain-language synonym groups, keyed by the variant that gets rewritten. */
export const ANSWER_SYNONYMS: ReadonlyMap<string, string> = new Map([
  ['kitty', 'cat'],
  ['kitten', 'cat'],
  ['puppy', 'dog'],
  ['grey', 'gray'],
  ['colour', 'color'],
]);

/** Lowercase, strip punctuation, collapse whitespace and map synonyms. */
export function normalizeAnswer(raw: string): string {
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['\u2019`]/g, '')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .map((token) => ANSWER_SYNONYMS.get(token) ?? token)
    .join(' ');
}

/** Compare two already-normalized answers. */
export function answersMatch(input: string, accepted: string): boolean {
  if (input.length === 0 || accepted.length === 0) return false;
  if (input === accepted) return true;
  if (input.length < MIN_FUZZY_LENGTH || accepted.length < MIN_FUZZY_LENGTH) return false;
  if (/\d/.test(input) || /\d/.test(accepted)) return false;
  return levenshtein(input, accepted) <= MAX_FUZZY_DISTANCE;
}

/** True when the raw input matches any accepted answer after normalization. */
export function checkAnswer(rawInput: string, acceptedAnswers: readonly string[]): boolean {
  const input = normalizeAnswer(rawInput);
  if (input.length === 0) return false;
  return acceptedAnswers.some((accepted) => answersMatch(input, normalizeAnswer(accepted)));
}

export interface AttemptState {
  failedAttempts: number;
  /** Unix timestamp (ms) when the lock ends, or null when not locked. */
  lockedUntil: number | null;
}

export const INITIAL_ATTEMPT_STATE: AttemptState = { failedAttempts: 0, lockedUntil: null };

/** Milliseconds of lockout left at `now` (0 when unlocked or expired). */
export function getLockRemainingMs(state: AttemptState, now: number): number {
  return state.lockedUntil === null ? 0 : Math.max(0, state.lockedUntil - now);
}

export function isLocked(state: AttemptState, now: number): boolean {
  return getLockRemainingMs(state, now) > 0;
}

/** Drop an expired lock and its failure counter. */
export function refreshAttemptState(state: AttemptState, now: number): AttemptState {
  if (state.lockedUntil !== null && now >= state.lockedUntil) return INITIAL_ATTEMPT_STATE;
  return state;
}

export function getAttemptsRemaining(state: AttemptState): number {
  return Math.max(0, MAX_FAILED_ATTEMPTS - state.failedAttempts);
}

/** Register one wrong answer; the third consecutive one starts the lockout. */
export function recordFailedAttempt(state: AttemptState, now: number): AttemptState {
  const current = refreshAttemptState(state, now);
  if (isLocked(current, now)) return current;
  const failedAttempts = current.failedAttempts + 1;
  return {
    failedAttempts,
    lockedUntil: failedAttempts >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_DURATION_MS : null,
  };
}

export type SubmissionOutcome = 'correct' | 'incorrect' | 'locked';

export interface SubmissionResult {
  outcome: SubmissionOutcome;
  /** Attempt state to persist. Reset to initial after a correct answer. */
  state: AttemptState;
  attemptsRemaining: number;
  /** Lockout time left. Greater than 0 after a locking third miss or while locked. */
  lockRemainingMs: number;
}

/**
 * Evaluate one answer submission. While locked, nothing is evaluated (even a correct answer
 * is refused), so the lock cannot be used as an oracle.
 */
export function submitAnswer(
  rawInput: string,
  verification: Pick<HiddenVerification, 'acceptedAnswers'>,
  state: AttemptState,
  now: number,
): SubmissionResult {
  const current = refreshAttemptState(state, now);

  if (isLocked(current, now)) {
    return {
      outcome: 'locked',
      state: current,
      attemptsRemaining: 0,
      lockRemainingMs: getLockRemainingMs(current, now),
    };
  }

  if (checkAnswer(rawInput, verification.acceptedAnswers)) {
    return {
      outcome: 'correct',
      state: INITIAL_ATTEMPT_STATE,
      attemptsRemaining: MAX_FAILED_ATTEMPTS,
      lockRemainingMs: 0,
    };
  }

  const next = recordFailedAttempt(current, now);
  return {
    outcome: 'incorrect',
    state: next,
    attemptsRemaining: getAttemptsRemaining(next),
    lockRemainingMs: getLockRemainingMs(next, now),
  };
}
