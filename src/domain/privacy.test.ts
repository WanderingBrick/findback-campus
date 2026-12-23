import { describe, expect, expectTypeOf, it } from 'vitest';
import { makeFound, makeLost } from './__fixtures__/posts';
import { toPublicPost } from './privacy';
import type { Post, PublicPost } from './types';

describe('toPublicPost', () => {
  const found: Post = makeFound(
    {},
    {
      verification: {
        hiddenDetail: 'white cat sticker on handle',
        question: 'What animal is on the sticker on the handle?',
        acceptedAnswers: ['cat', 'kitty'],
      },
      handoverInfo: 'Library service desk, ask for Dana',
    },
  );

  it('keeps public fields', () => {
    const view = toPublicPost(found);
    expect(view.id).toBe(found.id);
    expect(view.kind).toBe('found');
    expect(view.publicInfo).toEqual(found.publicInfo);
    expect(view.status).toBe('open');
    expect(view.createdAt).toBe(found.createdAt);
    expect(view.isDemo).toBe(true);
  });

  it('removes verification and handover data', () => {
    const view = toPublicPost(found);
    expect(Object.keys(view).sort()).toEqual([
      'createdAt',
      'id',
      'isDemo',
      'kind',
      'publicInfo',
      'status',
    ]);
    const serialized = JSON.stringify(view);
    expect(serialized).not.toContain('white cat sticker');
    expect(serialized).not.toContain('kitty');
    expect(serialized).not.toContain('Dana');
  });

  it('does not copy unexpected runtime properties', () => {
    const polluted = { ...found, secretNote: 'leak' } as Post;
    expect(JSON.stringify(toPublicPost(polluted))).not.toContain('leak');
  });

  it('works for lost posts that carry no hidden data', () => {
    const view = toPublicPost(makeLost());
    expect(view.kind).toBe('lost');
  });

  it('is enforced by the type system', () => {
    expectTypeOf<PublicPost>().not.toHaveProperty('verification');
    expectTypeOf<PublicPost>().not.toHaveProperty('handoverInfo');
    const view = toPublicPost(found);
    // @ts-expect-error hidden verification data is not part of PublicPost
    void view.verification;
    // @ts-expect-error handover info is not part of PublicPost
    void view.handoverInfo;
    expect(true).toBe(true);
  });
});
