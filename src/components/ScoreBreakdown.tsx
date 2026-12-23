import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import type { MatchResult } from '../domain/types';
import { EN } from '../i18n/en';
import { MatchLevelBadge } from './Badges';

interface ScoreBreakdownProps {
  result: MatchResult;
  defaultExpanded?: boolean;
}

const SCORE_COLOR_MAP = {
  high: 'text-accent-text',
  medium: 'text-primary-text',
  low: 'text-ink-secondary',
} as const;

export function ScoreBreakdown({ result, defaultExpanded = false }: ScoreBreakdownProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [barsReady, setBarsReady] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const panelId = useId();

  useEffect(() => {
    if (barsReady) return;
    const frameId = requestAnimationFrame(() => setBarsReady(true));
    return () => cancelAnimationFrame(frameId);
  }, [barsReady]);

  const lowestCap =
    result.caps.length > 0
      ? result.caps.reduce((min, cap) => (cap.limit < min.limit ? cap : min))
      : null;

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
      {/* Left: 32px/700 tabular total score + level badge + optional cap explanation */}
      <div className="flex items-center justify-between gap-4 sm:w-32 sm:shrink-0 sm:flex-col sm:items-start sm:justify-start sm:gap-2">
        <div className="flex items-baseline gap-1 tabular-nums">
          <span className={`text-score ${SCORE_COLOR_MAP[result.level]}`}>{result.total}</span>
          <span className="text-caption text-ink-secondary">{EN.detail.scoreOutOf}</span>
        </div>

        <div className="flex flex-col items-end gap-1 sm:items-start">
          <MatchLevelBadge level={result.level} />
          {lowestCap && (
            <p className="text-caption text-ink-secondary">
              {EN.detail.capPrefix} {lowestCap.limit} (
              {lowestCap.cause === 'category' ? EN.detail.capCategoryCause : EN.detail.capTimeCause}
              )
            </p>
          )}
        </div>
      </div>

      {/* Right: five thin 6px horizontal score bars with 600ms ease-out width fill + expandable reasons */}
      <div className="min-w-0 flex-1">
        <div id={panelId} className="space-y-3">
          {result.breakdown.map((factor) => {
            const pct =
              factor.maxPoints > 0
                ? Math.min(100, Math.max(0, (factor.points / factor.maxPoints) * 100))
                : 0;
            const formattedPoints = Number.isInteger(factor.points)
              ? String(factor.points)
              : factor.points.toFixed(1);

            return (
              <div key={factor.factor}>
                <div className="flex items-baseline justify-between gap-2 text-caption">
                  <span className="font-medium text-ink-primary">
                    {EN.detail.factors[factor.factor]}
                  </span>
                  <span className="text-ink-secondary tabular-nums">
                    {formattedPoints} / {factor.maxPoints}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label={EN.detail.factors[factor.factor]}
                  aria-valuenow={factor.points}
                  aria-valuemin={0}
                  aria-valuemax={factor.maxPoints}
                  className="mt-1 h-[6px] w-full overflow-hidden rounded-pill bg-[var(--color-score-track)]"
                >
                  <div
                    style={{ width: barsReady ? `${pct}%` : '0%' }}
                    className="h-full rounded-pill bg-primary transition-[width] duration-bar ease-standard"
                  />
                </div>

                {expanded && (
                  <p className="mt-1 text-caption text-ink-secondary">{factor.reason}</p>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="mt-3 inline-flex items-center gap-1 rounded-control py-1 text-caption font-medium text-primary-text transition-colors duration-fast hover:underline"
        >
          <span>{expanded ? EN.detail.hideReasons : EN.detail.showReasons}</span>
          <ChevronDown
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
            className={`transition-transform duration-fast ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      </div>
    </div>
  );
}
