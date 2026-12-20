import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { login, signup } from '../api/auth'
import type { AuthRequest } from '../api/auth'
import { errorMessage } from '../api/client'
import { useAuthStore } from '../store/auth'

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const joining = mode === 'signup'
  const navigate = useNavigate()
  const location = useLocation()
  // 앱 안에서 넘어온 화면으로만 돌아간다.
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [mismatch, setMismatch] = useState(false)

  const submit = useMutation({
    mutationFn: async (request: AuthRequest) => {
      if (joining && (await signup(request)).requiresEmailConfirmation) return 'confirm'
      await login(request)
      return 'done'
    },
    onSuccess: (result) => {
      setPassword('')
      setConfirm('')
      if (result === 'done') void navigate(from, { replace: true })
    },
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const different = joining && password !== confirm
    setMismatch(different)
    if (!different) submit.mutate({ email: email.trim(), password })
  }

  if (loggedIn && submit.isIdle) return <Navigate to={from} replace />

  const error = mismatch ? '비밀번호가 서로 달라요.'
    : submit.isError ? errorMessage(submit.error, joining ? '가입하지 못했어요. 다시 시도해 주세요.' : '로그인하지 못했어요. 다시 시도해 주세요.') : ''

  return (
    <div className="auth">
      <div className="auth-curtain" aria-hidden="true" />
      <section className="machine">
        {submit.data === 'confirm'
          ? <>
            <h1>메일함을 확인해 주세요</h1>
            <p role="status">{email.trim()}로 보낸 메일의 링크를 누르면 가입이 끝나요. 그다음 로그인해 주세요.</p>
            <Link className="button primary" to="/login" state={{ from }}>로그인하러 가기</Link>
          </>
          : <>
            <h1>{joining ? '회원가입' : '로그인'}</h1>
            <form onSubmit={handleSubmit}>
              <label>이메일
                <input type="email" name="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
              <label>{joining ? '비밀번호 (6자 이상)' : '비밀번호'}
                <input type="password" name="password" autoComplete={joining ? 'new-password' : 'current-password'} required
                  minLength={joining ? 6 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} />
              </label>
              {joining && <label>비밀번호 확인
                <input type="password" name="confirm" autoComplete="new-password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} />
              </label>}
              {error && <p className="notice" role="alert">{error}</p>}
              <button type="submit" className="button primary" disabled={submit.isPending}>
                {submit.isPending ? '잠시만요' : joining ? '가입하기' : '로그인하기'}
              </button>
            </form>
            <p className="auth-switch">{joining ? '이미 가입했나요?' : '처음이신가요?'}
              <Link className="line-link" to={joining ? '/login' : '/signup'} state={{ from }}>{joining ? '로그인' : '회원가입'}</Link>
            </p>
          </>}
      </section>
    </div>
  )
}
