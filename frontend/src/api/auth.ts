import { useAuthStore } from '../store/auth'
import type { Tokens } from '../store/auth'
import { api, memberApi } from './client'

export interface AuthRequest {
  email: string
  password: string
}

interface SignupResponse {
  email: string
  requiresEmailConfirmation: boolean
}

export async function login(request: AuthRequest) {
  const { data } = await api.post<Tokens>('auth/login', request)
  useAuthStore.getState().setTokens(data)
}

export async function signup(request: AuthRequest) {
  return (await api.post<SignupResponse>('auth/signup', request)).data
}

export async function logout() {
  // 서버 응답과 상관없이 이 브라우저에서는 바로 로그아웃한다.
  const request = memberApi.post('auth/logout').catch(() => undefined)
  await Promise.resolve() // 토큰이 요청에 실린 뒤에 지운다.
  useAuthStore.getState().clear()
  await request
}
