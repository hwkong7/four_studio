import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { collectionFramesQuery, collectionQuery, isNotFound } from '../api/catalog'
import { Arrow, CatalogImage, ErrorState, LoadingState } from '../components/Catalog'
import { availabilityLabel, collectionLabel, frameAvailable, priceLabel } from '../lib/catalog'
import { useStudioStore } from '../store/studio'

export function CollectionPage() {
  const { collectionId = '' } = useParams()
  const collection = useQuery(collectionQuery(collectionId))
  const frames = useQuery(collectionFramesQuery(collectionId))
  const selectedId = useStudioStore((state) => state.frameId)
  const selectFrame = useStudioStore((state) => state.selectFrame)
  const data = collection.data
  const selected = frames.data?.find((frame) => frame.id === selectedId)
  const allowed = !!data && data.price === 0 && frameAvailable(data)
  const period = data && availabilityLabel(data)

  return (
    <div className="shell page">
      <Link to="/collections" className="text-link back-link"><Arrow back />컬렉션 목록</Link>
      {collection.isPending && <LoadingState />}
      {collection.isError && (isNotFound(collection.error)
        ? <section className="state-panel"><h1>컬렉션을 찾을 수 없어요</h1><Link to="/collections">컬렉션 다시 고르기</Link></section>
        : <ErrorState message="컬렉션을 불러오지 못했어요." retry={() => void collection.refetch()} />)}
      {data && <>
        <div className="page-heading detail-heading">
          <p className="eyebrow">프레임 선택</p>
          <h1>{data.name}</h1>
          <p>{data.description}</p>
          <div className="detail-meta">
            <span className="pill">{collectionLabel(data)}</span>
            {data.price > 0 && <span>{priceLabel(data.price)} / 1회</span>}
            {period && <span>{period}</span>}
          </div>
        </div>
        {frames.isPending && <LoadingState label="프레임을 불러오는 중이에요." />}
        {frames.isError && <ErrorState message="프레임을 불러오지 못했어요." retry={() => void frames.refetch()} />}
        {frames.isSuccess && frames.data.length === 0 && <p className="state-panel">등록된 프레임이 없어요.</p>}
        {!allowed && <p className="notice">{data.price > 0 ? '프레임을 미리 볼 수 있어요. 결제와 촬영은 준비 중이에요.' : '현재는 이 컬렉션을 선택할 수 없어요.'}</p>}
        {frames.data && <ul className="frame-grid">
          {frames.data.map((frame) => <li key={frame.id} className={'frame-card' + (allowed && selected?.id === frame.id ? ' selected' : '')}>
            <div className="frame-art"><CatalogImage className="frame-image" value={frame.imageUrl} alt={frame.name + ' 프레임'} /></div>
            <div className="frame-info">
              <h2>{frame.name}</h2>
              <p>{frame.description}</p>
              {allowed && <button type="button" className="button outline frame-button"
                aria-label={frame.name + ' 선택'} aria-pressed={selected?.id === frame.id} onClick={() => selectFrame(frame.id)}>
                {selected?.id === frame.id ? '선택됨' : '프레임 선택'}
              </button>}
            </div>
          </li>)}
        </ul>}
        <div aria-live="polite" className={allowed && selected ? 'notice selection-summary' : 'sr-only'}>
          {allowed && selected && <>
            <span>{selected.name} 프레임을 선택했어요.</span>
            <Link to={'/studio/' + selected.id} className="button primary">사진 고르기 <Arrow /></Link>
          </>}
        </div>
      </>}
    </div>
  )
}
