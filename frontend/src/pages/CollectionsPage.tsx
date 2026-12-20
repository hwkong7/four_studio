import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { collectionsQuery, framesQuery } from '../api/catalog'
import { CatalogImage, ErrorState, LoadingState } from '../components/Catalog'
import { SampleStrip } from '../components/Strip'
import { availabilityLabel, collectionName, frameAvailable, framesIn, priceLabel, sortCollections } from '../lib/catalog'
import { defaultFrameName } from '../lib/theme'
import { useStudioStore } from '../store/studio'

export function CollectionsPage() {
  const { collectionId } = useParams()
  const collections = useQuery(collectionsQuery)
  const frames = useQuery(framesQuery)
  const { frameId, selectFrame } = useStudioStore()

  const all = frames.data ?? []
  const picked = all.find((frame) => frame.id === frameId) ?? all.find((frame) => frame.name === defaultFrameName) ?? all[0]
  const tabId = collectionId ?? picked?.collectionId ?? collections.data?.[0]?.id
  const collection = collections.data?.find(({ id }) => id === tabId)
  const rack = collection ? framesIn(all, collection.id) : []
  const current = rack.find((frame) => frame.id === picked?.id) ?? rack[0]
  const currentId = current?.id

  // 탭을 옮기면 그 컬렉션의 첫 프레임을 고른 상태로 둔다.
  useEffect(() => {
    if (currentId) selectFrame(currentId)
  }, [currentId, selectFrame])

  if (collections.isError || frames.isError) {
    return <ErrorState message="프레임을 불러오지 못했어요."
      retry={() => void Promise.all([collections.refetch(), frames.refetch()])} />
  }
  if (!collections.data || !frames.data) return <LoadingState />
  if (!collection) {
    return collections.data.length === 0
      ? <p className="state-panel">등록된 프레임이 없어요.</p>
      : <section className="state-panel"><h1>컬렉션을 찾을 수 없어요</h1><Link className="button primary" to={'/collections/' + collections.data[0].id}>프레임 고르기</Link></section>
  }

  const paid = collection.price > 0
  const available = frameAvailable(collection)
  const period = availabilityLabel(collection)

  return (
    <div className="picker">
      <h1>어떤 프레임으로 찍을까요?</h1>
      {current && <div className="strip picker-strip"><SampleStrip frame={current} label={current.name + ' 프레임 예시'} /></div>}
      <section className="picker-pane" aria-label="프레임 목록">
        <nav className="tabs" aria-label="컬렉션">
          {sortCollections(collections.data).map((item) => <Link key={item.id} to={'/collections/' + item.id} replace
            aria-current={item.id === collection.id ? 'page' : undefined}>{collectionName(item)}</Link>)}
        </nav>
        {rack.length === 0 && <p>등록된 프레임이 없어요.</p>}
        <ul className="rack" style={{ '--count': rack.length } as CSSProperties}>
          {rack.map((frame) => <li key={frame.id}>
            <button type="button" aria-label={frame.name + ' 선택'} aria-pressed={frame.id === currentId} onClick={() => selectFrame(frame.id)}>
              <span className="strip"><CatalogImage value={frame.imageUrl} alt="" eager /></span>
              <span className="rack-name">{frame.name}</span>
            </button>
          </li>)}
        </ul>
        {current && <div className="picker-footer">
          <p aria-live="polite">
            <span className="picker-description">{current.description}</span>
            {(paid || period) && <span className="picker-price">{[paid && priceLabel(collection.price) + ' / 1회', period].filter(Boolean).join(' · ')}</span>}
          </p>
          {!paid && available
            ? <Link className="button primary" to={'/studio/' + current.id}>이 프레임으로 찍기</Link>
            : <button type="button" className="button primary" disabled>{available ? '결제 준비 중이에요' : '지금은 쓸 수 없어요'}</button>}
        </div>}
      </section>
    </div>
  )
}
