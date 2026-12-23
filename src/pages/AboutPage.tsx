import { PageShell } from '../components/PageShell';
import { EN } from '../i18n/en';

export function AboutPage() {
  return (
    <PageShell
      title={EN.shells.about.title}
      description={EN.shells.about.description}
      nextStage={EN.shells.about.nextStage}
    />
  );
}
