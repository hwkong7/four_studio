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

export async function googleLoginUrl() {
  return (await api.get<{ url: string }>('auth/google')).data.url
}

export async function googleLogin(code: string, codeVerifier: string) {
  const { data } = await api.post<Tokens>('auth/google', { code, codeVerifier })
  useAuthStore.getState().setTokens(data)
}

export async function signup(request: AuthRequest & { nickname: string }) {
  return (await api.post<SignupResponse>('auth/signup', request)).data
}

export type MailKind = 'signup' | 'password'

export async function sendMail(kind: MailKind, email: string) {
  await api.post(kind === 'signup' ? 'auth/resend' : 'auth/forgot-password', { email })
}

// 재설정 메일의 링크로 받은 토큰은 이 요청에만 쓰고 저장하지 않는다.
export async function resetPassword(token: string, password: string) {
  const headers = { Authorization: 'Bearer ' + token }
  await api.put('auth/password', { password }, { headers })
  await api.post('auth/logout', null, { headers }).catch(() => undefined)
}

export async function logout() {
  // 서버 응답과 상관없이 이 브라우저에서는 바로 로그아웃한다.
  const request = memberApi.post('auth/logout').catch(() => undefined)
  await Promise.resolve() // 토큰이 요청에 실린 뒤에 지운다.
  useAuthStore.getState().clear()
  await request
}
