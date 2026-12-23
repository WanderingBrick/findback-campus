import { ArrowUpRight, Clock, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { MatchResult, PublicPost } from '../domain/types';
import { EN } from '../i18n/en';
import { formatRelativeTime } from '../utils/formatTime';
import { CategoryBadge, DemoBadge, StatusBadge } from './Badges';
import { CategoryIcon } from './CategoryIcon';
import { ScoreBreakdown } from './ScoreBreakdown';

interface MatchCandidateCardProps {
  subjectId: string;
  /** PublicPost guarantees hidden verification & handover fields cannot enter the DOM. */
  candidate: PublicPost;
  locationName: string;
  result: MatchResult;
  now: number;
  index: number;
  isVerifiedByUser?: boolean;
  onClaim?: (foundPostId: string) => void;
}

export function MatchCandidateCard({
  subjectId,
  candidate,
  locationName,
  result,
  now,
  index,
  isVerifiedByUser = false,
  onClaim,
}: MatchCandidateCardProps) {
  const { publicInfo } = candidate;
  const isHigh = result.level === 'high';
  const staggerDelayMs = Math.min(index, 7) * 30;
  const relativeTime = formatRelativeTime(publicInfo.eventTime, now);

  return (
    <article
      style={{ animationDelay: `${staggerDelayMs}ms` }}
      className={`animate-card-enter rounded-card border bg-surface-card p-5 shadow-card transition-[border-color,transform] duration-fast ease-standard hover:-translate-y-px hover:border-line-strong ${
        isHigh ? 'border-line border-l-[3px] border-l-accent' : 'border-line'
      }`}
    >
      {/* Candidate public header */}
      <div className="flex items-start gap-4">
        <CategoryIcon category={publicInfo.category} />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <CategoryBadge category={publicInfo.category} />
              <StatusBadge status={candidate.status} />
            </div>
            {candidate.isDemo && <DemoBadge />}
          </div>

          <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-[1.45] tracking-[-0.015em] text-ink-primary">
            <Link
              to={`/post/${candidate.id}`}
              className="rounded-sm transition-colors duration-fast hover:text-primary-text"
            >
              {publicInfo.title}
            </Link>
          </h3>

          <p className="mt-2 line-clamp-2 text-body text-ink-secondary">{publicInfo.description}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-caption leading-none text-ink-secondary">
            <span className="inline-flex items-center gap-1">
              <MapPin size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
              <span className="leading-snug">{locationName}</span>
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
              <span>{relativeTime}</span>
            </span>
          </div>

          {publicInfo.attributes.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {publicInfo.attributes.map((attr) => (
                <span
                  key={attr}
                  className="inline-flex h-6 items-center rounded-[6px] border border-line bg-surface-subtle px-2 text-caption leading-none text-ink-secondary"
                >
                  {attr}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Explainable five-factor score breakdown */}
      <div className="mt-4 border-t border-line pt-4">
        <ScoreBreakdown result={result} defaultExpanded={isHigh} />
      </div>

      {/* Footer actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        {candidate.kind === 'found' ? (
          <span className="inline-flex items-center gap-2 text-caption text-ink-secondary">
            <Lock
              size={16}
              strokeWidth={1.5}
              className="shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <span>{EN.detail.claimPrivacyHint}</span>
          </span>
        ) : (
          <span />
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/post/${candidate.id}`}
            className="inline-flex h-9 items-center gap-1 rounded-control border border-line bg-surface-card px-3 text-body font-medium text-ink-secondary transition-colors duration-fast hover:border-line-strong hover:text-ink-primary"
          >
            <span>{EN.detail.viewCandidate}</span>
            <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </Link>

          {candidate.kind === 'found' &&
            (candidate.status === 'open' || candidate.status === 'matched') &&
            (onClaim ? (
              <button
                type="button"
                onClick={() => onClaim(candidate.id)}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
              >
                <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{EN.detail.claimAction}</span>
              </button>
            ) : (
              <Link
                to={`/claim/${candidate.id}?lostId=${encodeURIComponent(subjectId)}`}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
              >
                <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{EN.detail.claimAction}</span>
              </Link>
            ))}

          {candidate.kind === 'found' &&
            isVerifiedByUser &&
            (candidate.status === 'claimed' || candidate.status === 'returned') &&
            onClaim && (
              <button
                type="button"
                onClick={() => onClaim(candidate.id)}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
              >
                <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{EN.claim.viewHandoverCta}</span>
              </button>
            )}
        </div>
      </div>
    </article>
  );
}
