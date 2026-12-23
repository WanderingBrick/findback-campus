import { HOUR_MS } from '../domain/matching';
import type { Post } from '../domain/types';

const DAY_MS = 24 * HOUR_MS;

/**
 * Generates the 8 preloaded demonstration posts (4 lost + 4 found), all explicitly marked
 * `isDemo: true`. Timestamps are anchored to the injected `now` parameter so relative times
 * and time-range filters remain realistic and unit tests stay fully deterministic.
 *
 * Pair matrix summary:
 * - High #1 (>=85): demo-lost-umbrella <-> demo-found-umbrella (flagship storyline)
 * - High #2 (>=85): demo-lost-earbuds  <-> demo-found-earbuds
 * - Medium #1 (50-69): demo-lost-bottle <-> demo-found-bottle
 * - Low (<50): cross-category pairs (keys, documents, etc.)
 */
export function createDemoPosts(now: number): Post[] {
  return [
    {
      id: 'demo-lost-umbrella',
      kind: 'lost',
      publicInfo: {
        category: 'umbrella',
        title: 'Black compact folding umbrella',
        description:
          'Left beside the 3F window desk last night while studying. Matte black handle with a small sticker.',
        color: 'black',
        brand: 'Muji',
        attributes: ['folding', 'black', 'sticker'],
        locationId: 'lib-3f',
        eventTime: now - 14 * HOUR_MS,
        photoEmoji: 'umbrella',
      },
      status: 'open',
      createdAt: now - 13 * HOUR_MS,
      isDemo: true,
    },
    {
      id: 'demo-found-umbrella',
      kind: 'found',
      publicInfo: {
        category: 'umbrella',
        title: 'Black folding umbrella turned in at library desk',
        description:
          'Compact black umbrella found by a 3F window desk last night and brought down to the service desk.',
        color: 'black',
        brand: 'Muji',
        attributes: ['folding', 'black', 'sticker'],
        locationId: 'lib-desk',
        eventTime: now - 12 * HOUR_MS,
        photoEmoji: 'umbrella',
      },
      verification: {
        hiddenDetail: 'white cat sticker on handle',
        question: 'What animal is on the sticker on the handle?',
        acceptedAnswers: ['cat', 'kitty'],
      },
      handoverInfo: 'Main Library 1F Service Desk — ask for Locker #12 (open 08:00-22:00 daily).',
      status: 'open',
      createdAt: now - 11 * HOUR_MS,
      isDemo: true,
    },
    {
      id: 'demo-lost-earbuds',
      kind: 'lost',
      publicInfo: {
        category: 'electronics',
        title: 'White wireless earbuds charging case',
        description:
          'Matte white Apple charging case dropped near row H power outlets after afternoon lecture. Minor scratch on the lid.',
        color: 'white',
        brand: 'Apple',
        attributes: ['white', 'wireless', 'scratch'],
        locationId: 'eng-204',
        eventTime: now - 6 * HOUR_MS,
        photoEmoji: 'headphones',
      },
      status: 'open',
      createdAt: now - 5.5 * HOUR_MS,
      isDemo: true,
    },
    {
      id: 'demo-found-earbuds',
      kind: 'found',
      publicInfo: {
        category: 'electronics',
        title: 'White wireless earbuds case found in lecture hall',
        description:
          'Picked up a white Apple wireless charging case next to row H outlets after the 4 PM class.',
        color: 'white',
        brand: 'Apple',
        attributes: ['white', 'wireless', 'scratch'],
        locationId: 'eng-204',
        eventTime: now - 5 * HOUR_MS,
        photoEmoji: 'headphones',
      },
      verification: {
        hiddenDetail: 'initials J.L. written in black ink inside the charging lid',
        question: 'What two initials are written inside the charging lid?',
        acceptedAnswers: ['jl', 'j l', 'j.l.'],
      },
      handoverInfo: 'Engineering Hall Room 101 Admin Office — reference tag #EH-08.',
      status: 'open',
      createdAt: now - 4.5 * HOUR_MS,
      isDemo: true,
    },
    {
      id: 'demo-lost-bottle',
      kind: 'lost',
      publicInfo: {
        category: 'bottle',
        title: 'Navy insulated stainless water bottle',
        description:
          '750 ml dark blue metal flask with a black loop cap. Left on a bench outside the indoor court.',
        color: 'navy',
        brand: 'Hydro Flask',
        attributes: ['navy', 'metal', 'insulated'],
        locationId: 'athletic-locker',
        eventTime: now - 5 * DAY_MS,
        photoEmoji: 'cup-soda',
      },
      status: 'open',
      createdAt: now - 4.8 * DAY_MS,
      isDemo: true,
    },
    {
      id: 'demo-found-bottle',
      kind: 'found',
      publicInfo: {
        category: 'bottle',
        title: 'Blue metal water bottle left in cafeteria',
        description:
          'Dark insulated stainless flask with carry handle picked up by the north tray return.',
        color: 'blue',
        attributes: ['metal', 'bottle'],
        locationId: 'cafeteria-north',
        eventTime: now - 1 * DAY_MS,
        photoEmoji: 'cup-soda',
      },
      verification: {
        hiddenDetail: 'small blue climbing carabiner clipped to the lid loop',
        question: 'What small accessory is clipped to the bottle lid loop?',
        acceptedAnswers: ['carabiner', 'clip', 'hook'],
      },
      handoverInfo: 'Student Union Information Counter — ask for Lost & Found bin B.',
      status: 'open',
      createdAt: now - 22 * HOUR_MS,
      isDemo: true,
    },
    {
      id: 'demo-lost-keys',
      kind: 'lost',
      publicInfo: {
        category: 'keys',
        title: 'Dorm key set with woven lanyard',
        description:
          'Two silver room keys and a small RFID entry fob clipped to a dark green lanyard near the atrium.',
        color: 'silver',
        attributes: ['silver', 'lanyard', 'charm'],
        locationId: 'sci-atrium',
        eventTime: now - 2 * DAY_MS,
        photoEmoji: 'key-round',
      },
      status: 'open',
      createdAt: now - 46 * HOUR_MS,
      isDemo: true,
    },
    {
      id: 'demo-found-idcard',
      kind: 'found',
      publicInfo: {
        category: 'documents',
        title: 'Campus student ID in clear card sleeve',
        description:
          'Student identification card found next to the atrium printing kiosk. Personal details withheld.',
        color: 'clear',
        attributes: ['student-id', 'clear-sleeve'],
        locationId: 'sci-atrium',
        eventTime: now - 18 * HOUR_MS,
        photoEmoji: 'file-text',
      },
      verification: {
        hiddenDetail: 'last four digits on the student ID card are 4829',
        question: 'What are the last four digits printed on the student ID card?',
        acceptedAnswers: ['4829'],
      },
      handoverInfo: 'Campus Security Office (West Gate) — bring photo ID to collect.',
      status: 'open',
      createdAt: now - 17 * HOUR_MS,
      isDemo: true,
    },
  ];
}
