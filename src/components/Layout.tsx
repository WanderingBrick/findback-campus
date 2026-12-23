import type { ReactNode } from 'react';
import { EN } from '../i18n/en';
import { Header } from './Header';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-ink-primary">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-50 focus:rounded-control focus:bg-primary focus:px-3 focus:py-2 focus:text-body focus:font-medium focus:text-white"
      >
        {EN.nav.skipToContent}
      </a>

      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-page flex-1 px-6 pb-12 outline-none"
      >
        {children}
      </main>

      <footer className="border-t border-line py-6">
        <div className="mx-auto flex max-w-page flex-col gap-1 px-6 text-caption text-ink-secondary sm:flex-row sm:items-center sm:justify-between">
          <span>{EN.brand.name}</span>
          <span>{EN.brand.footerNotice}</span>
        </div>
      </footer>
    </div>
  );
}
