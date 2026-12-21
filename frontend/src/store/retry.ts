// '다시 시도' 버튼의 진행 상태 (시도 중 → 성공하면 닫힘, 실패하면 실패 안내)
import { create } from 'zustand'

const minWait = 800

interface Result { isError: boolean }
type Action = () => Promise<Result | Result[]>

interface RetryState {
  state: 'idle' | 'trying' | 'failed'
  action: Action | null
  retry: (action: Action) => Promise<void>
  close: () => void
}

// 다시 불러오는 동안 오류 화면이 로딩 화면으로 바뀌므로, 안내 창의 상태는 화면 밖에 둔다.
export const useRetryStore = create<RetryState>((set, get) => ({
  state: 'idle',
  action: null,
  retry: async (action) => {
    set({ state: 'trying', action })
    // 너무 빨리 끝나면 창이 깜빡이기만 하므로 잠깐은 보여준다.
    const [result] = await Promise.all([action(), new Promise((resolve) => setTimeout(resolve, minWait))])
    if (get().state === 'trying' && get().action === action) set({ state: [result].flat().some(({ isError }) => isError) ? 'failed' : 'idle' })
  },
  close: () => set({ state: 'idle', action: null }),
}))
