import { Check } from 'lucide-react';
import type { PostStatus } from '../domain/types';
import { EN } from '../i18n/en';

const LIFECYCLE_STEPS: readonly Exclude<PostStatus, 'closed'>[] = [
  'open',
  'matched',
  'claimed',
  'returned',
];

interface StatusStepperProps {
  status: PostStatus;
}

export function StatusStepper({ status }: StatusStepperProps) {
  if (status === 'closed') {
    return (
      <div className="text-caption text-ink-secondary">
        <span className="font-medium text-ink-primary">{EN.statuses.closed}</span> —{' '}
        {EN.detail.closedNote}
      </div>
    );
  }

  const activeIndex = LIFECYCLE_STEPS.indexOf(status);

  return (
    <ol
      aria-label={EN.detail.statusProgressLabel}
      className="flex flex-wrap items-center gap-1 sm:gap-2"
    >
      {LIFECYCLE_STEPS.map((step, index) => {
        const isDone = index < activeIndex;
        const isCurrent = index === activeIndex;

        return (
          <li key={step} className="inline-flex items-center gap-1 sm:gap-2">
            <span
              aria-current={isCurrent ? 'step' : undefined}
              className={`inline-flex items-center gap-1 rounded-pill px-2 py-1 text-caption font-medium ${
                isCurrent
                  ? 'bg-primary-tint text-primary-text'
                  : isDone
                    ? 'text-ink-primary'
                    : 'text-ink-secondary'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 items-center justify-center rounded-pill border text-badge tabular-nums ${
                  isDone
                    ? 'border-primary bg-primary text-white'
                    : isCurrent
                      ? 'border-primary text-primary-text'
                      : 'border-line-strong text-ink-secondary'
                }`}
              >
                {isDone ? <Check size={16} strokeWidth={1.5} /> : index + 1}
              </span>
              <span>{EN.statuses[step]}</span>
            </span>

            {index < LIFECYCLE_STEPS.length - 1 && (
              <span aria-hidden="true" className="h-px w-3 bg-line sm:w-4" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
