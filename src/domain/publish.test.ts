import { describe, expect, it } from 'vitest';
import {
  MAX_ATTRIBUTE_TAGS,
  buildPostFromDraft,
  buildPreviewPost,
  normalizeAttributeTag,
  parseAcceptedAnswers,
  validatePublishDraft,
  type PublishDraft,
} from './publish';

const NOW = Date.UTC(2026, 11, 23, 12, 0, 0);
const VALID_LOCATIONS = new Set(['lib-3f', 'lib-desk', 'eng-204']);

function makeValidLostDraft(overrides: Partial<PublishDraft> = {}): PublishDraft {
  return {
    kind: 'lost',
    category: 'umbrella',
    title: 'Black folding umbrella',
    description: 'Left beside the library third floor window carrel last night.',
    color: 'black',
    brand: 'Muji',
    attributes: ['folding', 'black', 'sticker'],
    locationId: 'lib-3f',
    eventTime: NOW - 3_600_000,
    photoEmoji: '☂️',
    hiddenDetail: '',
    question: '',
    acceptedAnswersInput: '',
    handoverInfo: '',
    ...overrides,
  };
}

function makeValidFoundDraft(overrides: Partial<PublishDraft> = {}): PublishDraft {
  return makeValidLostDraft({
    kind: 'found',
    locationId: 'lib-desk',
    hiddenDetail: 'white cat sticker on handle',
    question: 'What animal is on the sticker on the handle?',
    acceptedAnswersInput: 'cat, kitty',
    handoverInfo: 'Library 1F Service Desk, Locker #12',
    ...overrides,
  });
}

describe('normalizeAttributeTag & parseAcceptedAnswers', () => {
  it('normalizes tags to trimmed lowercase with single spaces', () => {
    expect(normalizeAttributeTag('  Matte   Black  ')).toBe('matte black');
    expect(normalizeAttributeTag('   ')).toBe('');
  });

  it('parses comma- and newline-separated answers and deduplicates case-insensitively', () => {
    expect(parseAcceptedAnswers('cat, Kitty, CAT\n  white   cat ')).toEqual([
      'cat',
      'Kitty',
      'white cat',
    ]);
    expect(parseAcceptedAnswers(' , , \n ')).toEqual([]);
  });
});

describe('validatePublishDraft', () => {
  it('accepts valid lost and found drafts', () => {
    expect(validatePublishDraft(makeValidLostDraft(), VALID_LOCATIONS, NOW)).toEqual({
      valid: true,
      errors: {},
    });
    expect(validatePublishDraft(makeValidFoundDraft(), VALID_LOCATIONS, NOW)).toEqual({
      valid: true,
      errors: {},
    });
  });

  it('ignores hidden-field requirements when kind is lost', () => {
    const result = validatePublishDraft(makeValidLostDraft(), VALID_LOCATIONS, NOW);
    expect(result.valid).toBe(true);
    expect(result.errors.hiddenDetail).toBeUndefined();
    expect(result.errors.question).toBeUndefined();
    expect(result.errors.acceptedAnswersInput).toBeUndefined();
    expect(result.errors.handoverInfo).toBeUndefined();
  });

  it('validates all public fields for empty, too-short, too-long, and invalid values', () => {
    const empty = validatePublishDraft(
      makeValidLostDraft({
        title: '',
        description: '',
        color: '',
        attributes: [],
        locationId: '',
        eventTime: null,
      }),
      VALID_LOCATIONS,
      NOW,
    );
    expect(empty.valid).toBe(false);
    expect(empty.errors.title).toContain('Enter a short title');
    expect(empty.errors.description).toContain('brief public description');
    expect(empty.errors.color).toContain('primary color');
    expect(empty.errors.attributes).toContain('at least 1');
    expect(empty.errors.locationId).toContain('valid campus location');
    expect(empty.errors.eventTime).toContain('Choose when');

    const tooShort = validatePublishDraft(
      makeValidLostDraft({
        title: 'ab',
        description: 'short',
        color: 'x',
        attributes: ['a'],
        locationId: 'unknown',
        eventTime: NOW + 10 * 60_000,
      }),
      VALID_LOCATIONS,
      NOW,
    );
    expect(tooShort.errors.title).toContain('at least 3');
    expect(tooShort.errors.description).toContain('at least 10');
    expect(tooShort.errors.color).toContain('at least 2');
    expect(tooShort.errors.attributes).toContain('between 2 and 30');
    expect(tooShort.errors.locationId).toContain('valid campus location');
    expect(tooShort.errors.eventTime).toContain('in the future');

    const tooLong = validatePublishDraft(
      makeValidLostDraft({
        title: 'a'.repeat(101),
        description: 'a'.repeat(501),
        color: 'a'.repeat(41),
        brand: 'b'.repeat(51),
        attributes: Array.from({ length: MAX_ATTRIBUTE_TAGS + 1 }, (_, i) => `tag-${i}`),
      }),
      VALID_LOCATIONS,
      NOW,
    );
    expect(tooLong.errors.title).toContain('100');
    expect(tooLong.errors.description).toContain('500');
    expect(tooLong.errors.color).toContain('40');
    expect(tooLong.errors.brand).toContain('50');
    expect(tooLong.errors.attributes).toContain(String(MAX_ATTRIBUTE_TAGS));
  });

  it('validates all found-only hidden verification and handover fields', () => {
    const emptyFound = validatePublishDraft(
      makeValidFoundDraft({
        hiddenDetail: '',
        question: '',
        acceptedAnswersInput: '',
        handoverInfo: '',
      }),
      VALID_LOCATIONS,
      NOW,
    );
    expect(emptyFound.valid).toBe(false);
    expect(emptyFound.errors.hiddenDetail).toBeDefined();
    expect(emptyFound.errors.question).toBeDefined();
    expect(emptyFound.errors.acceptedAnswersInput).toBeDefined();
    expect(emptyFound.errors.handoverInfo).toBeDefined();

    const shortFound = validatePublishDraft(
      makeValidFoundDraft({
        hiddenDetail: 'cat',
        question: 'Animal?',
        handoverInfo: 'Desk',
      }),
      VALID_LOCATIONS,
      NOW,
    );
    expect(shortFound.errors.hiddenDetail).toContain('at least 5');
    expect(shortFound.errors.question).toContain('at least 8');
    expect(shortFound.errors.handoverInfo).toContain('at least 5');

    const longFound = validatePublishDraft(
      makeValidFoundDraft({
        hiddenDetail: 'h'.repeat(241),
        question: 'q'.repeat(181),
        acceptedAnswersInput: 'a'.repeat(61),
        handoverInfo: 'x'.repeat(241),
      }),
      VALID_LOCATIONS,
      NOW,
    );
    expect(longFound.errors.hiddenDetail).toContain('240');
    expect(longFound.errors.question).toContain('180');
    expect(longFound.errors.acceptedAnswersInput).toContain('60');
    expect(longFound.errors.handoverInfo).toContain('240');
  });
});

describe('buildPreviewPost & buildPostFromDraft (privacy isolation)', () => {
  it('excludes all hidden verification and handover fields from live preview', () => {
    const foundDraft = makeValidFoundDraft();
    const preview = buildPreviewPost(
      {
        kind: foundDraft.kind,
        category: foundDraft.category,
        title: foundDraft.title,
        description: foundDraft.description,
        color: foundDraft.color,
        brand: foundDraft.brand,
        attributes: foundDraft.attributes,
        locationId: foundDraft.locationId,
        eventTime: foundDraft.eventTime,
        photoEmoji: foundDraft.photoEmoji,
      },
      NOW,
      'Untitled item',
      'Description preview',
    );

    expect(Object.keys(preview).sort()).toEqual([
      'createdAt',
      'id',
      'isDemo',
      'kind',
      'publicInfo',
      'status',
    ]);
    const serialized = JSON.stringify(preview);
    expect(serialized).not.toContain('white cat sticker');
    expect(serialized).not.toContain('kitty');
    expect(serialized).not.toContain('Locker #12');
    expect(preview.isDemo).toBe(false);
  });

  it('uses fallback preview strings when title/description/brand/time are blank', () => {
    const preview = buildPreviewPost(
      {
        kind: 'lost',
        category: 'keys',
        title: '   ',
        description: '',
        color: '',
        brand: '   ',
        attributes: ['Silver', 'silver', ''],
        locationId: 'lib-3f',
        eventTime: null,
        photoEmoji: '🔑',
      },
      NOW,
      'Untitled item',
      'Your description appears here.',
    );

    expect(preview.publicInfo.title).toBe('Untitled item');
    expect(preview.publicInfo.description).toBe('Your description appears here.');
    expect(preview.publicInfo.brand).toBeUndefined();
    expect(preview.publicInfo.attributes).toEqual(['silver']);
    expect(preview.publicInfo.eventTime).toBe(NOW);
  });

  it('drops stale private fields when building a lost post and keeps them on found posts', () => {
    const switchedToLost = buildPostFromDraft(
      makeValidFoundDraft({ kind: 'lost', brand: '   ', eventTime: null }),
      'post-lost-1',
      NOW,
    );
    expect(switchedToLost.verification).toBeUndefined();
    expect(switchedToLost.handoverInfo).toBeUndefined();
    expect(switchedToLost.publicInfo.brand).toBeUndefined();
    expect(switchedToLost.publicInfo.eventTime).toBe(NOW);
    expect(switchedToLost.isDemo).toBe(false);
    expect(switchedToLost.status).toBe('open');

    const foundPost = buildPostFromDraft(makeValidFoundDraft(), 'post-found-1', NOW);
    expect(foundPost.verification).toEqual({
      hiddenDetail: 'white cat sticker on handle',
      question: 'What animal is on the sticker on the handle?',
      acceptedAnswers: ['cat', 'kitty'],
    });
    expect(foundPost.handoverInfo).toBe('Library 1F Service Desk, Locker #12');
    expect(foundPost.isDemo).toBe(false);
  });
});
