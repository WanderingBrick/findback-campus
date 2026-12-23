import { Compass, Moon, Plus, Sun } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { EN } from '../i18n/en';
import { useThemeStore } from '../store/themeStore';

export function Header() {
  const { theme, toggleTheme } = useThemeStore();

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-line bg-surface-header backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-page items-center justify-between gap-2 px-6">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-1 rounded-control py-1 text-ink-primary transition-colors duration-fast hover:text-primary-text sm:gap-2"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-control bg-primary text-white">
            <Compass size={16} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <span className="whitespace-nowrap text-[14px] font-semibold tracking-[-0.01em] sm:text-[15px]">
            <span className="sm:hidden">{EN.brand.shortName}</span>
            <span className="hidden sm:inline">{EN.brand.name}</span>
          </span>
        </Link>

        <nav
          aria-label={EN.nav.primaryNavLabel}
          className="flex shrink-0 items-center gap-1 sm:gap-3"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `whitespace-nowrap rounded-control px-1 py-2 text-caption font-medium transition-colors duration-fast sm:px-3 sm:text-body ${
                isActive
                  ? 'bg-surface-subtle text-ink-primary'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`
            }
          >
            {EN.nav.feed}
          </NavLink>

          <NavLink
            to="/about"
            className={({ isActive }) =>
              `whitespace-nowrap rounded-control px-1 py-2 text-caption font-medium transition-colors duration-fast sm:px-3 sm:text-body ${
                isActive
                  ? 'bg-surface-subtle text-ink-primary'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`
            }
          >
            {EN.nav.about}
          </NavLink>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? EN.nav.toggleLightMode : EN.nav.toggleDarkMode}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-line bg-surface-card text-ink-secondary transition-colors duration-fast hover:border-line-strong hover:text-ink-primary sm:h-9 sm:w-9"
          >
            {theme === 'dark' ? (
              <Sun size={16} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Moon size={16} strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>

          <Link
            to="/publish"
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-control bg-primary px-2 text-caption font-medium text-white transition-colors duration-fast hover:bg-primary-hover sm:h-9 sm:gap-2 sm:px-4 sm:text-body"
          >
            <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
            <span className="sm:hidden">{EN.nav.postItemShort}</span>
            <span className="hidden sm:inline">{EN.nav.postItem}</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
