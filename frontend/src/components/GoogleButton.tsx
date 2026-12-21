import { useMutation } from '@tanstack/react-query'
import { errorMessage } from '../api/client'
import { startGoogleLogin } from '../lib/google'

// '구글로 계속하기' 버튼. 이동하는 동안 글자 대신 로딩 표시를 보여준다.
export function GoogleButton({ from }: { from: string }) {
  const start = useMutation({ mutationFn: () => startGoogleLogin(from) })
  const busy = start.isPending || start.isSuccess
  return <div className="google">
    <button type="button" className="button" disabled={busy} onClick={() => start.mutate()}>
      {!busy && <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.27-3.14.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>}
      {busy ? <span className="spinner" role="status" aria-label="구글 로그인 화면을 여는 중" /> : '구글로 계속하기'}
    </button>
    {start.isError && <p className="notice" role="alert">{errorMessage(start.error, '구글 로그인을 시작하지 못했어요. 다시 시도해주세요.')}</p>}
    <p className="or"><span>또는 이메일로</span></p>
  </div>
}
