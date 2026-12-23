import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createDemoPosts } from '../data/demoPosts';
import { DEFAULT_FEED_FILTERS, type FeedFilters, type TimeRangeFilter } from '../domain/search';
import {
  applyEvents,
  claimVerifiedPost,
  transition,
  type PostEvent,
  type TransitionError,
} from '../domain/stateMachine';
import type { ItemCategory, Post, PostKind } from '../domain/types';

export type StoreActionResult = { ok: true } | { ok: false; error: TransitionError };

interface PostStoreState {
  posts: Post[];
  filters: FeedFilters;
  addPost: (post: Post) => void;
  /**
   * Called strictly after hidden-detail verification succeeds.
   * Advances found post via open -> matched -> claimed (never jumping open -> claimed),
   * and optionally steps a linked open/matched lost post through the same legal path.
   */
  completeVerifiedClaim: (
    foundPostId: string,
    now: number,
    linkedLostPostId?: string,
  ) => StoreActionResult;
  /** Explicit state-machine transition (e.g. claimed -> returned, open/matched -> closed). */
  applyPostEvent: (postId: string, event: PostEvent) => StoreActionResult;
  setKind: (kind: PostKind) => void;
  setCategory: (category: ItemCategory | 'all') => void;
  setLocationId: (locationId: string | 'all') => void;
  setTimeRange: (timeRange: TimeRangeFilter) => void;
  setQuery: (query: string) => void;
  resetFilters: () => void;
  resetDemoData: () => void;
}

export const usePostStore = create<PostStoreState>()(
  persist(
    (set, get) => ({
      posts: createDemoPosts(Date.now()),
      filters: DEFAULT_FEED_FILTERS,
      addPost: (post) =>
        set((state) => ({
          posts: [post, ...state.posts],
        })),
      completeVerifiedClaim: (foundPostId, now, linkedLostPostId) => {
        const currentPosts = get().posts;
        const target = currentPosts.find((p) => p.id === foundPostId);
        if (!target) {
          return {
            ok: false,
            error: { code: 'not_claimable', message: 'Post not found.' },
          };
        }

        const claimed = claimVerifiedPost(target, now);
        if (!claimed.ok) return claimed;

        const updatedPosts = currentPosts.map((post) => {
          if (post.id === foundPostId) return claimed.post;

          if (
            linkedLostPostId &&
            post.id === linkedLostPostId &&
            post.kind === 'lost' &&
            (post.status === 'open' || post.status === 'matched')
          ) {
            const events: PostEvent[] =
              post.status === 'open' ? ['confirmMatch', 'verifyClaim'] : ['verifyClaim'];
            const stepped = applyEvents(post.status, events);
            if (stepped.ok) {
              return { ...post, status: stepped.status, verifiedAt: now };
            }
          }
          return post;
        });

        set({ posts: updatedPosts });
        return { ok: true };
      },
      applyPostEvent: (postId, event) => {
        const currentPosts = get().posts;
        const target = currentPosts.find((p) => p.id === postId);
        if (!target) {
          return {
            ok: false,
            error: { code: 'invalid_transition', message: 'Post not found.' },
          };
        }

        const next = transition(target.status, event);
        if (!next.ok) return next;

        set({
          posts: currentPosts.map((p) => (p.id === postId ? { ...p, status: next.status } : p)),
        });
        return { ok: true };
      },
      setKind: (kind) => set((state) => ({ filters: { ...state.filters, kind } })),
      setCategory: (category) => set((state) => ({ filters: { ...state.filters, category } })),
      setLocationId: (locationId) =>
        set((state) => ({ filters: { ...state.filters, locationId } })),
      setTimeRange: (timeRange) => set((state) => ({ filters: { ...state.filters, timeRange } })),
      setQuery: (query) => set((state) => ({ filters: { ...state.filters, query } })),
      resetFilters: () =>
        set((state) => ({
          filters: { ...DEFAULT_FEED_FILTERS, kind: state.filters.kind },
        })),
      resetDemoData: () =>
        set({
          posts: createDemoPosts(Date.now()),
          filters: DEFAULT_FEED_FILTERS,
        }),
    }),
    {
      name: 'findback-campus-posts',
      version: 1,
      partialize: (state) => ({ posts: state.posts }),
    },
  ),
);
