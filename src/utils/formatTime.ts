import { HOUR_MS } from '../domain/matching';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Formats an event timestamp as a concise English relative duration (e.g. "14h ago", "2d ago").
 * All time comparisons operate on numeric timestamps; formatting happens solely at display time.
 */
export function formatRelativeTime(timestamp: number, now: number): string {
  const diffMs = Math.max(0, now - timestamp);
  if (diffMs < MINUTE_MS) return 'Just now';
  if (diffMs < HOUR_MS) {
    return `${Math.floor(diffMs / MINUTE_MS)}m ago`;
  }
  if (diffMs < 48 * HOUR_MS) {
    return `${Math.floor(diffMs / HOUR_MS)}h ago`;
  }
  return `${Math.floor(diffMs / DAY_MS)}d ago`;
}
