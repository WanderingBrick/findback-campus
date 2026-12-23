import { PageShell } from '../components/PageShell';
import { EN } from '../i18n/en';

export function PublishPage() {
  return (
    <PageShell
      title={EN.shells.publish.title}
      description={EN.shells.publish.description}
      nextStage={EN.shells.publish.nextStage}
    />
  );
}
