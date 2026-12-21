// Supabase 메일의 링크는 주소 뒤(#)에, 구글 로그인은 주소(?code=)에 결과를 붙여 이 사이트로 돌려보낸다.
export type AuthLink = { type: 'recovery'; token: string } | { type: 'google'; code: string } | { type: 'confirmed' } | { type: 'expired' }

// 페이지를 처음 열 때 한 번만 주소를 읽어, 메일 링크나 구글 로그인에서 돌아온 것인지 판단한다.
function readAuthLink(): AuthLink | null {
  const params = new URLSearchParams(window.location.hash.slice(1))
  // 결제창도 실패 사유를 ?code=로 돌려주므로 구분한다.
  const query = new URLSearchParams(window.location.pathname === '/payment' ? '' : window.location.search)
  const token = params.get('access_token')
  const code = query.get('code')
  let link: AuthLink
  if (params.has('error_code') || params.has('error') || query.has('error')) link = { type: 'expired' }
  else if (code) link = { type: 'google', code }
  else if (!token) return null
  else link = params.get('type') === 'recovery' ? { type: 'recovery', token } : { type: 'confirmed' }

  // 토큰과 코드가 주소창과 방문 기록에 남지 않게 바로 지운다.
  window.history.replaceState(null, '', link.type === 'recovery' ? '/reset-password' : '/login')
  return link
}

export const authLink = readAuthLink()
