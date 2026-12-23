import type { Post, PublicPost } from './types';

/**
 * Strip hidden fields from a post. Fields are copied explicitly (not spread) so that even
 * unexpected runtime properties can never leak into list, detail or match views.
 */
export function toPublicPost(post: Post): PublicPost {
  return {
    id: post.id,
    kind: post.kind,
    publicInfo: post.publicInfo,
    status: post.status,
    createdAt: post.createdAt,
    isDemo: post.isDemo,
  };
}
