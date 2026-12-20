import { googleLogin, googleLoginUrl } from '../api/auth'
import { authLink } from './authLink'
import { draftRestored, keepDraft } from './studio/draft'

const storageKey = 'four-studio-google'

interface Pending {
  verifier: string
  from: string
}

// 구글에 다녀온 탭에만 남아 있는 값
export const googlePending = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') as Pending | null
sessionStorage.removeItem(storageKey)

const base64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

export async function startGoogleLogin(from: string) {
  const url = new URL(await googleLoginUrl())
  // 돌아온 코드를 이 브라우저에서만 토큰으로 바꿀 수 있게 한다(PKCE).
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)))
  const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  url.searchParams.set('redirect_to', window.location.origin + '/login')
  url.searchParams.set('code_challenge', base64Url(new Uint8Array(challenge)))
  url.searchParams.set('code_challenge_method', 's256')
  await keepDraft()
  sessionStorage.setItem(storageKey, JSON.stringify({ verifier, from } satisfies Pending))
  window.location.assign(url)
}

export async function finishGoogleLogin() {
  await draftRestored
  if (authLink?.type !== 'google' || !googlePending) throw new Error('구글 로그인을 다시 시도해주세요.')
  await googleLogin(authLink.code, googlePending.verifier)
  return true
}
