import { create } from 'zustand'

interface StudioState {
  frameId: string | null
  selectFrame: (frameId: string) => void
}

export const useStudioStore = create<StudioState>((set) => ({
  frameId: null,
  selectFrame: (frameId) => set({ frameId }),
}))
