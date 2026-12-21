import { Icon } from './Icon'
import { useEffect, useState } from 'react'
import { useRetryStore } from '../store/retry'
import { Modal } from './Modal'

// 불러오는 중 화면
export function LoadingState({ label = '프레임을 불러오는 중이에요.' }: { label?: string }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setSlow(true), 4000)
    return () => window.clearTimeout(id)
  }, [])
  return <div className="state-panel" role="status">
    <span className="loading-dot" aria-hidden="true" />{label}
    {slow && <p className="small">쉬고 있던 서버를 켜고 있어요. 1분쯤 걸릴 수 있어요.</p>}
  </div>
}

// '다시 시도'를 눌렀을 때 진행 상태를 보여주는 창
export function RetryModal() {
  const { state, action, retry, close } = useRetryStore()
  if (state === 'idle' || !action) return null
  const trying = state === 'trying'
  return <Modal title={trying ? '다시 시도 중이에요' : '아직 연결되지 않아요'} onClose={close}>
    <div className="retry" role="status">
      {trying && <span className="loading-dot" aria-hidden="true" />}
      <p>{trying ? '잠시만 기다려주세요. 서버가 쉬고 있었다면 1분쯤 걸릴 수 있어요.' : '잠시 뒤에 다시 눌러주세요.'}</p>
    </div>
    {!trying && <button type="button" className="button primary" onClick={() => void retry(action)}>한 번 더 시도하기</button>}
    <button type="button" className="line-link" onClick={close}><Icon name="close" />닫기</button>
  </Modal>
}

// 불러오기 실패 화면. 원인(인터넷, 서버 준비 중 등)에 맞는 안내와 다시 시도 버튼
export function ErrorState({ message, retry }: { message: string; retry: () => Promise<{ isError: boolean }> }) {
  const start = useRetryStore((state) => state.retry)
  return <div className="state-panel" role="alert">
    <p>{message}</p>
    <button type="button" className="button primary" onClick={() => void start(retry)}>다시 시도</button>
  </div>
}
