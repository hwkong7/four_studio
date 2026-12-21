// 확인 창 상태. askConfirm()을 부르면 창이 뜨고, 사용자가 고른 결과를 Promise로 돌려준다.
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
    // 이미 열린 창이 있으면 '취소'로 닫고 새 창을 띄운다.
    get().answer?.(false)
    set({ ask, answer: resolve })
  }),
  close: (ok) => {
    get().answer?.(ok)
    set({ ask: null, answer: null })
  },
}))

export const askConfirm = (ask: Ask) => useConfirmStore.getState().open(ask)
