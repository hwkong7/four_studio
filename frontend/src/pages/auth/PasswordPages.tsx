import { Icon } from '../../components/Icon'
import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { resetPassword, sendMail } from '../../api/auth'
import { errorMessage } from '../../api/client'
import dog from '../../assets/dog.svg'
import { Booth } from '../../components/Booth'
import { confirmError, emailError, Field, minPassword, passwordError, validEmail } from '../../components/Field'
import { authLink } from '../../lib/authLink'
import { useAuthStore } from '../../store/auth'
import type { AuthState } from './LoginPage'

// 비밀번호 찾기: 이메일로 재설정 링크 보내기
export function ForgotPasswordPage() {
  const navigate = useNavigate()
  const { from, email: lastEmail = '' } = (useLocation().state ?? {}) as AuthState
  const [email, setEmail] = useState(lastEmail)
  const [tried, setTried] = useState(false)
  const submit = useMutation({
    mutationFn: () => sendMail('password', email.trim()),
    onSuccess: () => navigate('/mail', { replace: true, state: { from, email: email.trim(), kind: 'password' } }),
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (validEmail(email)) submit.mutate()
  }

  return <Booth title="비밀번호 찾기" say="금방 찾아 드릴게요" image={dog}>
    <form noValidate onSubmit={handleSubmit}>
      <p>가입한 이메일을 적으면 새 비밀번호를 만드는 링크를 보내드려요.</p>
      <Field label="이메일" name="email" type="email" autoComplete="email" placeholder="name@example.com" value={email}
        error={tried && !validEmail(email) && emailError} onChange={(event) => setEmail(event.target.value)} />
      {submit.isError && <p className="notice" role="alert">{errorMessage(submit.error, '메일을 보내지 못했어요. 다시 시도해주세요.')}</p>}
      <button type="submit" className="button primary" disabled={submit.isPending}>{submit.isPending ? '보내는 중이에요' : '링크 보내기'}</button>
      <Link className="line-link" to="/login" state={{ from, email }}><Icon name="back" />로그인으로 돌아가기</Link>
    </form>
  </Booth>
}

// 새 비밀번호 정하기: 재설정 메일의 링크로만 들어올 수 있다.
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const token = authLink?.type === 'recovery' ? authLink.token : ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [tried, setTried] = useState(false)
  const submit = useMutation({
    mutationFn: () => resetPassword(token, password),
    onSuccess: () => {
      useAuthStore.getState().clear()
      void navigate('/login', { replace: true, state: { notice: '비밀번호를 바꿨어요. 새 비밀번호로 로그인해주세요.' } })
    },
  })
  const expired = !token || (isAxiosError(submit.error) && submit.error.response?.status === 401)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (password.length >= minPassword && password === confirm) submit.mutate()
  }

  if (expired) {
    return <Booth title="새 비밀번호" say="링크가 낡았어요" image={dog}>
      <p>링크가 만료됐거나 이미 사용됐어요. 메일을 다시 받아주세요.</p>
      <Link className="button primary" to="/forgot-password">메일 다시 받기</Link>
    </Booth>
  }

  return <Booth title="새 비밀번호" say="이번엔 꼭 기억해요" image={dog}>
    <form noValidate onSubmit={handleSubmit}>
      <p>앞으로 쓸 비밀번호를 적어주세요.</p>
      <Field label="새 비밀번호" name="password" type="password" autoComplete="new-password" placeholder={minPassword + '자 이상'} value={password}
        error={tried && password.length < minPassword && passwordError} onChange={(event) => setPassword(event.target.value)} />
      <Field label="비밀번호 한 번 더" name="confirm" type="password" autoComplete="new-password" value={confirm}
        error={tried && password !== confirm && confirmError} onChange={(event) => setConfirm(event.target.value)} />
      {submit.isError && <p className="notice" role="alert">{errorMessage(submit.error, '비밀번호를 바꾸지 못했어요. 다시 시도해주세요.')}</p>}
      <button type="submit" className="button primary" disabled={submit.isPending}>{submit.isPending ? '잠시만요' : '비밀번호 바꾸기'}</button>
    </form>
  </Booth>
}
