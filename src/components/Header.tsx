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
          className="inline-flex shrink-0 items-center gap-2 rounded-control py-1 text-ink-primary transition-colors duration-fast hover:text-primary-text"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-control bg-primary text-white">
            <Compass size={16} strokeWidth={1.5} aria-hidden="true" />
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.01em]">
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
              `rounded-control px-2 py-2 text-body font-medium transition-colors duration-fast sm:px-3 ${
                isActive
                  ? 'text-ink-primary bg-surface-subtle'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`
            }
          >
            {EN.nav.feed}
          </NavLink>

          <NavLink
            to="/about"
            className={({ isActive }) =>
              `rounded-control px-2 py-2 text-body font-medium transition-colors duration-fast sm:px-3 ${
                isActive
                  ? 'text-ink-primary bg-surface-subtle'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`
            }
          >
            <span className="sm:hidden">{EN.nav.aboutShort}</span>
            <span className="hidden sm:inline">{EN.nav.about}</span>
          </NavLink>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? EN.nav.toggleLightMode : EN.nav.toggleDarkMode}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-line bg-surface-card text-ink-secondary transition-colors duration-fast hover:border-line-strong hover:text-ink-primary"
          >
            {theme === 'dark' ? (
              <Sun size={16} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Moon size={16} strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>

          <Link
            to="/publish"
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-control bg-primary px-3 text-body font-medium text-white transition-colors duration-fast hover:bg-primary-hover sm:gap-2 sm:px-4"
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
