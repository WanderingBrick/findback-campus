import { useParams } from 'react-router-dom';
import { PageShell } from '../components/PageShell';
import { EN } from '../i18n/en';

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <PageShell
      title={EN.shells.postDetail.title}
      description={EN.shells.postDetail.description}
      nextStage={EN.shells.postDetail.nextStage}
      metaLabel={EN.shells.postDetail.postIdLabel}
      metaValue={id ?? 'none'}
    />
  );
}
