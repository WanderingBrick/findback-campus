import type { CampusLocation, Post, PublicItemInfo } from '../types';

/** Fixed reference time (2026-12-20 12:00 UTC) so tests never depend on the clock. */
export const T0 = Date.UTC(2026, 11, 20, 12, 0, 0);
export const HOUR = 3_600_000;

const BASE_LAT = 31.23;
const BASE_LNG = 121.47;

/** Test-only coordinates. 0.0036 degrees of latitude is roughly 400 m. */
export const LOCATIONS: Readonly<Record<string, CampusLocation>> = {
  'library-study': {
    id: 'library-study',
    name: 'Library 3F Study Area',
    building: 'Library',
    lat: BASE_LAT,
    lng: BASE_LNG,
  },
  'library-desk': {
    id: 'library-desk',
    name: 'Library Front Desk',
    building: 'Library',
    lat: BASE_LAT + 0.00005,
    lng: BASE_LNG + 0.00003,
  },
  'eng-hall': {
    id: 'eng-hall',
    name: 'Engineering Hall 204',
    building: 'Engineering Hall',
    lat: BASE_LAT + 0.0036,
    lng: BASE_LNG,
  },
  cafeteria: {
    id: 'cafeteria',
    name: 'Main Cafeteria',
    building: 'Cafeteria',
    lat: BASE_LAT + 0.0072,
    lng: BASE_LNG,
  },
  athletic: {
    id: 'athletic',
    name: 'Athletic Center',
    building: 'Athletic Center',
    lat: BASE_LAT + 0.0144,
    lng: BASE_LNG,
  },
  'remote-gym': {
    id: 'remote-gym',
    name: 'Remote Gym',
    building: 'Remote Gym',
    lat: BASE_LAT + 0.05,
    lng: BASE_LNG,
  },
};

const baseInfo = (): PublicItemInfo => ({
  category: 'umbrella',
  title: 'Black folding umbrella',
  description: 'Compact umbrella with a small sticker on the handle',
  color: 'black',
  brand: 'Totes',
  attributes: ['folding', 'black', 'sticker'],
  locationId: 'library-study',
  eventTime: T0,
  photoEmoji: '☂️',
});

type PostExtras = Partial<Omit<Post, 'publicInfo' | 'kind'>>;

/**
 * Baseline lost post. Paired with `makeFound()` defaults it scores exactly 100,
 * so each test changes one dimension at a time.
 */
export function makeLost(info: Partial<PublicItemInfo> = {}, extras: PostExtras = {}): Post {
  return {
    id: 'lost-1',
    kind: 'lost',
    publicInfo: { ...baseInfo(), ...info },
    status: 'open',
    createdAt: T0 + HOUR,
    isDemo: true,
    ...extras,
  };
}

/** Baseline found post: same item, found two hours after the loss. */
export function makeFound(info: Partial<PublicItemInfo> = {}, extras: PostExtras = {}): Post {
  return {
    id: 'found-1',
    kind: 'found',
    publicInfo: { ...baseInfo(), eventTime: T0 + 2 * HOUR, ...info },
    status: 'open',
    createdAt: T0 + 3 * HOUR,
    isDemo: true,
    ...extras,
  };
}
