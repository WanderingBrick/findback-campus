import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
          tint: 'var(--color-primary-tint)',
          text: 'var(--color-primary-text)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          tint: 'var(--color-accent-tint)',
          text: 'var(--color-accent-text)',
        },
        surface: {
          canvas: 'var(--color-bg-canvas)',
          card: 'var(--color-bg-card)',
          subtle: 'var(--color-bg-subtle)',
          header: 'var(--color-bg-header)',
        },
        ink: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          muted: 'var(--color-text-muted)',
        },
        line: {
          DEFAULT: 'var(--color-border)',
          strong: 'var(--color-border-strong)',
          input: 'var(--color-border-input)',
        },
        danger: {
          DEFAULT: 'var(--color-danger)',
          tint: 'var(--color-danger-tint)',
        },
        status: {
          open: 'var(--status-open-text)',
          'open-bg': 'var(--status-open-bg)',
          matched: 'var(--status-matched-text)',
          'matched-bg': 'var(--status-matched-bg)',
          claimed: 'var(--status-claimed-text)',
          'claimed-bg': 'var(--status-claimed-bg)',
          returned: 'var(--status-returned-text)',
          'returned-bg': 'var(--status-returned-bg)',
          closed: 'var(--status-closed-text)',
          'closed-bg': 'var(--status-closed-bg)',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
      },
      fontSize: {
        'page-title': [
          '1.75rem',
          { lineHeight: '1.5', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        'section-title': [
          '1.125rem',
          { lineHeight: '1.5', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        'card-title': [
          '0.9375rem',
          { lineHeight: '1.5', letterSpacing: '-0.01em', fontWeight: '600' },
        ],
        body: ['0.875rem', { lineHeight: '1.55', letterSpacing: '0', fontWeight: '400' }],
        caption: ['0.78125rem', { lineHeight: '1.5', letterSpacing: '0', fontWeight: '400' }],
        badge: ['0.6875rem', { lineHeight: '1.2', letterSpacing: '0.04em', fontWeight: '600' }],
        score: ['2rem', { lineHeight: '1.1', letterSpacing: '-0.02em', fontWeight: '700' }],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
        thumb: 'var(--radius-thumb)',
        pill: '9999px',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'focus-primary': 'var(--shadow-focus-primary)',
      },
      maxWidth: {
        page: '1120px',
      },
      transitionDuration: {
        fast: '150ms',
        base: '200ms',
        bar: '600ms',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
