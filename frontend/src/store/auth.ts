import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export interface Tokens {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type: string
}

interface AuthState {
  tokens: Tokens | null
  setTokens: (tokens: Tokens) => void
  clear: () => void
}

// 탭을 닫으면 사라지는 sessionStorage에만 토큰을 둔다.
export const useAuthStore = create<AuthState>()(persist((set) => ({
  tokens: null,
  setTokens: (tokens) => set({ tokens }),
  clear: () => set({ tokens: null }),
}), { name: 'four-studio-auth', storage: createJSONStorage(() => sessionStorage) }))
