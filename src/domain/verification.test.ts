import { describe, expect, it } from 'vitest';
import {
  ANSWER_SYNONYMS,
  INITIAL_ATTEMPT_STATE,
  LOCKOUT_DURATION_MS,
  MAX_FAILED_ATTEMPTS,
  answersMatch,
  checkAnswer,
  getAttemptsRemaining,
  getLockRemainingMs,
  isLocked,
  normalizeAnswer,
  recordFailedAttempt,
  refreshAttemptState,
  submitAnswer,
} from './verification';

const T0 = Date.UTC(2026, 11, 23, 12, 0, 0);

describe('normalizeAnswer', () => {
  it('lowercases, strips punctuation, collapses whitespace, and maps synonyms', () => {
    expect(normalizeAnswer('  White   KITTY!!  ')).toBe('white cat');
    expect(normalizeAnswer("Sam's   Grey-Colour")).toBe('sams gray color');
    expect(normalizeAnswer('J.L.')).toBe('j l');
    expect(normalizeAnswer('  Kitten,  puppy  ')).toBe('cat dog');
    expect(normalizeAnswer('   ---   ')).toBe('');
  });

  it('includes documented synonym mappings', () => {
    expect(ANSWER_SYNONYMS.get('kitty')).toBe('cat');
    expect(ANSWER_SYNONYMS.get('grey')).toBe('gray');
  });
});

describe('answersMatch & checkAnswer', () => {
  it('matches exact and synonym-equivalent answers', () => {
    expect(checkAnswer('cat', ['cat'])).toBe(true);
    expect(checkAnswer('Kitty!', ['cat'])).toBe(true);
    expect(checkAnswer('CAT', ['kitty'])).toBe(true);
    expect(checkAnswer('grey', ['gray'])).toBe(true);
    expect(checkAnswer('J.L.', ['jl', 'j l'])).toBe(true);
  });

  it('allows edit distance <= 1 for alphabetic answers of length >= 4', () => {
    expect(checkAnswer('carabinar', ['carabiner'])).toBe(true);
    expect(checkAnswer('stiker', ['sticker'])).toBe(true);
    expect(checkAnswer('carabxxer', ['carabiner'])).toBe(false);
  });

  it('requires exact match for short answers (length < 4) to prevent guessing', () => {
    expect(answersMatch('bat', 'cat')).toBe(false);
    expect(answersMatch('ca', 'cat')).toBe(false);
    expect(answersMatch('cats', 'cat')).toBe(false);
    expect(checkAnswer('hat', ['cat'])).toBe(false);
    expect(checkAnswer('dog', ['cat', 'kitty'])).toBe(false);
  });

  it('requires exact match when digits are present (e.g. ID numbers)', () => {
    expect(checkAnswer('4829', ['4829'])).toBe(true);
    expect(checkAnswer('4828', ['4829'])).toBe(false);
    expect(checkAnswer('room 102', ['room 101'])).toBe(false);
  });

  it('rejects empty or punctuation-only inputs and empty accepted entries', () => {
    expect(answersMatch('', 'cat')).toBe(false);
    expect(answersMatch('cat', '')).toBe(false);
    expect(checkAnswer('   !!!  ', ['cat'])).toBe(false);
    expect(checkAnswer('cat', [])).toBe(false);
  });
});

describe('attempt tracking & 10-minute lockout', () => {
  const prompt = { acceptedAnswers: ['cat', 'kitty'] };

  it('locks for 10 minutes on the 3rd consecutive wrong attempt', () => {
    const first = submitAnswer('dog', prompt, INITIAL_ATTEMPT_STATE, T0);
    expect(first.outcome).toBe('incorrect');
    expect(first.attemptsRemaining).toBe(2);
    expect(first.lockRemainingMs).toBe(0);
    expect(isLocked(first.state, T0)).toBe(false);

    const second = submitAnswer('bird', prompt, first.state, T0 + 10_000);
    expect(second.outcome).toBe('incorrect');
    expect(second.attemptsRemaining).toBe(1);
    expect(second.lockRemainingMs).toBe(0);

    const third = submitAnswer('fish', prompt, second.state, T0 + 20_000);
    expect(third.outcome).toBe('incorrect');
    expect(third.attemptsRemaining).toBe(0);
    expect(third.lockRemainingMs).toBe(LOCKOUT_DURATION_MS);
    expect(third.state.lockedUntil).toBe(T0 + 20_000 + LOCKOUT_DURATION_MS);
    expect(isLocked(third.state, T0 + 20_000)).toBe(true);
    expect(getAttemptsRemaining(third.state)).toBe(0);
  });

  it('refuses even the correct answer while locked (prevents lockout oracle)', () => {
    const lockedState = {
      failedAttempts: MAX_FAILED_ATTEMPTS,
      lockedUntil: T0 + LOCKOUT_DURATION_MS,
    };

    const duringLock = submitAnswer('cat', prompt, lockedState, T0 + 60_000);
    expect(duringLock.outcome).toBe('locked');
    expect(duringLock.attemptsRemaining).toBe(0);
    expect(duringLock.lockRemainingMs).toBe(LOCKOUT_DURATION_MS - 60_000);
    expect(duringLock.state).toEqual(lockedState);

    // Recording another failure while locked preserves the existing lockout window
    expect(recordFailedAttempt(lockedState, T0 + 60_000)).toEqual(lockedState);
  });

  it('automatically clears lockout and resets attempts once lockedUntil has elapsed', () => {
    const lockedState = {
      failedAttempts: MAX_FAILED_ATTEMPTS,
      lockedUntil: T0 + LOCKOUT_DURATION_MS,
    };
    const afterExpiry = T0 + LOCKOUT_DURATION_MS;

    expect(getLockRemainingMs(lockedState, afterExpiry)).toBe(0);
    expect(isLocked(lockedState, afterExpiry)).toBe(false);
    expect(refreshAttemptState(lockedState, afterExpiry)).toEqual(INITIAL_ATTEMPT_STATE);

    const verified = submitAnswer('kitty', prompt, lockedState, afterExpiry);
    expect(verified.outcome).toBe('correct');
    expect(verified.state).toEqual(INITIAL_ATTEMPT_STATE);
    expect(verified.attemptsRemaining).toBe(MAX_FAILED_ATTEMPTS);
    expect(verified.lockRemainingMs).toBe(0);
  });

  it('resets prior failed attempts when a subsequent attempt succeeds before lockout', () => {
    const miss1 = submitAnswer('wrong', prompt, INITIAL_ATTEMPT_STATE, T0);
    const miss2 = submitAnswer('wrong again', prompt, miss1.state, T0 + 5_000);
    const pass = submitAnswer('Cat', prompt, miss2.state, T0 + 10_000);

    expect(pass.outcome).toBe('correct');
    expect(pass.state).toEqual(INITIAL_ATTEMPT_STATE);
    expect(pass.attemptsRemaining).toBe(MAX_FAILED_ATTEMPTS);
  });
});
