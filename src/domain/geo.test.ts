import { describe, expect, it } from 'vitest';
import { EARTH_RADIUS_METERS, haversineMeters } from './geo';

describe('haversineMeters', () => {
  it('returns 0 for identical points', () => {
    expect(haversineMeters({ lat: 31.23, lng: 121.47 }, { lat: 31.23, lng: 121.47 })).toBe(0);
  });

  it('measures one degree of latitude as about 111.2 km', () => {
    const expected = (EARTH_RADIUS_METERS * Math.PI) / 180;
    const distance = haversineMeters({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    expect(distance).toBeCloseTo(expected, 3);
    expect(distance).toBeGreaterThan(111_000);
    expect(distance).toBeLessThan(111_400);
  });

  it('matches a known long-distance reference (Paris to London, about 344 km)', () => {
    const paris = { lat: 48.8566, lng: 2.3522 };
    const london = { lat: 51.5074, lng: -0.1278 };
    const distance = haversineMeters(paris, london);
    expect(distance).toBeGreaterThan(340_000);
    expect(distance).toBeLessThan(348_000);
  });

  it('is symmetric', () => {
    const a = { lat: 31.23, lng: 121.47 };
    const b = { lat: 31.25, lng: 121.5 };
    expect(haversineMeters(a, b)).toBeCloseTo(haversineMeters(b, a), 6);
  });

  it('shrinks east-west distances with latitude', () => {
    const equator = haversineMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 0.01 });
    const north = haversineMeters({ lat: 60, lng: 0 }, { lat: 60, lng: 0.01 });
    expect(north).toBeCloseTo(equator / 2, 0);
  });

  it('handles antipodal points without NaN', () => {
    const distance = haversineMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 180 });
    expect(Number.isNaN(distance)).toBe(false);
    expect(distance).toBeCloseTo(Math.PI * EARTH_RADIUS_METERS, 0);
  });
});
