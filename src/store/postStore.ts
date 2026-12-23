import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createDemoPosts } from '../data/demoPosts';
import { DEFAULT_FEED_FILTERS, type FeedFilters, type TimeRangeFilter } from '../domain/search';
import type { ItemCategory, Post, PostKind } from '../domain/types';

interface PostStoreState {
  posts: Post[];
  filters: FeedFilters;
  addPost: (post: Post) => void;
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
    (set) => ({
      posts: createDemoPosts(Date.now()),
      filters: DEFAULT_FEED_FILTERS,
      addPost: (post) =>
        set((state) => ({
          posts: [post, ...state.posts],
        })),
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
