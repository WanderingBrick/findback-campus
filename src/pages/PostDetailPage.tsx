import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Plus,
  SearchX,
  ShieldCheck,
  Tag,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CategoryBadge, DemoBadge, KindBadge, StatusBadge } from '../components/Badges';
import { ClaimDialog } from '../components/ClaimDialog';
import { ItemEmojiThumb } from '../components/ItemEmojiThumb';
import { MatchCandidateCard } from '../components/MatchCandidateCard';
import { StatusStepper } from '../components/StatusStepper';
import { CAMPUS_LOCATION_MAP } from '../data/locations';
import { LEVEL_THRESHOLDS, rankMatchesForPost } from '../domain/matching';
import { toPublicPost } from '../domain/privacy';
import { EN } from '../i18n/en';
import { usePostStore } from '../store/postStore';
import { useVerificationStore } from '../store/verificationStore';
import { formatDateTime, formatRelativeTime } from '../utils/formatTime';

const MATCH_CONTEXT = { locations: CAMPUS_LOCATION_MAP };

type ScoreThreshold = 'all' | 'medium' | 'high';

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const justPublished = Boolean(
    (location.state as { justPublished?: boolean } | null)?.justPublished,
  );
  const posts = usePostStore((state) => state.posts);
  const applyPostEvent = usePostStore((state) => state.applyPostEvent);
  const verifiedPostIds = useVerificationStore((state) => state.verifiedPostIds);

  const [threshold, setThreshold] = useState<ScoreThreshold>('all');
  const [claimTargetId, setClaimTargetId] = useState<string | null>(null);
  const [renderNow] = useState(() => Date.now());

  // Privacy isolation: strip verification & handoverInfo before rendering or matching.
  const publicPosts = useMemo(() => posts.map(toPublicPost), [posts]);
  const post = useMemo(() => publicPosts.find((p) => p.id === id) ?? null, [publicPosts, id]);

  // Gated handover access: only read handoverInfo when THIS browser already passed verification.
  const verifiedHandover = useMemo(() => {
    if (!post || post.kind !== 'found') return null;
    const verifiedAt = verifiedPostIds[post.id];
    if (!verifiedAt || (post.status !== 'claimed' && post.status !== 'returned')) return null;
    const full = posts.find((p) => p.id === post.id);
    if (!full?.handoverInfo) return null;
    return { handoverInfo: full.handoverInfo, verifiedAt: full.verifiedAt ?? verifiedAt };
  }, [post, posts, verifiedPostIds]);

  const allMatches = useMemo(() => {
    if (!post) return [];
    const includeInactive = post.status === 'claimed' || post.status === 'returned';
    return rankMatchesForPost(post, publicPosts, MATCH_CONTEXT, { includeInactive });
  }, [post, publicPosts]);

  const visibleMatches = useMemo(() => {
    if (threshold === 'high') {
      return allMatches.filter((m) => m.result.total >= LEVEL_THRESHOLDS.high);
    }
    if (threshold === 'medium') {
      return allMatches.filter((m) => m.result.total >= LEVEL_THRESHOLDS.medium);
    }
    return allMatches;
  }, [allMatches, threshold]);

  const highMatchCount = useMemo(
    () => allMatches.filter((m) => m.result.level === 'high').length,
    [allMatches],
  );

  if (!post) {
    return (
      <section className="py-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-control text-body font-medium text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
        >
          <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
          {EN.detail.backToFeed}
        </Link>

        <div className="mt-6 flex flex-col items-center rounded-card border border-line bg-surface-card px-6 py-12 text-center shadow-card">
          <div className="flex h-10 w-10 items-center justify-center rounded-control bg-surface-subtle text-ink-secondary">
            <SearchX size={20} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-section-title text-ink-primary">{EN.detail.notFoundTitle}</h1>
          <p className="mt-2 text-body text-ink-secondary">{EN.detail.notFoundDescription}</p>
          <Link
            to="/"
            className="mt-6 inline-flex h-9 items-center rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
          >
            {EN.detail.backToFeed}
          </Link>
        </div>
      </section>
    );
  }

  const { publicInfo } = post;
  const campusLocation = CAMPUS_LOCATION_MAP[publicInfo.locationId];
  const locationDisplay = campusLocation
    ? `${campusLocation.name} · ${campusLocation.building}`
    : EN.home.feed.unknownLocation;

  const candidateUnit =
    allMatches.length === 1 ? EN.detail.candidatesCountSingular : EN.detail.candidatesCountPlural;
  const highUnit =
    highMatchCount === 1 ? EN.detail.highMatchesCountSingular : EN.detail.highMatchesCountPlural;

  return (
    <div className="pt-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-control text-body font-medium text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
        {EN.detail.backToFeed}
      </Link>

      {justPublished && (
        <div
          role="status"
          className="mt-4 flex items-center gap-3 rounded-card border border-line bg-primary-tint px-4 py-3 text-body font-medium text-primary-text"
        >
          <CheckCircle2 size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <span>{EN.detail.savedNotice}</span>
        </div>
      )}

      {/* Full Public Item Card */}
      <section
        aria-labelledby="post-detail-title"
        className="mt-6 rounded-card border border-line bg-surface-card p-6 shadow-card"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <ItemEmojiThumb emoji={publicInfo.photoEmoji} category={publicInfo.category} />

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <KindBadge kind={post.kind} />
                <CategoryBadge category={publicInfo.category} />
                <StatusBadge status={post.status} />
                {post.isDemo && <DemoBadge />}
              </div>

              <h1 id="post-detail-title" className="mt-2 text-page-title text-ink-primary">
                {publicInfo.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {post.kind === 'found' && (post.status === 'open' || post.status === 'matched') && (
              <button
                type="button"
                onClick={() => setClaimTargetId(post.id)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
              >
                <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{EN.detail.claimThisItem}</span>
              </button>
            )}

            {post.status === 'claimed' && (
              <button
                type="button"
                onClick={() => applyPostEvent(post.id, 'completeHandover')}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-primary transition-colors duration-fast hover:border-line-strong"
              >
                <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{EN.detail.markReturnedAction}</span>
              </button>
            )}

            {(post.status === 'open' || post.status === 'matched') && (
              <button
                type="button"
                onClick={() => applyPostEvent(post.id, 'close')}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-secondary transition-colors duration-fast hover:border-line-strong hover:text-ink-primary"
              >
                <XCircle size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{EN.detail.closeReportAction}</span>
              </button>
            )}
          </div>
        </div>

        <p className="mt-4 text-body text-ink-secondary">{publicInfo.description}</p>

        {/* Structured public metadata */}
        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="inline-flex items-center gap-1 text-caption font-medium text-ink-secondary">
              <MapPin size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
              <span>{EN.detail.locationLabel}</span>
            </dt>
            <dd className="mt-1 text-body text-ink-primary">{locationDisplay}</dd>
          </div>

          <div>
            <dt className="inline-flex items-center gap-1 text-caption font-medium text-ink-secondary">
              <Clock size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
              <span>
                {post.kind === 'lost' ? EN.detail.timeLostLabel : EN.detail.timeFoundLabel}
              </span>
            </dt>
            <dd className="mt-1 text-body text-ink-primary tabular-nums">
              {formatDateTime(publicInfo.eventTime)}{' '}
              <span className="text-caption text-ink-secondary">
                ({formatRelativeTime(publicInfo.eventTime, renderNow)})
              </span>
            </dd>
          </div>

          <div>
            <dt className="inline-flex items-center gap-1 text-caption font-medium text-ink-secondary">
              <Tag size={16} strokeWidth={1.5} className="text-ink-muted" aria-hidden="true" />
              <span>{EN.detail.colorLabel}</span>
            </dt>
            <dd className="mt-1 text-body capitalize text-ink-primary">{publicInfo.color}</dd>
          </div>

          <div>
            <dt className="text-caption font-medium text-ink-secondary">{EN.detail.brandLabel}</dt>
            <dd className="mt-1 text-body text-ink-primary">
              {publicInfo.brand ?? EN.detail.brandUnlisted}
            </dd>
          </div>
        </dl>

        {publicInfo.attributes.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-caption font-medium text-ink-secondary">
              {EN.detail.attributesLabel}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {publicInfo.attributes.map((attr) => (
                <span
                  key={attr}
                  className="rounded-[6px] bg-surface-subtle px-2 py-1 text-caption text-ink-primary"
                >
                  {attr}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Lifecycle status progression */}
        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 text-caption font-medium text-ink-secondary">
            {EN.detail.statusProgressLabel}
          </p>
          <StatusStepper status={post.status} />
        </div>

        {/* Found-item privacy notice (before verification) OR unlocked handover info (after verification) */}
        {post.kind === 'found' && verifiedHandover ? (
          <div className="mt-5 rounded-control border border-line bg-primary-tint p-4">
            <div className="flex items-center gap-2 text-body font-medium text-primary-text">
              <CheckCircle2 size={18} strokeWidth={1.5} aria-hidden="true" />
              <span>{EN.detail.handoverRevealedHeading}</span>
            </div>
            <p className="mt-2 text-body font-medium text-ink-primary">
              {verifiedHandover.handoverInfo}
            </p>
            <p className="mt-1 text-caption text-ink-secondary tabular-nums">
              {EN.detail.verifiedAtPrefix}: {formatDateTime(verifiedHandover.verifiedAt)}
            </p>
          </div>
        ) : post.kind === 'found' ? (
          <div className="mt-5 flex items-start gap-2 rounded-control border border-line bg-primary-tint px-4 py-3 text-caption text-ink-secondary">
            <Lock
              size={16}
              strokeWidth={1.5}
              className="mt-1 shrink-0 text-primary-text"
              aria-hidden="true"
            />
            <span>{EN.detail.foundPrivacyNote}</span>
          </div>
        ) : null}
      </section>

      {/* Ranked Candidate Matches */}
      <section aria-labelledby="matches-heading" className="mt-8">
        <div className="mb-4 flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 id="matches-heading" className="text-section-title text-ink-primary">
                {EN.detail.matchesHeading}
              </h2>
              <span className="text-caption text-ink-secondary tabular-nums">
                {allMatches.length} {candidateUnit}
                {highMatchCount > 0 && (
                  <>
                    {' '}
                    ·{' '}
                    <strong className="font-medium text-accent-text">
                      {highMatchCount} {highUnit}
                    </strong>
                  </>
                )}
              </span>
            </div>
            <p className="mt-1 text-caption text-ink-secondary">
              {post.kind === 'lost'
                ? EN.detail.matchesSubheadingLost
                : EN.detail.matchesSubheadingFound}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={EN.detail.matchesHeading}
            className="inline-flex self-start rounded-control bg-surface-subtle p-1"
          >
            {(
              [
                ['all', EN.detail.filterAll],
                ['medium', EN.detail.filterMediumUp],
                ['high', EN.detail.filterHighOnly],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={threshold === value}
                onClick={() => setThreshold(value)}
                className={`inline-flex h-8 items-center rounded-[6px] px-3 text-caption font-medium transition-colors duration-fast ${
                  threshold === value
                    ? 'bg-surface-card text-ink-primary shadow-card'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {visibleMatches.length === 0 ? (
          <div className="flex flex-col items-center rounded-card border border-line bg-surface-card px-6 py-12 text-center shadow-card">
            <div className="flex h-10 w-10 items-center justify-center rounded-control bg-surface-subtle text-ink-secondary">
              <SearchX size={20} strokeWidth={1.5} aria-hidden="true" />
            </div>
            <p className="mt-4 max-w-md text-body text-ink-secondary">
              {EN.detail.noMatchesMessage}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {threshold !== 'all' && allMatches.length > 0 && (
                <button
                  type="button"
                  onClick={() => setThreshold('all')}
                  className="inline-flex h-9 items-center rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-primary transition-colors duration-fast hover:border-line-strong"
                >
                  {EN.detail.showAllCandidates}
                </button>
              )}
              <Link
                to="/publish"
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
              >
                <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
                {EN.detail.postReportAction}
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleMatches.map((entry, index) => (
              <MatchCandidateCard
                key={entry.post.id}
                subjectId={post.id}
                candidate={entry.post}
                locationName={
                  CAMPUS_LOCATION_MAP[entry.post.publicInfo.locationId]?.name ??
                  EN.home.feed.unknownLocation
                }
                result={entry.result}
                now={renderNow}
                index={index}
                isVerifiedByUser={Boolean(verifiedPostIds[entry.post.id])}
                onClaim={(foundId) => setClaimTargetId(foundId)}
              />
            ))}
          </div>
        )}
      </section>

      <ClaimDialog
        foundPostId={claimTargetId}
        linkedLostPostId={post.kind === 'lost' ? post.id : undefined}
        onClose={() => setClaimTargetId(null)}
      />
    </div>
  );
}
