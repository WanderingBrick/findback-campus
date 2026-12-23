/**
 * Core domain types for FindBack Campus.
 *
 * Privacy design: hidden verification data (`verification`, `handoverInfo`) lives on `Post`
 * but is physically separated from `PublicItemInfo`. The matching engine and every list view
 * accept `PublicPost`, a type that does not contain those fields, so the compiler rejects
 * any attempt to read or render them before a claim is verified.
 */

export type ItemCategory =
  'umbrella' | 'electronics' | 'documents' | 'keys' | 'clothing' | 'bottle' | 'bag' | 'other';

export type PostKind = 'lost' | 'found';

export type PostStatus = 'open' | 'matched' | 'claimed' | 'returned' | 'closed';

export interface CampusLocation {
  id: string;
  /** Display name, e.g. "Library 3F Study Area". */
  name: string;
  building: string;
  /** Illustrative coordinates, used only for relative distance. */
  lat: number;
  lng: number;
}

/** Everything that may be shown in lists, detail pages and match explanations. */
export interface PublicItemInfo {
  category: ItemCategory;
  title: string;
  description: string;
  color: string;
  brand?: string;
  /** Structured attribute tags, e.g. ["folding", "black", "sticker"]. */
  attributes: string[];
  locationId: string;
  /** Loss / found time as a Unix timestamp in milliseconds. */
  eventTime: number;
  /** Emoji used as the placeholder picture. */
  photoEmoji: string;
}

/** Finder-supplied secret detail. Never rendered before verification passes. */
export interface HiddenVerification {
  hiddenDetail: string;
  /** Question derived from the hidden detail; the only part shown in the claim dialog. */
  question: string;
  /** Accepted answers, compared after normalization. */
  acceptedAnswers: string[];
}

export interface Post {
  id: string;
  kind: PostKind;
  publicInfo: PublicItemInfo;
  /** Found posts only. */
  verification?: HiddenVerification;
  /** Handover place / contact. Never rendered before verification passes. */
  handoverInfo?: string;
  status: PostStatus;
  /** Creation time as a Unix timestamp in milliseconds. */
  createdAt: number;
  isDemo: boolean;
  /** Set when a claim passed verification (Unix timestamp in milliseconds). */
  verifiedAt?: number;
}

/** A post with all hidden fields removed at the type level. */
export type PublicPost = Omit<Post, 'verification' | 'handoverInfo' | 'verifiedAt'>;

export type MatchLevel = 'high' | 'medium' | 'low';

export type ScoreFactorKey = 'category' | 'location' | 'time' | 'attributes' | 'uniqueMark';

export interface ScoreFactor {
  factor: ScoreFactorKey;
  points: number;
  maxPoints: number;
  /** Plain-English explanation of the points awarded. */
  reason: string;
}

/** A ceiling applied to the total score because of a disqualifying signal. */
export interface MatchCap {
  limit: number;
  cause: 'category' | 'time';
}

export interface MatchResult {
  /** Final score, 0-100, after caps. */
  total: number;
  level: MatchLevel;
  breakdown: ScoreFactor[];
  /** Caps that were triggered. When non-empty, `total` may be lower than the factor sum. */
  caps: MatchCap[];
}

/** Reference data the engine needs but must not fetch itself (keeps the engine pure). */
export interface MatchContext {
  locations: Readonly<Record<string, CampusLocation>>;
}
