import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { login, signup } from '../../api/auth'
import { framesQuery } from '../../api/catalog'
import { errorMessage } from '../../api/client'
import { Booth } from '../../components/Booth'
import { CutCanvas } from '../../components/Cut'
import { confirmError, emailError, Field, minPassword, passwordError, validEmail } from '../../components/Field'
import { slotStyle, StripCanvas } from '../../components/Strip'
import { currentFrame } from '../../lib/catalog'
import { samplePhotosQuery } from '../../lib/studio/samples'
import { useAuthStore } from '../../store/auth'
import { useStudioStore } from '../../store/studio'
import type { AuthState } from './LoginPage'

// 입력 칸을 하나 채울 때마다 사진이 한 컷씩 채워진다.
function SignupStrip({ filled }: { filled: string }) {
  const { data: samples } = useQuery(samplePhotosQuery)
  const { data: frames = [] } = useQuery(framesQuery)
  const frame = currentFrame(frames, useStudioStore((state) => state.frameId))
  const photos = useMemo(() => [...filled].map((value, index) => value === '1' ? samples?.[index] ?? null : null), [filled, samples])

  return <div aria-hidden="true">
    <div className="signup-strip">
      <div className="printer-slot" />
      <div className="strip">
        {frame && <StripCanvas frame={frame} photos={photos} />}
        {photos.map((photo, index) => !photo && <span key={index} className="signup-number" style={slotStyle(index)}>{index + 1}</span>)}
      </div>
    </div>
    <div className="signup-row">
      {photos.map((photo, index) => <span key={index}>{photo ? <CutCanvas photo={photo} bw={false} /> : index + 1}</span>)}
    </div>
  </div>
}

export function SignupPage() {
  const navigate = useNavigate()
  const { from = '/', email: lastEmail = '' } = (useLocation().state ?? {}) as AuthState
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const [form, setForm] = useState({ nickname: '', email: lastEmail, password: '', confirm: '' })
  const [tried, setTried] = useState(false)
  const email = form.email.trim()

  const submit = useMutation({
    mutationFn: async () => {
      const { requiresEmailConfirmation } = await signup({ nickname: form.nickname.trim(), email, password: form.password })
      if (!requiresEmailConfirmation) await login({ email, password: form.password })
      return requiresEmailConfirmation
    },
    onSuccess: (needsMail) => needsMail && navigate('/mail', { replace: true, state: { from, email, kind: 'signup' } }),
  })

  if (loggedIn) return <Navigate to={from} replace />

  const good = {
    nickname: !!form.nickname.trim(),
    email: validEmail(form.email),
    password: form.password.length >= minPassword,
    confirm: form.password.length >= minPassword && form.password === form.confirm,
  }
  const duplicated = isAxiosError(submit.error) && submit.error.response?.status === 409

  const field = (name: keyof typeof form) => ({
    name,
    value: form[name],
    onChange: (event: { target: { value: string } }) => {
      setForm({ ...form, [name]: event.target.value })
      submit.reset()
    },
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (Object.values(good).every(Boolean)) submit.mutate()
  }

  return <Booth title="회원가입" window={<SignupStrip filled={Object.values(good).map(Number).join('')} />}>
    <form noValidate onSubmit={handleSubmit}>
      <p>한 칸을 채울 때마다 사진이 한 컷씩 채워져요.</p>
      <div className="field-grid">
        <Field label="닉네임" autoComplete="nickname" maxLength={20} {...field('nickname')} error={tried && !good.nickname && '닉네임을 적어주세요.'} />
        <Field label="이메일" type="email" autoComplete="email" placeholder="name@example.com" {...field('email')} error={tried && !good.email && emailError} />
        <Field label="비밀번호" type="password" autoComplete="new-password" placeholder={minPassword + '자 이상'} {...field('password')} error={tried && !good.password && passwordError} />
        <Field label="비밀번호 한 번 더" type="password" autoComplete="new-password" {...field('confirm')}
          error={tried && form.password !== form.confirm && confirmError} />
      </div>
      {submit.isError && <div className="notice" role="alert">
        {duplicated
          ? <>이 이메일로 만든 계정이 이미 있어요. <Link className="line-link" to="/login" state={{ from, email }}>로그인하러 가기</Link></>
          : errorMessage(submit.error, '가입하지 못했어요. 다시 시도해주세요.')}
      </div>}
      <button type="submit" className="button primary" disabled={submit.isPending}>{submit.isPending ? '잠시만요' : '가입하기'}</button>
      <Link className="line-link" to="/login" state={{ from, email }}>이미 계정이 있어요</Link>
    </form>
  </Booth>
}
