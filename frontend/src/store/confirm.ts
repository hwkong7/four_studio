import { create } from 'zustand'

interface Ask { title: string; message: string; ok: string; danger?: boolean }

interface ConfirmState {
  ask: Ask | null
  answer: ((ok: boolean) => void) | null
  open: (ask: Ask) => Promise<boolean>
  close: (ok: boolean) => void
}

// 브라우저 기본 확인창 대신 사이트 모양의 확인 창을 띄운다.
export const useConfirmStore = create<ConfirmState>((set, get) => ({
  ask: null,
  answer: null,
  open: (ask) => new Promise((resolve) => {
    get().answer?.(false)
    set({ ask, answer: resolve })
  }),
  close: (ok) => {
    get().answer?.(ok)
    set({ ask: null, answer: null })
  },
}))

export const askConfirm = (ask: Ask) => useConfirmStore.getState().open(ask)
