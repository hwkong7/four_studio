import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, Outlet, useOutletContext, useParams } from 'react-router'
import { collectionQuery, frameQuery, isNotFound } from '../api/catalog'
import { ErrorState, LoadingState } from '../components/Catalog'
import { frameAvailable } from '../lib/catalog'
import { useStudioStore } from '../store/studio'
import type { Frame } from '../types/catalog'

export function useStudioFrame() {
  return useOutletContext<Frame>()
}

export function StudioLayout() {
  const { frameId = '' } = useParams()
  const frame = useQuery(frameQuery(frameId))
  const collection = useQuery({
    ...collectionQuery(frame.data?.collectionId ?? ''),
    enabled: !!frame.data,
  })
  const selectFrame = useStudioStore((state) => state.selectFrame)
  const hasPhotos = useStudioStore((state) => state.photos.some(Boolean))

  // 주소로 바로 들어와도 벽 색이 이 프레임을 따르게 한다.
  useEffect(() => selectFrame(frameId), [frameId, selectFrame])

  // 사진은 메모리에만 있으므로 새로고침하거나 창을 닫기 전에 확인한다.
  useEffect(() => {
    if (!hasPhotos) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasPhotos])

  const error = frame.error ?? collection.error
  if (error) {
    return isNotFound(error)
      ? <section className="state-panel"><h1>프레임을 찾을 수 없어요</h1><Link className="button primary" to="/collections">프레임 다시 고르기</Link></section>
      : <ErrorState message="프레임을 불러오지 못했어요."
        retry={() => void (frame.isError ? frame.refetch() : collection.refetch())} />
  }
  if (!frame.data || !collection.data) return <LoadingState />

  if (collection.data.price !== 0 || !frameAvailable(collection.data)) {
    return <section className="state-panel">
      <h1>{frame.data.name}</h1>
      <p>{collection.data.price !== 0 ? '유료 프레임은 결제 준비 중이라 아직 사용할 수 없어요.' : '지금은 이용 기간이 아니에요.'}</p>
      <Link className="button primary" to="/collections">다른 프레임 고르기</Link>
    </section>
  }

  return <Outlet context={frame.data} />
}

export function MissingWork({ message }: { message: string }) {
  const frame = useStudioFrame()
  return <section className="state-panel">
    <h1>{message}</h1>
    <p>사진은 이 화면에만 잠시 보관돼서, 새로고침하면 다시 찍어야 해요.</p>
    <Link className="button primary" to={'/studio/' + frame.id}>사진 찍으러 가기</Link>
  </section>
}
