export function LoadingState({ label = '프레임을 불러오는 중이에요.' }: { label?: string }) {
  return <div className="state-panel" role="status"><span className="loading-dot" aria-hidden="true" />{label}</div>
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div className="state-panel" role="alert"><p>{message}</p><button type="button" className="button" onClick={retry}>다시 시도</button></div>
}
