import { useQuery } from '@tanstack/react-query'
import { collectionsQuery, framesQuery } from '../api/catalog'
import { availabilityLabel, collectionName, frameAvailable, framesIn, priceLabel } from '../lib/catalog'
import { paymentsOpen } from '../lib/toss'
import type { Collection } from '../types/catalog'
import { Modal } from './Modal'
import { SampleStrip } from './Strip'

// 기간이 정해진 유료 컬렉션을 알리는 공지
export function useSeasonCollection() {
  const { data } = useQuery(collectionsQuery)
  return data?.find((item) => item.price > 0 && item.availableUntil && frameAvailable(item))
}

// 시즌 컬렉션 안내 창
export function SeasonNotice({ collection, onClose, onHideToday }: {
  collection: Collection
  onClose: () => void
  onHideToday?: () => void
}) {
  const { data = [] } = useQuery(framesQuery)
  const frames = framesIn(data, collection.id)
  const name = collectionName(collection)
  return <Modal title={`${name} 프레임이 나왔어요`} onClose={onClose}>
    <div className="notice-strips" aria-hidden="true">
      {frames.slice(0, 4).map((frame) => <div key={frame.id} className="strip"><SampleStrip frame={frame} /></div>)}
    </div>
    <dl className="notice-facts">
      <div><dt>기간</dt><dd>{availabilityLabel(collection)}</dd></div>
      <div><dt>가격</dt><dd>{frames.length}종 모두 {priceLabel(collection.price)}</dd></div>
    </dl>
    <p>{paymentsOpen ? '한 번 결제하면 모두 쓸 수 있어요. 지금은 테스트 결제라 실제 돈은 나가지 않아요.'
      : '결제는 아직 준비 중이에요. 지금은 프레임 고르기에서 내 사진을 넣어 미리 볼 수 있어요.'}</p>
    <button type="button" className="button primary" onClick={onClose}>확인했어요</button>
    {onHideToday && <button type="button" className="line-link" onClick={onHideToday}>오늘은 그만 보기</button>}
  </Modal>
}
