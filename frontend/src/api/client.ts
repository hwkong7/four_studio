import axios from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '../store/auth'
import type { Tokens } from '../store/auth'

const localUrl = import.meta.env.DEV ? window.location.origin : 'http://localhost:8080'
export const backendUrl = new URL(import.meta.env.VITE_API_BASE_URL || localUrl)
const options = { baseURL: new URL('/api/v1/', backendUrl).href, timeout: 60_000 }

// 공개 API용. 토큰이 만료돼도 프레임 조회에 영향을 주지 않도록 토큰을 붙이지 않는다.
export const api = axios.create(options)

// 회원 전용 API용. 토큰을 붙이고, 만료되면 한 번 갱신해 다시 요청한다.
export const memberApi = axios.create(options)

let refreshing: Promise<string> | null = null

function refreshAccessToken() {
  // 여러 요청이 동시에 만료돼도 갱신은 한 번만 한다.
  refreshing ??= (async () => {
    const { tokens } = useAuthStore.getState()
    if (!tokens) throw new Error('로그인이 필요해요.')
    const { data } = await api.post<Tokens>('auth/refresh', { refreshToken: tokens.refresh_token })
    // 갱신하는 사이 로그아웃했다면 되살리지 않는다.
    if (useAuthStore.getState().tokens !== tokens) throw new Error('로그인이 필요해요.')
    useAuthStore.getState().setTokens(data)
    return data.access_token
  })().finally(() => { refreshing = null })
  return refreshing
}

memberApi.interceptors.request.use((config) => {
  const token = useAuthStore.getState().tokens?.access_token
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

memberApi.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) throw error
  const config = error.config as InternalAxiosRequestConfig & { retried?: boolean }
  if (config.retried) {
    useAuthStore.getState().clear()
    throw error
  }
  config.retried = true
  try {
    await refreshAccessToken()
  } catch (cause) {
    // 갱신 토큰이 거절됐을 때만 로그아웃하고, 일시적인 연결 오류라면 로그인을 유지한다.
    if (axios.isAxiosError(cause) && cause.response && cause.response.status < 500) useAuthStore.getState().clear()
    throw error
  }
  return memberApi(config)
})

export function errorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError<{ message?: string }>(error)) return fallback
  if (!error.response) return '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.'
  return error.response.data?.message || fallback
}
