import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useStudioStore } from '../store/studio'
import { MissingWork, useStudioFrame } from './StudioLayout'

export function ResultPage() {
  const frame = useStudioFrame()
  const navigate = useNavigate()
  const result = useStudioStore((state) => state.result?.frameId === frame.id ? state.result : null)
  const reset = useStudioStore((state) => state.reset)
  const [url, setUrl] = useState<string>()
  const [error, setError] = useState('')

  const shareData = useMemo(() => {
    if (!result) return
    const data = { files: [new File([result.blob], result.fileName, { type: 'image/png' })] }
    return navigator.canShare?.(data) ? data : undefined
  }, [result])

  useEffect(() => {
    if (!result) return
    const next = URL.createObjectURL(result.blob)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [result])

  if (!result) return <MissingWork message="완성된 네컷이 없어요" />

  async function share() {
    setError('')
    try {
      await navigator.share(shareData)
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) {
        setError('공유하지 못했어요. 다운로드를 이용해 주세요.')
      }
    }
  }

  function restart() {
    if (!window.confirm('지금 만든 네컷과 고른 사진이 사라져요. 새로 만들까요?')) return
    reset()
    void navigate('/collections')
  }

  return (
    <div className="studio-layout">
      <div className="strip">{url && <img src={url} alt={frame.name + ' 프레임으로 완성한 네컷'} />}</div>
      <section className="studio-panel">
        <h1>네컷이 완성됐어요</h1>
        <p>로그인하지 않아도 저장할 수 있어요. 휴대폰에서 다운로드가 되지 않으면 사진을 길게 눌러 저장하세요.</p>
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="studio-actions">
          <a className="button primary" href={url} download={result.fileName}>다운로드</a>
          {shareData && <button type="button" className="button outline" onClick={() => void share()}>공유하기</button>}
        </div>
        <div className="studio-actions">
          <Link className="button outline" to={`/studio/${frame.id}/edit`}>다시 편집</Link>
          <button type="button" className="button outline" onClick={restart}>새로 만들기</button>
        </div>
      </section>
    </div>
  )
}
