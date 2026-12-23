/**
 * Pure validation and record builders for publishing Lost & Found reports.
 *
 * Privacy isolation:
 * - `buildPreviewPost` only reads public fields and returns `PublicPost`, making it
 *   structurally impossible for hidden verification or handover text to enter the live preview.
 * - `buildPostFromDraft` attaches `verification` and `handoverInfo` exclusively when
 *   `draft.kind === 'found'`; switching to `lost` discards any previously typed private fields.
 */

import type { ItemCategory, Post, PostKind, PublicPost } from './types';

export interface PublishDraft {
  kind: PostKind;
  category: ItemCategory;
  title: string;
  description: string;
  color: string;
  brand: string;
  attributes: string[];
  locationId: string;
  /** Event time as Unix timestamp in milliseconds, or null when unset/invalid. */
  eventTime: number | null;
  photoEmoji: string;
  // Found-only private fields (ignored when kind === 'lost' and never read by buildPreviewPost)
  hiddenDetail: string;
  question: string;
  acceptedAnswersInput: string;
  handoverInfo: string;
}

export type PublishFieldKey =
  | 'title'
  | 'description'
  | 'color'
  | 'brand'
  | 'attributes'
  | 'locationId'
  | 'eventTime'
  | 'hiddenDetail'
  | 'question'
  | 'acceptedAnswersInput'
  | 'handoverInfo';

export type PublishErrors = Partial<Record<PublishFieldKey, string>>;

export interface PublishValidationResult {
  valid: boolean;
  errors: PublishErrors;
}

export const FUTURE_TIME_TOLERANCE_MS = 5 * 60_000;
export const MAX_ATTRIBUTE_TAGS = 10;

/** Normalize a single attribute tag (trimmed, lowercase, single spaces). */
export function normalizeAttributeTag(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Parse comma- or newline-separated accepted answers into a deduplicated list. */
export function parseAcceptedAnswers(raw: string): string[] {
  const seen = new Set<string>();
  const answers: string[] = [];
  for (const part of raw.split(/[,\n]+/)) {
    const trimmed = part.trim().replace(/\s+/g, ' ');
    if (trimmed.length === 0) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      answers.push(trimmed);
    }
  }
  return answers;
}

/** Validate all draft fields against structured and privacy rules. */
export function validatePublishDraft(
  draft: PublishDraft,
  validLocationIds: ReadonlySet<string>,
  now: number,
): PublishValidationResult {
  const errors: PublishErrors = {};

  const title = draft.title.trim();
  if (title.length === 0) {
    errors.title = 'Enter a short title describing the item.';
  } else if (title.length < 3) {
    errors.title = 'Title must be at least 3 characters.';
  } else if (title.length > 100) {
    errors.title = 'Title must be 100 characters or fewer.';
  }

  const description = draft.description.trim();
  if (description.length === 0) {
    errors.description = 'Add a brief public description of the item.';
  } else if (description.length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  } else if (description.length > 500) {
    errors.description = 'Description must be 500 characters or fewer.';
  }

  const color = draft.color.trim();
  if (color.length === 0) {
    errors.color = 'Enter the primary color of the item.';
  } else if (color.length < 2) {
    errors.color = 'Color must be at least 2 characters.';
  } else if (color.length > 40) {
    errors.color = 'Color must be 40 characters or fewer.';
  }

  const brand = draft.brand.trim();
  if (brand.length > 50) {
    errors.brand = 'Brand must be 50 characters or fewer.';
  }

  const cleanTags = draft.attributes.map(normalizeAttributeTag).filter((tag) => tag.length > 0);
  if (cleanTags.length === 0) {
    errors.attributes = 'Select or add at least 1 attribute tag to enable matching.';
  } else if (cleanTags.length > MAX_ATTRIBUTE_TAGS) {
    errors.attributes = `Keep attribute tags to ${MAX_ATTRIBUTE_TAGS} or fewer.`;
  } else if (cleanTags.some((tag) => tag.length < 2 || tag.length > 30)) {
    errors.attributes = 'Each attribute tag must be between 2 and 30 characters.';
  }

  if (draft.locationId.trim().length === 0 || !validLocationIds.has(draft.locationId)) {
    errors.locationId = 'Select a valid campus location.';
  }

  if (draft.eventTime === null || !Number.isFinite(draft.eventTime)) {
    errors.eventTime = 'Choose when the item was lost or found.';
  } else if (draft.eventTime > now + FUTURE_TIME_TOLERANCE_MS) {
    errors.eventTime = 'Time cannot be in the future.';
  }

  if (draft.kind === 'found') {
    const hiddenDetail = draft.hiddenDetail.trim();
    if (hiddenDetail.length === 0) {
      errors.hiddenDetail = 'Record a private detail only the true owner would know.';
    } else if (hiddenDetail.length < 5) {
      errors.hiddenDetail = 'Hidden detail must be at least 5 characters.';
    } else if (hiddenDetail.length > 240) {
      errors.hiddenDetail = 'Hidden detail must be 240 characters or fewer.';
    }

    const question = draft.question.trim();
    if (question.length === 0) {
      errors.question = 'Write a verification question based on the hidden detail.';
    } else if (question.length < 8) {
      errors.question = 'Verification question must be at least 8 characters.';
    } else if (question.length > 180) {
      errors.question = 'Verification question must be 180 characters or fewer.';
    }

    const answers = parseAcceptedAnswers(draft.acceptedAnswersInput);
    if (answers.length === 0) {
      errors.acceptedAnswersInput = 'Provide at least 1 accepted answer (comma-separated).';
    } else if (answers.some((answer) => answer.length > 60)) {
      errors.acceptedAnswersInput = 'Each accepted answer must be 60 characters or fewer.';
    }

    const handoverInfo = draft.handoverInfo.trim();
    if (handoverInfo.length === 0) {
      errors.handoverInfo = 'Provide handover location or pickup instructions.';
    } else if (handoverInfo.length < 5) {
      errors.handoverInfo = 'Handover details must be at least 5 characters.';
    } else if (handoverInfo.length > 240) {
      errors.handoverInfo = 'Handover details must be 240 characters or fewer.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Construct a strictly public preview card record from a draft.
 * Private fields (`hiddenDetail`, `question`, `acceptedAnswersInput`, `handoverInfo`)
 * are intentionally never referenced here.
 */
export function buildPreviewPost(
  draft: Omit<PublishDraft, 'hiddenDetail' | 'question' | 'acceptedAnswersInput' | 'handoverInfo'>,
  now: number,
  fallbackTitle: string,
  fallbackDescription: string,
): PublicPost {
  const brand = draft.brand.trim();
  const attributes = [
    ...new Set(draft.attributes.map(normalizeAttributeTag).filter((tag) => tag.length > 0)),
  ];

  return {
    id: 'preview-draft',
    kind: draft.kind,
    publicInfo: {
      category: draft.category,
      title: draft.title.trim() || fallbackTitle,
      description: draft.description.trim() || fallbackDescription,
      color: draft.color.trim(),
      ...(brand.length > 0 ? { brand } : {}),
      attributes,
      locationId: draft.locationId,
      eventTime: draft.eventTime ?? now,
      photoEmoji: draft.photoEmoji,
    },
    status: 'open',
    createdAt: now,
    isDemo: false,
  };
}

/**
 * Build a validated `Post` record from a publish draft.
 * Lost posts never carry `verification` or `handoverInfo`, even if the user switched from Found.
 */
export function buildPostFromDraft(draft: PublishDraft, id: string, now: number): Post {
  const brand = draft.brand.trim();
  const attributes = [
    ...new Set(draft.attributes.map(normalizeAttributeTag).filter((tag) => tag.length > 0)),
  ];

  const base: Post = {
    id,
    kind: draft.kind,
    publicInfo: {
      category: draft.category,
      title: draft.title.trim(),
      description: draft.description.trim(),
      color: draft.color.trim(),
      ...(brand.length > 0 ? { brand } : {}),
      attributes,
      locationId: draft.locationId,
      eventTime: draft.eventTime ?? now,
      photoEmoji: draft.photoEmoji,
    },
    status: 'open',
    createdAt: now,
    isDemo: false,
  };

  if (draft.kind === 'found') {
    return {
      ...base,
      verification: {
        hiddenDetail: draft.hiddenDetail.trim(),
        question: draft.question.trim(),
        acceptedAnswers: parseAcceptedAnswers(draft.acceptedAnswersInput),
      },
      handoverInfo: draft.handoverInfo.trim(),
    };
  }

  return base;
}
