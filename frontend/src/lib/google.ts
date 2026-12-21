// 구글 로그인 (PKCE 방식)
// 1) 무작위 verifier를 만들고, 그 해시(challenge)를 붙여 구글 로그인 페이지로 이동
// 2) 돌아오면 받은 code와 처음의 verifier를 서버에 보내 토큰으로 교환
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

// from: 로그인 후 돌아갈 화면 주소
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

// 구글에서 돌아온 뒤 로그인을 마무리한다.
export async function finishGoogleLogin() {
  await draftRestored
  if (authLink?.type !== 'google' || !googlePending) throw new Error('구글 로그인을 다시 시도해주세요.')
  await googleLogin(authLink.code, googlePending.verifier)
  return true
}
