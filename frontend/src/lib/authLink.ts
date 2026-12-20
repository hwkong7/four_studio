// Supabase 메일의 링크는 주소 뒤(#)에 결과를 붙여 이 사이트로 돌려보낸다.
export type AuthLink = { type: 'recovery'; token: string } | { type: 'confirmed' } | { type: 'expired' }

function readAuthLink(): AuthLink | null {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const token = params.get('access_token')
  let link: AuthLink
  if (params.has('error_code')) link = { type: 'expired' }
  else if (!token) return null
  else link = params.get('type') === 'recovery' ? { type: 'recovery', token } : { type: 'confirmed' }

  // 토큰이 주소창과 방문 기록에 남지 않게 바로 지운다.
  window.history.replaceState(null, '', link.type === 'recovery' ? '/reset-password' : '/login')
  return link
}

export const authLink = readAuthLink()
