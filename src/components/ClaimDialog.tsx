import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { EN } from '../i18n/en';
import { ClaimVerificationPanel } from './ClaimVerificationPanel';

interface ClaimDialogProps {
  foundPostId: string | null;
  linkedLostPostId?: string;
  onClose: () => void;
}

export function ClaimDialog({ foundPostId, linkedLostPostId, onClose }: ClaimDialogProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!foundPostId) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    // Move keyboard focus into the dialog (input if present, otherwise dialog container).
    const focusTimer = window.setTimeout(() => {
      const input = dialogRef.current?.querySelector<HTMLElement>('input, button');
      (input ?? dialogRef.current)?.focus();
    }, 0);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [foundPostId, onClose]);

  if (!foundPostId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="animate-dialog-enter relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card border border-line bg-surface-card p-6 shadow-card outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={EN.claim.closeDialogLabel}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-secondary transition-colors duration-fast hover:bg-surface-subtle hover:text-ink-primary"
        >
          <X size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>

        <ClaimVerificationPanel
          foundPostId={foundPostId}
          linkedLostPostId={linkedLostPostId}
          headingId={headingId}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
