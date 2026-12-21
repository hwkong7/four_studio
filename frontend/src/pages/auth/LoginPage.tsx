import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { login, sendMail } from '../../api/auth'
import { errorMessage } from '../../api/client'
import friends from '../../assets/friends.svg'
import { Booth } from '../../components/Booth'
import { GoogleButton } from '../../components/GoogleButton'
import { emailError, Field, validEmail } from '../../components/Field'
import { authLink } from '../../lib/authLink'
import { finishGoogleLogin, googlePending } from '../../lib/google'
import { useAuthStore } from '../../store/auth'

// 로그인 화면들이 서로 넘겨주는 값. 앱 안에서 넘어온 화면(from)으로만 돌아간다.
export interface AuthState {
  from?: string
  email?: string
  notice?: string
}

// 메일 링크를 누르고 돌아왔을 때 보여줄 안내
const linkNotices = {
  confirmed: '메일 확인이 끝났어요. 이제 로그인해주세요.',
  expired: '링크가 만료됐거나 이미 사용됐어요. 메일을 다시 받아주세요.',
}

// 로그인 화면 (이메일 로그인, 구글 로그인, 메일 링크로 돌아온 경우 처리)
export function LoginPage() {
  const navigate = useNavigate()
  const { from = googlePending?.from ?? '/', email: lastEmail = '', notice } = (useLocation().state ?? {}) as AuthState
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const [email, setEmail] = useState(lastEmail)
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const submit = useMutation({ mutationFn: login })
  // 일회용 코드라서 한 번만 보낸다.
  const google = useQuery({
    queryKey: ['google-login'], queryFn: finishGoogleLogin, enabled: authLink?.type === 'google',
    staleTime: Infinity, gcTime: Infinity, retry: false, refetchOnReconnect: false,
  })
  const resend = useMutation({
    mutationFn: () => sendMail('signup', email.trim()),
    onSuccess: () => navigate('/mail', { state: { from, email: email.trim(), kind: 'signup' } }),
  })

  if (loggedIn) return <Navigate to={from} replace />

  const unverified = isAxiosError(submit.error) && submit.error.response?.status === 403
  const info = notice ?? (authLink?.type === 'expired' && googlePending ? '구글 로그인을 마치지 않았어요. 다시 하거나 이메일로 로그인해주세요.'
    : authLink?.type === 'confirmed' || authLink?.type === 'expired' ? linkNotices[authLink.type] : '')

  // 로그인 버튼
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    resend.reset()
    if (validEmail(email) && password) submit.mutate({ email: email.trim(), password })
  }

  if (google.isLoading) {
    return <Booth title="로그인" say="거의 다 왔어요" image={friends} wide>
      <div className="retry" role="status"><span className="loading-dot" aria-hidden="true" /><p>구글 계정으로 로그인하는 중이에요.</p></div>
    </Booth>
  }

  return <Booth title="로그인" say="또 만나서 반가워요!" image={friends} wide>
    <form noValidate onSubmit={handleSubmit}>
      <p>찍기만 할 거라면 로그인하지 않아도 괜찮아요.</p>
      {info && submit.isIdle && <p className="notice info" role="status">{info}</p>}
      {google.isError && submit.isIdle && <p className="notice" role="alert">{errorMessage(google.error, '구글 로그인을 마치지 못했어요. 다시 시도해주세요.')}</p>}
      <GoogleButton from={from} />
      <Field label="이메일" name="email" type="email" autoComplete="email" placeholder="name@example.com" value={email}
        error={tried && !validEmail(email) && emailError} onChange={(event) => setEmail(event.target.value)} />
      <Field label="비밀번호" name="password" type="password" autoComplete="current-password" value={password}
        error={tried && !password && '비밀번호를 적어주세요.'} onChange={(event) => setPassword(event.target.value)} />
      {submit.isError && <div className="notice" role="alert">
        {unverified
          ? <>아직 메일 확인 전이에요. 받은 메일의 링크를 먼저 눌러주세요.
            <button type="button" className="line-link" disabled={resend.isPending} onClick={() => resend.mutate()}>메일 다시 보내기</button></>
          : errorMessage(submit.error, '로그인하지 못했어요. 다시 시도해주세요.')}
      </div>}
      {resend.isError && <p className="notice" role="alert">{errorMessage(resend.error, '메일을 보내지 못했어요. 다시 시도해주세요.')}</p>}
      <button type="submit" className="button primary" disabled={submit.isPending}>{submit.isPending ? '잠시만요' : '로그인하기'}</button>
      <div className="booth-links">
        <Link className="line-link" to="/forgot-password" state={{ from, email }}>비밀번호를 잊었어요</Link>
        <Link className="line-link" to="/signup" state={{ from, email }}>회원가입하기</Link>
      </div>
    </form>
  </Booth>
}
