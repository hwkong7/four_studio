// 로그인·회원가입 API. 받은 토큰은 store/auth.ts에 저장한다.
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

// 이메일 로그인. 성공하면 토큰을 저장해 바로 로그인 상태가 된다.
export async function login(request: AuthRequest) {
  const { data } = await api.post<Tokens>('auth/login', request)
  useAuthStore.getState().setTokens(data)
}

// 구글 로그인 페이지 주소를 서버에서 받는다.
export async function googleLoginUrl() {
  return (await api.get<{ url: string }>('auth/google')).data.url
}

// 구글에서 돌아온 뒤, 받은 코드와 처음에 만든 code_verifier로 토큰을 받는다(PKCE).
export async function googleLogin(code: string, codeVerifier: string) {
  const { data } = await api.post<Tokens>('auth/google', { code, codeVerifier })
  useAuthStore.getState().setTokens(data)
}

// 회원가입. 메일 인증이 필요한지 여부를 돌려준다.
export async function signup(request: AuthRequest & { nickname: string }) {
  return (await api.post<SignupResponse>('auth/signup', request)).data
}

export type MailKind = 'signup' | 'password'

// 가입 확인 메일 재전송 또는 비밀번호 재설정 메일 발송
export async function sendMail(kind: MailKind, email: string) {
  await api.post(kind === 'signup' ? 'auth/resend' : 'auth/forgot-password', { email })
}

// 재설정 메일의 링크로 받은 토큰은 이 요청에만 쓰고 저장하지 않는다.
export async function resetPassword(token: string, password: string) {
  const headers = { Authorization: 'Bearer ' + token }
  await api.put('auth/password', { password }, { headers })
  await api.post('auth/logout', null, { headers }).catch(() => undefined)
}

// 로그아웃
export async function logout() {
  // 서버 응답과 상관없이 이 브라우저에서는 바로 로그아웃한다.
  const request = memberApi.post('auth/logout').catch(() => undefined)
  await Promise.resolve() // 토큰이 요청에 실린 뒤에 지운다.
  useAuthStore.getState().clear()
  await request
}
