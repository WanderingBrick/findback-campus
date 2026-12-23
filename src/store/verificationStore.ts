import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  INITIAL_ATTEMPT_STATE,
  refreshAttemptState,
  type AttemptState,
} from '../domain/verification';

interface VerificationStoreState {
  /** Persisted per-post failure counts and lockout expiry timestamps (ms). */
  attemptsByPostId: Record<string, AttemptState>;
  /** Post IDs whose handover details were verified in this browser. */
  verifiedPostIds: Record<string, number>;
  getAttemptState: (postId: string, now: number) => AttemptState;
  setAttemptState: (postId: string, state: AttemptState) => void;
  markVerified: (postId: string, verifiedAt: number) => void;
  clearVerificationState: () => void;
}

export const useVerificationStore = create<VerificationStoreState>()(
  persist(
    (set, get) => ({
      attemptsByPostId: {},
      verifiedPostIds: {},
      getAttemptState: (postId, now) => {
        const stored = get().attemptsByPostId[postId] ?? INITIAL_ATTEMPT_STATE;
        return refreshAttemptState(stored, now);
      },
      setAttemptState: (postId, nextState) =>
        set((state) => ({
          attemptsByPostId: {
            ...state.attemptsByPostId,
            [postId]: nextState,
          },
        })),
      markVerified: (postId, verifiedAt) =>
        set((state) => ({
          attemptsByPostId: {
            ...state.attemptsByPostId,
            [postId]: INITIAL_ATTEMPT_STATE,
          },
          verifiedPostIds: {
            ...state.verifiedPostIds,
            [postId]: verifiedAt,
          },
        })),
      clearVerificationState: () => set({ attemptsByPostId: {}, verifiedPostIds: {} }),
    }),
    {
      name: 'findback-campus-verification',
      version: 1,
    },
  ),
);
