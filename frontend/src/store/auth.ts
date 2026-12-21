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

// 화면에 보여줄 이름. 토큰 안의 닉네임을 쓰고, 없으면 구글 이름이나 이메일 앞부분을 쓴다.
export function useDisplayName() {
  const token = useAuthStore((state) => state.tokens?.access_token)
  if (!token) return ''
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(part), (char) => char.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder().decode(bytes)) as { email?: string; user_metadata?: Record<string, unknown> }
    const meta = claims.user_metadata ?? {}
    const name = [meta.nickname, meta.full_name, meta.name].find((value) => typeof value === 'string' && value.trim())
    return (name as string | undefined)?.trim() ?? claims.email?.split('@')[0] ?? ''
  } catch {
    return ''
  }
}
