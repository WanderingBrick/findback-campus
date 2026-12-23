import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Database,
  Lock,
  Plus,
  RotateCcw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MatchLevelBadge } from '../components/Badges';
import { SCORE_WEIGHTS } from '../domain/matching';
import type { ScoreFactorKey } from '../domain/types';
import { EN } from '../i18n/en';
import { usePostStore } from '../store/postStore';
import { useVerificationStore } from '../store/verificationStore';

const FACTOR_ORDER: readonly ScoreFactorKey[] = [
  'category',
  'location',
  'time',
  'attributes',
  'uniqueMark',
];

export function AboutPage() {
  const resetDemoData = usePostStore((state) => state.resetDemoData);
  const clearVerificationState = useVerificationStore((state) => state.clearVerificationState);

  const [resetConfirmed, setResetConfirmed] = useState(false);
  const [barsReady, setBarsReady] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (barsReady) return;
    const frameId = requestAnimationFrame(() => setBarsReady(true));
    return () => cancelAnimationFrame(frameId);
  }, [barsReady]);

  const handleResetDemo = () => {
    resetDemoData();
    clearVerificationState();
    setResetConfirmed(true);
  };

  return (
    <div className="pt-8">
      {/* Compact page header */}
      <section className="border-b border-line pb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-page-title text-ink-primary">{EN.about.pageTitle}</h1>
            <p className="mt-1 max-w-2xl text-body text-ink-secondary">{EN.about.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-2 rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-primary transition-colors duration-fast hover:border-line-strong"
            >
              <span>{EN.about.browseFeedCta}</span>
              <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
            </Link>
            <Link
              to="/publish"
              className="inline-flex h-9 items-center gap-2 rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
            >
              <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>{EN.about.postReportCta}</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-8 space-y-8">
        {/* Problem & Approach */}
        <section
          aria-label={`${EN.about.problemHeading} & ${EN.about.solutionHeading}`}
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          <div className="rounded-card border border-line bg-surface-card p-6 shadow-card">
            <h2 className="text-section-title text-ink-primary">{EN.about.problemHeading}</h2>
            <p className="mt-3 text-body text-ink-secondary">{EN.about.problemBody}</p>
          </div>

          <div className="rounded-card border border-line bg-surface-card p-6 shadow-card">
            <h2 className="text-section-title text-ink-primary">{EN.about.solutionHeading}</h2>
            <p className="mt-3 text-body text-ink-secondary">{EN.about.solutionBody}</p>
          </div>
        </section>

        {/* Five-Factor Scoring Visualization */}
        <section
          aria-labelledby="about-scoring-heading"
          className="rounded-card border border-line bg-surface-card p-6 shadow-card"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
            <div className="flex items-center gap-2">
              <Scale size={18} strokeWidth={1.5} className="text-primary-text" aria-hidden="true" />
              <h2 id="about-scoring-heading" className="text-section-title text-ink-primary">
                {EN.about.scoringHeading}
              </h2>
            </div>
            <span className="text-caption font-medium text-ink-secondary tabular-nums">
              {EN.about.totalWeightLabel}
            </span>
          </div>
          <p className="mt-2 text-body text-ink-secondary">{EN.about.scoringSubtitle}</p>

          <div className="mt-6 space-y-5">
            {FACTOR_ORDER.map((key) => {
              const weight = SCORE_WEIGHTS[key];
              return (
                <div key={key}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-card-title text-ink-primary">
                      {EN.detail.factors[key]}
                    </span>
                    <span className="text-caption font-semibold text-primary-text tabular-nums">
                      {weight} pts ({weight}%)
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${EN.detail.factors[key]} weight`}
                    aria-valuenow={weight}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-2 h-[6px] w-full overflow-hidden rounded-pill bg-[var(--color-score-track)]"
                  >
                    <div
                      style={{ width: barsReady ? `${weight}%` : '0%' }}
                      className="h-full rounded-pill bg-primary transition-[width] duration-bar ease-standard"
                    />
                  </div>

                  <p className="mt-2 text-caption text-ink-secondary">
                    {EN.about.factorDescriptions[key]}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Match levels & hard caps */}
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="text-card-title text-ink-primary">{EN.about.levelsHeading}</h3>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-caption text-ink-secondary tabular-nums">
              <span className="inline-flex items-center gap-2">
                <MatchLevelBadge level="high" />
                <span>{EN.about.tierHigh}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <MatchLevelBadge level="medium" />
                <span>{EN.about.tierMedium}</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <MatchLevelBadge level="low" />
                <span>{EN.about.tierLow}</span>
              </span>
            </div>
            <p className="mt-3 text-caption text-ink-secondary">{EN.about.capsSummary}</p>
          </div>
        </section>

        {/* Privacy & Anti-Fraud Architecture */}
        <section
          aria-labelledby="about-privacy-heading"
          className="rounded-card border border-line bg-surface-card p-6 shadow-card"
        >
          <div className="flex items-center gap-2">
            <Lock size={18} strokeWidth={1.5} className="text-primary-text" aria-hidden="true" />
            <h2 id="about-privacy-heading" className="text-section-title text-ink-primary">
              {EN.about.privacyHeading}
            </h2>
          </div>
          <p className="mt-2 text-body text-ink-secondary">{EN.about.privacySubtitle}</p>

          <div className="mt-6 space-y-5 border-t border-line pt-5">
            {EN.about.privacyPoints.map((point) => (
              <div key={point.title} className="flex items-start gap-3">
                <ShieldCheck
                  size={18}
                  strokeWidth={1.5}
                  className="mt-1 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-card-title text-ink-primary">{point.title}</h3>
                  <p className="mt-1 text-body text-ink-secondary">{point.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Demo Data & Honest Scope + AI Tool Disclosure */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-card border border-line bg-surface-card p-6 shadow-card">
            <div>
              <div className="flex items-center gap-2">
                <Database
                  size={18}
                  strokeWidth={1.5}
                  className="text-primary-text"
                  aria-hidden="true"
                />
                <h2 className="text-section-title text-ink-primary">{EN.about.demoHeading}</h2>
              </div>
              <p className="mt-3 text-body text-ink-secondary">{EN.about.demoBody}</p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex h-9 items-center gap-2 rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-primary transition-colors duration-fast hover:border-line-strong"
              >
                <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{EN.about.resetDemoButton}</span>
              </button>
              {resetConfirmed && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1 text-caption font-medium text-primary-text"
                >
                  <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{EN.about.resetDemoSuccess}</span>
                </span>
              )}
            </div>
          </div>

          <div className="rounded-card border border-line bg-surface-card p-6 shadow-card">
            <div className="flex items-center gap-2">
              <Bot size={18} strokeWidth={1.5} className="text-primary-text" aria-hidden="true" />
              <h2 className="text-section-title text-ink-primary">{EN.about.aiHeading}</h2>
            </div>
            <p className="mt-3 text-body text-ink-secondary">{EN.about.aiBody}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
