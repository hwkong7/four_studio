import { useMutation } from '@tanstack/react-query'
import { Link, Navigate, useLocation } from 'react-router'
import { sendMail } from '../../api/auth'
import type { MailKind } from '../../api/auth'
import { errorMessage } from '../../api/client'
import mail from '../../assets/mail.svg'
import { Booth } from '../../components/Booth'
import type { AuthState } from './LoginPage'

// '메일을 보냈어요' 화면. 메일이 안 왔으면 다시 보낼 수 있다.
export function MailPage() {
  const { from, email, kind } = (useLocation().state ?? {}) as AuthState & { kind?: MailKind }
  const resend = useMutation({ mutationFn: () => sendMail(kind!, email!) })

  if (!email || !kind) return <Navigate to="/login" replace />

  return <Booth title="메일을 보냈어요" say="편지 왔어요!" image={mail}>
    <p>메일함에서 링크를 누르면 {kind === 'signup' ? '끝나요' : '새 비밀번호를 만들 수 있어요'}. 메일이 안 보이면 스팸함도 확인해주세요.</p>
    <p className="small">{kind === 'signup' ? '이미 가입한 이메일이면 메일이 가지 않아요. 그때는 바로 로그인해주세요.' : '가입하지 않은 이메일이면 메일이 가지 않아요.'}</p>
    {resend.isSuccess && <p className="notice info" role="status">메일을 다시 보냈어요.</p>}
    {resend.isError && <p className="notice" role="alert">{errorMessage(resend.error, '메일을 보내지 못했어요. 다시 시도해주세요.')}</p>}
    <Link className="button primary" to="/login" state={{ from, email }}>로그인하러 가기</Link>
    <button type="button" className="line-link" disabled={resend.isPending} onClick={() => resend.mutate()}>메일 다시 보내기</button>
  </Booth>
}
