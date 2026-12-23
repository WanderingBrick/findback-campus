import { useParams } from 'react-router-dom';
import { PageShell } from '../components/PageShell';
import { EN } from '../i18n/en';

export function ClaimPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <PageShell
      title={EN.shells.claim.title}
      description={EN.shells.claim.description}
      nextStage={EN.shells.claim.nextStage}
      metaLabel={EN.shells.claim.postIdLabel}
      metaValue={id ?? 'none'}
    />
  );
}
