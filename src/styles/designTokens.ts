/**
 * Typed design token definitions mirroring src/styles/tokens.css.
 * Single source of truth for palette constraints, spacing rhythm, and radii.
 */

export const DESIGN_TOKENS = {
  colors: {
    light: {
      primary: '#0F766E',
      primaryHover: '#115E59',
      accent: '#D97706',
      canvas: '#FAFAF9',
      card: '#FFFFFF',
      textPrimary: '#1C1917',
      textSecondary: '#57534E',
      textMuted: '#A8A29E',
      border: '#E7E5E4',
      inputBorder: '#D6D3D1',
      danger: '#DC2626',
    },
    dark: {
      primary: '#0F766E',
      primaryHover: '#115E59',
      accent: '#D97706',
      canvas: '#0C0A09',
      card: '#1C1917',
      textPrimary: '#FAFAF9',
      textSecondary: '#A8A29E',
      textMuted: '#78716C',
      border: '#292524',
      inputBorder: '#44403C',
      danger: '#F87171',
    },
    status: {
      open: '#64748B',
      matched: '#0F766E',
      claimed: '#D97706',
      returned: '#16A34A',
      closed: '#A8A29E',
    },
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    scalePx: {
      pageTitle: 28,
      sectionTitle: 18,
      cardTitle: 15,
      body: 14,
      caption: 12.5,
      badge: 11,
      score: 32,
    },
  },
  spacingPx: {
    unit: 4,
    grid: 8,
    cardPadding: 20,
    cardGap: 16,
    pagePaddingX: 24,
    maxContentWidth: 1120,
    sidebarWidth: 240,
    headerHeight: 56,
  },
  radiiPx: {
    card: 12,
    thumb: 10,
    control: 8,
  },
  shadows: {
    cardLight: '0 1px 2px rgba(0, 0, 0, 0.04)',
    focusPrimaryLight: '0 0 0 3px rgba(15, 118, 110, 0.1)',
  },
  motionMs: {
    fast: 150,
    base: 200,
    scoreBar: 600,
    listStagger: 30,
    listStaggerCap: 8,
  },
} as const;
