import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CategoryBadge, StatusBadge } from '../components/Badges';
import { CAMPUS_LOCATION_MAP } from '../data/locations';
import { scoreMatch } from '../domain/matching';
import { toPublicPost } from '../domain/privacy';
import { EN } from '../i18n/en';
import { usePostStore } from '../store/postStore';

const MATCH_CONTEXT = { locations: CAMPUS_LOCATION_MAP };

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const justPublished = Boolean(
    (location.state as { justPublished?: boolean } | null)?.justPublished,
  );
  const posts = usePostStore((state) => state.posts);

  // Physically strip verification & handoverInfo before rendering or scoring.
  const publicPosts = useMemo(() => posts.map(toPublicPost), [posts]);
  const currentPost = useMemo(
    () => publicPosts.find((p) => p.id === id) ?? null,
    [publicPosts, id],
  );

  const matchSummary = useMemo(() => {
    if (!currentPost) return null;
    const candidates = publicPosts.filter(
      (p) => p.kind !== currentPost.kind && (p.status === 'open' || p.status === 'matched'),
    );
    const scores = candidates.map((candidate) =>
      currentPost.kind === 'lost'
        ? scoreMatch(currentPost, candidate, MATCH_CONTEXT)
        : scoreMatch(candidate, currentPost, MATCH_CONTEXT),
    );
    const topScore = scores.reduce((best, r) => Math.max(best, r.total), 0);
    return { count: scores.length, topScore };
  }, [currentPost, publicPosts]);

  return (
    <section className="py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-control text-body font-medium text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
        {EN.shells.backToFeed}
      </Link>

      <div className="mt-6 max-w-2xl rounded-card border border-line bg-surface-card p-6 shadow-card">
        {justPublished && currentPost && (
          <div className="mb-4 flex items-center gap-2 rounded-control border border-line bg-primary-tint px-4 py-3 text-body font-medium text-primary-text">
            <CheckCircle2 size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            <span>{EN.shells.postDetail.savedNoticeTitle}</span>
          </div>
        )}

        <span className="inline-flex items-center rounded-pill bg-surface-subtle px-3 py-1 text-badge uppercase text-ink-secondary">
          {EN.shells.stageBadge}
        </span>

        {currentPost ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CategoryBadge category={currentPost.publicInfo.category} />
              <StatusBadge status={currentPost.status} />
            </div>
            <h1 className="mt-2 text-page-title text-ink-primary">
              {currentPost.publicInfo.title}
            </h1>
            <p className="mt-2 text-body text-ink-secondary">
              {currentPost.publicInfo.description}
            </p>

            {matchSummary && (
              <div className="mt-4 border-t border-line pt-4 text-body text-ink-primary tabular-nums">
                <span className="font-medium">{EN.shells.postDetail.matchesComputedPrefix}: </span>
                {matchSummary.count > 0 ? (
                  <span>
                    {matchSummary.count}{' '}
                    {matchSummary.count === 1
                      ? EN.shells.postDetail.candidateSingular
                      : EN.shells.postDetail.candidatePlural}{' '}
                    ({EN.shells.postDetail.topScorePrefix}:{' '}
                    <strong>{matchSummary.topScore}%</strong>)
                  </span>
                ) : (
                  <span className="text-ink-secondary">
                    {EN.shells.postDetail.noOppositeCandidates}
                  </span>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <h1 className="mt-3 text-page-title text-ink-primary">{EN.shells.postDetail.title}</h1>
            <p className="mt-2 text-body text-ink-secondary">{EN.shells.postDetail.notFound}</p>
          </>
        )}

        <p className="mt-4 text-caption text-ink-secondary">{EN.shells.postDetail.nextStage}</p>
      </div>
    </section>
  );
}
