import { describe, expect, it } from 'vitest';
import { DESIGN_TOKENS } from './designTokens';

describe('designTokens', () => {
  it('enforces the prescribed brand, surface, and status color palette', () => {
    expect(DESIGN_TOKENS.colors.light.primary).toBe('#0F766E');
    expect(DESIGN_TOKENS.colors.light.primaryHover).toBe('#115E59');
    expect(DESIGN_TOKENS.colors.light.accent).toBe('#D97706');
    expect(DESIGN_TOKENS.colors.light.canvas).toBe('#FAFAF9');
    expect(DESIGN_TOKENS.colors.light.card).toBe('#FFFFFF');
    expect(DESIGN_TOKENS.colors.dark.canvas).toBe('#0C0A09');
    expect(DESIGN_TOKENS.colors.dark.card).toBe('#1C1917');
    expect(DESIGN_TOKENS.colors.status).toEqual({
      open: '#64748B',
      matched: '#0F766E',
      claimed: '#D97706',
      returned: '#16A34A',
      closed: '#A8A29E',
    });
  });

  it('keeps all layout spacing on a 4px multiple grid and card radius within limits', () => {
    for (const value of Object.values(DESIGN_TOKENS.spacingPx)) {
      expect(value % 4).toBe(0);
    }
    expect(DESIGN_TOKENS.radiiPx.card).toBeLessThanOrEqual(16);
    expect(DESIGN_TOKENS.radiiPx.card).toBe(12);
    expect(DESIGN_TOKENS.radiiPx.control).toBe(8);
  });

  it('uses a single Inter-based sans font stack without serif mixing', () => {
    expect(DESIGN_TOKENS.typography.fontFamily).toContain('Inter');
    expect(DESIGN_TOKENS.typography.fontFamily.toLowerCase()).toMatch(/sans-serif$/);
    expect(DESIGN_TOKENS.typography.fontFamily.toLowerCase()).not.toMatch(/(?<!sans-)serif/);
  });
});
