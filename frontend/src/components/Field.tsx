import type { ComponentProps } from 'react'

// 이름표와 오류 문구가 붙은 입력칸
export function Field({ label, error, ...input }: ComponentProps<'input'> & { label: string; error?: string | false }) {
  const errorId = input.name + '-error'
  return <div className="field">
    <label>{label}<input {...input} aria-invalid={!!error} aria-describedby={error ? errorId : undefined} /></label>
    {error && <p id={errorId} className="field-error">{error}</p>}
  </div>
}

export const validEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value.trim())
export const emailError = '이메일 주소를 다시 확인해주세요.'
export const minPassword = 8
export const passwordError = `${minPassword}자 이상으로 적어주세요.`
export const confirmError = '두 비밀번호가 서로 달라요.'
