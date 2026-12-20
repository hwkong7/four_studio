import { useQuery } from '@tanstack/react-query'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { collectionsQuery, framesQuery } from '../api/catalog'
import dog from '../assets/dog.svg'
import { Booth } from '../components/Booth'
import { LoadingState } from '../components/Catalog'
import { StripCanvas } from '../components/Strip'
import { availabilityLabel, collectionName, currentFrame, frameAvailable, framesIn, priceLabel, sortCollections } from '../lib/catalog'
import { usePrint } from '../lib/studio/usePrint'
import { useStudioStore } from '../store/studio'
import { MissingWork } from './StudioLayout'

export function FramesPage() {
  const collections = useQuery(collectionsQuery)
  const frames = useQuery(framesQuery)
  const { frameId, photos, bw, selectFrame } = useStudioStore()
  const { print, printing, error } = usePrint()

  if (!photos.every(Boolean)) return <MissingWork message="프레임에 담을 사진이 네 장 필요해요" />
  if (collections.isError || frames.isError) {
    const loading = collections.isFetching || frames.isFetching
    return <Booth title="연결이 끊겼어요" say="신호가 안 잡혀요" image={dog}>
      <p role="alert">프레임을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러주세요. 사진은 그대로 있어요.</p>
      <button type="button" className="button primary" disabled={loading}
        onClick={() => void Promise.all([collections.refetch(), frames.refetch()])}>{loading ? '불러오는 중이에요' : '다시 불러오기'}</button>
      <Link className="line-link" to="/">입구로 가기</Link>
    </Booth>
  }
  if (!collections.data || !frames.data) return <LoadingState />

  const frame = currentFrame(frames.data, frameId)
  const collection = collections.data.find(({ id }) => id === frame?.collectionId)
  if (!frame || !collection) return <p className="state-panel">등록된 프레임이 없어요.</p>

  const rack = framesIn(frames.data, collection.id)
  const paid = collection.price > 0
  const available = frameAvailable(collection)
  const period = availabilityLabel(collection)
  const price = paid && `${collectionName(collection)} 프레임 ${rack.length}종 모두 ${priceLabel(collection.price)}`

  return (
    <div className="picker">
      <h1>어떤 프레임에 담을까요?</h1>
      <div className="strip picker-strip"><StripCanvas frame={frame} photos={photos} bw={bw} label={frame.name + ' 프레임에 담은 네컷'} /></div>
      <section className="picker-pane" aria-label="프레임 목록">
        <div className="tabs" role="group" aria-label="컬렉션">
          {sortCollections(collections.data).map((item) => {
            const [first] = framesIn(frames.data, item.id)
            return first && <button key={item.id} type="button" aria-pressed={item.id === collection.id} disabled={printing}
              onClick={() => item.id !== collection.id && selectFrame(first.id)}>{collectionName(item)}</button>
          })}
        </div>
        <ul className="rack" style={{ '--count': rack.length } as CSSProperties}>
          {rack.map((item) => <li key={item.id}>
            <button type="button" aria-label={item.name + ' 선택'} aria-pressed={item.id === frame.id} disabled={printing} onClick={() => selectFrame(item.id)}>
              <span className="strip"><StripCanvas frame={item} photos={photos} bw={bw} scale={3} /></span>
              <span className="rack-name">{item.name}</span>
            </button>
          </li>)}
        </ul>
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="picker-footer">
          <p aria-live="polite">
            <span className="picker-description">{frame.description}</span>
            {(price || period) && <span className="picker-price">{[price, period].filter(Boolean).join(', ')}</span>}
          </p>
          <Link className="line-link picker-back" to="/studio/edit">위치 다시 맞추기</Link>
          <button type="button" className="button primary" disabled={paid || !available || printing} onClick={() => void print(frame)}>
            {!available ? '지금은 쓸 수 없어요' : paid ? '결제 준비 중이에요' : printing ? '뽑는 중이에요' : '이 프레임으로 뽑기'}
          </button>
        </div>
      </section>
    </div>
  )
}
