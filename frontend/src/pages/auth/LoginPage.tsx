import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { login, sendMail } from '../../api/auth'
import { errorMessage } from '../../api/client'
import friends from '../../assets/friends.svg'
import { Booth } from '../../components/Booth'
import { emailError, Field, validEmail } from '../../components/Field'
import { authLink } from '../../lib/authLink'
import { useAuthStore } from '../../store/auth'

// 로그인 화면들이 서로 넘겨주는 값. 앱 안에서 넘어온 화면(from)으로만 돌아간다.
export interface AuthState {
  from?: string
  email?: string
  notice?: string
}

const linkNotices = {
  confirmed: '메일 확인이 끝났어요. 이제 로그인해주세요.',
  expired: '링크가 만료됐거나 이미 사용됐어요. 메일을 다시 받아주세요.',
}

export function LoginPage() {
  const navigate = useNavigate()
  const { from = '/', email: lastEmail = '', notice } = (useLocation().state ?? {}) as AuthState
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const [email, setEmail] = useState(lastEmail)
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const submit = useMutation({ mutationFn: login })
  const resend = useMutation({
    mutationFn: () => sendMail('signup', email.trim()),
    onSuccess: () => navigate('/mail', { state: { from, email: email.trim(), kind: 'signup' } }),
  })

  if (loggedIn) return <Navigate to={from} replace />

  const unverified = isAxiosError(submit.error) && submit.error.response?.status === 403
  const info = notice ?? (authLink && authLink.type !== 'recovery' ? linkNotices[authLink.type] : '')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    resend.reset()
    if (validEmail(email) && password) submit.mutate({ email: email.trim(), password })
  }

  return <Booth title="로그인" say="또 만나서 반가워요!" image={friends} wide>
    <form noValidate onSubmit={handleSubmit}>
      <p>찍기만 할 거라면 로그인하지 않아도 괜찮아요.</p>
      {info && submit.isIdle && <p className="notice info" role="status">{info}</p>}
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
