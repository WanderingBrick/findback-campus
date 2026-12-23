/**
 * Stage 1 static visual preview items for layout & design-token sign-off.
 * Replaced by the full typed domain dataset and live matching store in Stages 2-3.
 * All records contain public fields only and are explicitly marked isDemo: true.
 */

export type PreviewCategory =
  'umbrella' | 'electronics' | 'documents' | 'keys' | 'clothing' | 'bottle' | 'bag' | 'other';

export type PreviewStatus = 'open' | 'matched' | 'claimed' | 'returned' | 'closed';

export interface PreviewPost {
  id: string;
  kind: 'lost' | 'found';
  category: PreviewCategory;
  title: string;
  description: string;
  attributes: string[];
  locationName: string;
  relativeTime: string;
  photoEmoji: string;
  status: PreviewStatus;
  hasHighMatchHint?: boolean;
  isDemo: true;
}

export const STAGE1_PREVIEW_LOCATIONS = [
  'Library 3F Study Area',
  'Library Front Desk',
  'Engineering Hall 204',
  'Main Cafeteria North',
  'Athletic Center Locker Room',
  'Science Building Atrium',
] as const;

export const STAGE1_PREVIEW_METRICS = {
  openPosts: 8,
  highMatches: 2,
  returned: 1,
} as const;

export const STAGE1_PREVIEW_POSTS: PreviewPost[] = [
  {
    id: 'demo-lost-umbrella',
    kind: 'lost',
    category: 'umbrella',
    title: 'Black compact folding umbrella',
    description:
      'Left beside the window desk near the quiet study carrels last night. Matte handle with a small sticker.',
    attributes: ['folding', 'black', 'sticker'],
    locationName: 'Library 3F Study Area',
    relativeTime: '14h ago',
    photoEmoji: '☂️',
    status: 'open',
    hasHighMatchHint: true,
    isDemo: true,
  },
  {
    id: 'demo-lost-earbuds',
    kind: 'lost',
    category: 'electronics',
    title: 'White wireless earbuds charging case',
    description:
      'Matte white case dropped near the back row outlets after afternoon lecture. Minor scuff on the lid corner.',
    attributes: ['white', 'wireless', 'scratch'],
    locationName: 'Engineering Hall 204',
    relativeTime: '6h ago',
    photoEmoji: '🎧',
    status: 'open',
    hasHighMatchHint: true,
    isDemo: true,
  },
  {
    id: 'demo-lost-bottle',
    kind: 'lost',
    category: 'bottle',
    title: 'Navy insulated stainless water bottle',
    description:
      '750 ml dark blue metal flask with a black loop cap. Left on a bench outside the indoor court.',
    attributes: ['navy', 'metal', '750ml'],
    locationName: 'Athletic Center Locker Room',
    relativeTime: '2d ago',
    photoEmoji: '💧',
    status: 'open',
    isDemo: true,
  },
  {
    id: 'demo-lost-keys',
    kind: 'lost',
    category: 'keys',
    title: 'Dorm key set with woven lanyard',
    description:
      'Two silver keys and a small RFID fob attached to a dark green cord. Likely dropped along the main walkway.',
    attributes: ['silver', 'lanyard', 'rfid'],
    locationName: 'Science Building Atrium',
    relativeTime: '3d ago',
    photoEmoji: '🔑',
    status: 'open',
    isDemo: true,
  },
  {
    id: 'demo-found-umbrella',
    kind: 'found',
    category: 'umbrella',
    title: 'Black folding umbrella turned in at desk',
    description:
      'Found on a 3rd floor reading table around closing time and handed to the library circulation desk.',
    attributes: ['folding', 'black', 'sticker'],
    locationName: 'Library Front Desk',
    relativeTime: '12h ago',
    photoEmoji: '☂️',
    status: 'open',
    hasHighMatchHint: true,
    isDemo: true,
  },
  {
    id: 'demo-found-earbuds',
    kind: 'found',
    category: 'electronics',
    title: 'White earbuds case found by lecture desk',
    description:
      'Picked up near row H power strip after 4 PM class. Stored safely with building operations.',
    attributes: ['white', 'wireless', 'scratch'],
    locationName: 'Engineering Hall 204',
    relativeTime: '5h ago',
    photoEmoji: '🎧',
    status: 'open',
    hasHighMatchHint: true,
    isDemo: true,
  },
  {
    id: 'demo-found-idcard',
    kind: 'found',
    category: 'documents',
    title: 'Campus student ID in clear card sleeve',
    description:
      'Found next to the tray return counter during lunch rush. Details withheld pending verification.',
    attributes: ['student-id', 'clear-sleeve'],
    locationName: 'Main Cafeteria North',
    relativeTime: '1d ago',
    photoEmoji: '🪪',
    status: 'open',
    isDemo: true,
  },
  {
    id: 'demo-found-jacket',
    kind: 'found',
    category: 'clothing',
    title: 'Charcoal zip-up fleece jacket (size M)',
    description:
      'Left draped over a corner chair in the atrium study lounge. Clean condition, zipped pockets.',
    attributes: ['charcoal', 'fleece', 'zipper'],
    locationName: 'Science Building Atrium',
    relativeTime: '4d ago',
    photoEmoji: '🧥',
    status: 'returned',
    isDemo: true,
  },
];
