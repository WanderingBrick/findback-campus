import { AlertCircle, CheckCircle2, Clock, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  INITIAL_ATTEMPT_STATE,
  getAttemptsRemaining,
  getLockRemainingMs,
  isLocked,
  refreshAttemptState,
  submitAnswer,
} from '../domain/verification';
import { EN } from '../i18n/en';
import { usePostStore } from '../store/postStore';
import { useVerificationStore } from '../store/verificationStore';
import { formatCountdown, formatDateTime } from '../utils/formatTime';
import { CategoryBadge, StatusBadge } from './Badges';
import { ItemEmojiThumb } from './ItemEmojiThumb';
import { StatusStepper } from './StatusStepper';

interface ClaimVerificationPanelProps {
  foundPostId: string;
  linkedLostPostId?: string;
  headingId?: string;
  onClose?: () => void;
}

/**
 * Hidden-feature claim verification flow.
 *
 * Privacy guarantee:
 * - Before verification succeeds, ONLY `publicInfo` and `verification.question` enter the DOM.
 * - `hiddenDetail`, `acceptedAnswers`, and `handoverInfo` are never rendered before passing.
 * - Wrong attempts leave item status untouched (`open`) and persist lockout expiry in localStorage.
 */
export function ClaimVerificationPanel({
  foundPostId,
  linkedLostPostId,
  headingId,
  onClose,
}: ClaimVerificationPanelProps) {
  const post = usePostStore((state) => state.posts.find((p) => p.id === foundPostId) ?? null);
  const completeVerifiedClaim = usePostStore((state) => state.completeVerifiedClaim);
  const applyPostEvent = usePostStore((state) => state.applyPostEvent);

  const rawAttemptState = useVerificationStore(
    (state) => state.attemptsByPostId[foundPostId] ?? INITIAL_ATTEMPT_STATE,
  );
  const verifiedTimestamp = useVerificationStore((state) => state.verifiedPostIds[foundPostId]);
  const setAttemptState = useVerificationStore((state) => state.setAttemptState);
  const markVerified = useVerificationStore((state) => state.markVerified);

  const [answer, setAnswer] = useState('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const activeAttemptState = refreshAttemptState(rawAttemptState, now);
  const locked = isLocked(activeAttemptState, now);
  const lockRemainingMs = getLockRemainingMs(activeAttemptState, now);
  const attemptsRemaining = getAttemptsRemaining(activeAttemptState);

  // Live 1-second countdown ticker while locked; clears automatically when lockout expires.
  useEffect(() => {
    if (!locked) return;
    const interval = window.setInterval(() => {
      const tickNow = Date.now();
      setNow(tickNow);
      if (!isLocked(rawAttemptState, tickNow)) {
        setAttemptState(foundPostId, INITIAL_ATTEMPT_STATE);
        setFeedbackError(null);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [locked, rawAttemptState, foundPostId, setAttemptState]);

  if (!post) {
    return (
      <div className="space-y-3">
        <h2 id={headingId} className="text-section-title text-ink-primary">
          {EN.claim.unavailableTitle}
        </h2>
        <p className="text-body text-ink-secondary">{EN.claim.unavailableNotFound}</p>
      </div>
    );
  }

  if (post.kind !== 'found') {
    return (
      <div className="space-y-3">
        <h2 id={headingId} className="text-section-title text-ink-primary">
          {EN.claim.unavailableTitle}
        </h2>
        <p className="text-body text-ink-secondary">{EN.claim.unavailableNotFoundKind}</p>
      </div>
    );
  }

  const isVerifiedInBrowser =
    Boolean(verifiedTimestamp) && (post.status === 'claimed' || post.status === 'returned');

  if (isVerifiedInBrowser) {
    const confirmedAt = post.verifiedAt ?? verifiedTimestamp ?? now;

    const handleMarkReturned = () => {
      const res = applyPostEvent(post.id, 'completeHandover');
      if (res.ok && linkedLostPostId) {
        applyPostEvent(linkedLostPostId, 'completeHandover');
      }
    };

    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <ItemEmojiThumb emoji={post.publicInfo.photoEmoji} category={post.publicInfo.category} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={post.publicInfo.category} />
              <StatusBadge status={post.status} />
            </div>
            <h2 id={headingId} className="mt-2 text-section-title text-ink-primary">
              {post.publicInfo.title}
            </h2>
          </div>
        </div>

        <div
          role="status"
          className="rounded-control border border-line bg-primary-tint p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-body font-medium text-primary-text">
            <CheckCircle2 size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            <span>
              {post.status === 'returned' ? EN.claim.returnedTitle : EN.claim.verifiedTitle}
            </span>
          </div>
          <p className="text-caption text-ink-secondary">
            {post.status === 'returned' ? EN.claim.returnedSubtitle : EN.claim.verifiedSubtitle}
          </p>
        </div>

        {/* Handover info is rendered ONLY in this verified branch */}
        {post.handoverInfo && (
          <div className="rounded-control border border-line bg-surface-subtle p-4">
            <p className="text-caption font-medium text-ink-secondary">{EN.claim.handoverLabel}</p>
            <p className="mt-1 text-body font-medium text-ink-primary">{post.handoverInfo}</p>
            <p className="mt-2 text-caption text-ink-secondary tabular-nums">
              {EN.claim.verifiedTimeLabel}: {formatDateTime(confirmedAt)}
            </p>
          </div>
        )}

        <div className="border-t border-line pt-4">
          <StatusStepper status={post.status} />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
          {post.status === 'claimed' && (
            <button
              type="button"
              onClick={handleMarkReturned}
              className="inline-flex h-10 items-center gap-2 rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-primary transition-colors duration-fast hover:border-line-strong"
            >
              <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>{EN.claim.markReturnedButton}</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
            >
              {EN.claim.doneButton}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (post.status === 'closed') {
    return (
      <div className="space-y-3">
        <h2 id={headingId} className="text-section-title text-ink-primary">
          {EN.claim.unavailableTitle}
        </h2>
        <p className="text-body text-ink-secondary">{EN.claim.unavailableClosed}</p>
      </div>
    );
  }

  if (post.status === 'claimed' || post.status === 'returned') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={post.status} />
        </div>
        <h2 id={headingId} className="text-section-title text-ink-primary">
          {post.publicInfo.title}
        </h2>
        <p className="text-body text-ink-secondary">{EN.claim.alreadyClaimedNotice}</p>
      </div>
    );
  }

  if (!post.verification) {
    return (
      <div className="space-y-3">
        <h2 id={headingId} className="text-section-title text-ink-primary">
          {EN.claim.unavailableTitle}
        </h2>
        <p className="text-body text-ink-secondary">{EN.claim.unavailableNoPrompt}</p>
      </div>
    );
  }

  const verificationPrompt = post.verification;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitNow = Date.now();
    setNow(submitNow);

    if (!locked && answer.trim().length === 0) {
      setFeedbackError(EN.claim.answerEmptyError);
      return;
    }

    const result = submitAnswer(answer, verificationPrompt, rawAttemptState, submitNow);
    setAttemptState(post.id, result.state);

    if (result.outcome === 'locked') {
      setFeedbackError(null);
      return;
    }

    if (result.outcome === 'correct') {
      const claimRes = completeVerifiedClaim(post.id, submitNow, linkedLostPostId);
      if (claimRes.ok) {
        markVerified(post.id, submitNow);
        setFeedbackError(null);
        setAnswer('');
      } else {
        setFeedbackError(claimRes.error.message);
      }
      return;
    }

    // Incorrect answer: neutral message, zero hints, status stays open.
    setFeedbackError(EN.claim.wrongAnswerMessage);
    setAnswer('');
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-start gap-3">
          <ItemEmojiThumb emoji={post.publicInfo.photoEmoji} category={post.publicInfo.category} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={post.publicInfo.category} />
              <StatusBadge status={post.status} />
            </div>
            <h2 id={headingId} className="mt-2 text-section-title text-ink-primary">
              {EN.claim.dialogTitle}
            </h2>
            <p className="mt-1 text-caption text-ink-secondary">{post.publicInfo.title}</p>
          </div>
        </div>
        <p className="mt-3 text-body text-ink-secondary">{EN.claim.dialogSubtitle}</p>
      </div>

      {/* Only `verification.question` is displayed — hiddenDetail & acceptedAnswers stay excluded */}
      <div className="rounded-control border border-line bg-surface-subtle p-4">
        <p className="inline-flex items-center gap-2 text-caption font-medium text-ink-secondary">
          <Lock size={16} strokeWidth={1.5} className="text-primary-text" aria-hidden="true" />
          <span>{EN.claim.questionLabel}</span>
        </p>
        <p className="mt-2 text-card-title text-ink-primary">{verificationPrompt.question}</p>
      </div>

      {locked ? (
        <div
          role="alert"
          className="rounded-control border border-line bg-accent-tint p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-body font-medium text-accent-text">
            <Clock size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            <span>{EN.claim.lockedTitle}</span>
          </div>
          <p className="text-body text-ink-primary tabular-nums">
            {EN.claim.lockedBodyPrefix}{' '}
            <strong className="font-semibold text-accent-text">
              {formatCountdown(lockRemainingMs)}
            </strong>
            .
          </p>
          <p className="text-caption text-ink-secondary">{EN.claim.lockedStillOpenNote}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor={`claim-answer-${post.id}`}
              className="mb-2 block text-caption font-medium text-ink-secondary"
            >
              {EN.claim.answerLabel}
            </label>
            <input
              id={`claim-answer-${post.id}`}
              type="text"
              autoComplete="off"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                if (feedbackError === EN.claim.answerEmptyError) setFeedbackError(null);
              }}
              placeholder={EN.claim.answerPlaceholder}
              aria-invalid={Boolean(feedbackError)}
              aria-describedby={feedbackError ? `claim-error-${post.id}` : undefined}
              className={`h-10 w-full rounded-control border bg-surface-card px-3 text-body text-ink-primary placeholder:text-ink-muted transition-colors duration-fast ${
                feedbackError ? 'border-danger' : 'border-line-input'
              }`}
            />

            {feedbackError && (
              <div
                id={`claim-error-${post.id}`}
                role="alert"
                className="mt-2 flex items-start gap-2 text-caption text-danger"
              >
                <AlertCircle
                  size={16}
                  strokeWidth={1.5}
                  className="mt-1 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p>{feedbackError}</p>
                  {feedbackError === EN.claim.wrongAnswerMessage && attemptsRemaining > 0 && (
                    <p className="mt-1 text-ink-secondary tabular-nums">
                      {attemptsRemaining === 1
                        ? EN.claim.attemptsRemainingSingular
                        : `${attemptsRemaining} ${EN.claim.attemptsRemainingPluralPrefix}`}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 items-center rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-secondary transition-colors duration-fast hover:border-line-strong hover:text-ink-primary"
              >
                {EN.claim.cancelButton}
              </button>
            )}
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-control bg-primary px-4 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover"
            >
              <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>{EN.claim.submitButton}</span>
            </button>
          </div>
        </form>
      )}

      {locked && onClose && (
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-control border border-line bg-surface-card px-4 text-body font-medium text-ink-secondary transition-colors duration-fast hover:border-line-strong hover:text-ink-primary"
          >
            {EN.claim.cancelButton}
          </button>
        </div>
      )}
    </div>
  );
}
