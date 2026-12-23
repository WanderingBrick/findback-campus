import { describe, expect, it } from 'vitest';
import { HOUR_MS } from '../domain/matching';
import {
  formatCountdown,
  formatDateTime,
  formatRelativeTime,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from './formatTime';

const NOW = Date.UTC(2026, 11, 23, 12, 0, 0);

describe('formatRelativeTime', () => {
  it('formats recent, hourly, and daily intervals accurately', () => {
    expect(formatRelativeTime(NOW - 10_000, NOW)).toBe('Just now');
    expect(formatRelativeTime(NOW + 5_000, NOW)).toBe('Just now');
    expect(formatRelativeTime(NOW - 15 * 60_000, NOW)).toBe('15m ago');
    expect(formatRelativeTime(NOW - 14 * HOUR_MS, NOW)).toBe('14h ago');
    expect(formatRelativeTime(NOW - 36 * HOUR_MS, NOW)).toBe('36h ago');
    expect(formatRelativeTime(NOW - 50 * HOUR_MS, NOW)).toBe('2d ago');
  });
});

describe('datetime-local helpers', () => {
  it('round-trips timestamps to minute precision and rejects empty/invalid strings', () => {
    const formatted = toDateTimeLocalValue(NOW);
    expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(fromDateTimeLocalValue(formatted)).toBe(NOW);
    expect(fromDateTimeLocalValue('')).toBeNull();
    expect(fromDateTimeLocalValue('not-a-date')).toBeNull();
    expect(formatDateTime(NOW)).toContain('2026');
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(599_100)).toBe('10:00');
    expect(formatCountdown(65_000)).toBe('01:05');
  });
});
