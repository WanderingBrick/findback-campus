import { ArrowLeft } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ClaimVerificationPanel } from '../components/ClaimVerificationPanel';
import { EN } from '../i18n/en';

export function ClaimPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const linkedLostPostId = searchParams.get('lostId') ?? undefined;
  const backTarget = linkedLostPostId ? `/post/${linkedLostPostId}` : id ? `/post/${id}` : '/';

  return (
    <section className="py-8">
      <Link
        to={backTarget}
        className="inline-flex items-center gap-2 rounded-control text-body font-medium text-ink-secondary transition-colors duration-fast hover:text-ink-primary"
      >
        <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
        {EN.claim.backToDetail}
      </Link>

      <div className="mt-6 max-w-xl rounded-card border border-line bg-surface-card p-6 shadow-card">
        <ClaimVerificationPanel
          foundPostId={id ?? ''}
          linkedLostPostId={linkedLostPostId}
          headingId="claim-page-heading"
        />
      </div>
    </section>
  );
}
