import { create } from 'zustand'

type PracticeAttemptState = {
  activeAttemptId: string | null
  signOutRequested: boolean
  setActiveAttemptId: (attemptId: string | null) => void
  requestSignOut: () => void
  cancelSignOut: () => void
}

export const usePracticeAttemptStore = create<PracticeAttemptState>((set) => ({
  activeAttemptId: null,
  signOutRequested: false,
  setActiveAttemptId: (activeAttemptId) =>
    set({
      activeAttemptId,
      ...(activeAttemptId ? {} : { signOutRequested: false }),
    }),
  requestSignOut: () => set({ signOutRequested: true }),
  cancelSignOut: () => set({ signOutRequested: false }),
}))
