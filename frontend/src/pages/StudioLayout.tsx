import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, Outlet, useLocation, useOutletContext, useParams } from 'react-router'
import { collectionQuery, frameQuery, isNotFound } from '../api/catalog'
import { Arrow, ErrorState, LoadingState } from '../components/Catalog'
import { frameAvailable } from '../lib/catalog'
import { useStudioStore } from '../store/studio'
import type { Frame } from '../types/catalog'

const steps = [
  { label: '사진', suffix: '' },
  { label: '편집', suffix: '/edit' },
  { label: '완성', suffix: '/result' },
]

export function useStudioFrame() {
  return useOutletContext<Frame>()
}

export function StudioLayout() {
  const { frameId = '' } = useParams()
  const { pathname } = useLocation()
  const frame = useQuery(frameQuery(frameId))
  const collection = useQuery({
    ...collectionQuery(frame.data?.collectionId ?? ''),
    enabled: !!frame.data,
  })
  const hasPhotos = useStudioStore((state) => state.photos.some(Boolean))

  // 사진은 메모리에만 있으므로 새로고침하거나 창을 닫기 전에 확인한다.
  useEffect(() => {
    if (!hasPhotos) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasPhotos])

  const error = frame.error ?? collection.error
  if (error) {
    return <div className="shell page">{isNotFound(error)
      ? <section className="state-panel"><h1>프레임을 찾을 수 없어요</h1><Link className="text-link" to="/collections">프레임 다시 고르기</Link></section>
      : <ErrorState message="프레임을 불러오지 못했어요."
        retry={() => void (frame.isError ? frame.refetch() : collection.refetch())} />}</div>
  }
  if (!frame.data || !collection.data) {
    return <div className="shell page"><LoadingState label="프레임을 불러오는 중이에요." /></div>
  }

  const backLink = <Link to={'/collections/' + collection.data.id} className="text-link back-link"><Arrow back />프레임 다시 고르기</Link>
  if (collection.data.price !== 0 || !frameAvailable(collection.data)) {
    return <div className="shell page">{backLink}
      <section className="state-panel">
        <h1>{frame.data.name}</h1>
        <p>{collection.data.price !== 0 ? '유료 프레임은 결제 준비 중이라 아직 사용할 수 없어요.' : '지금은 이용 기간이 아니에요.'}</p>
      </section>
    </div>
  }

  return (
    <div className="shell page">
      {backLink}
      <ol className="studio-steps" aria-label="제작 단계">
        {steps.map(({ label, suffix }, index) => (
          <li key={label} aria-current={pathname.replace(/\/$/, '') === '/studio/' + frameId + suffix ? 'step' : undefined}>
            {index + 1}. {label}
          </li>
        ))}
      </ol>
      <Outlet context={frame.data} />
    </div>
  )
}

export function MissingWork({ message }: { message: string }) {
  const frame = useStudioFrame()
  return <section className="state-panel">
    <h1>{message}</h1>
    <p>사진은 이 화면에만 잠시 보관돼서, 새로고침하면 다시 골라야 해요.</p>
    <Link className="button primary" to={'/studio/' + frame.id}>사진 고르기</Link>
  </section>
}
