// 컬렉션·프레임을 화면에 보여줄 때 쓰는 도우미 함수
import type { Collection, Frame } from '../types/catalog'
import { defaultFrameName } from './theme'

const won = new Intl.NumberFormat('ko-KR')
const date = new Intl.DateTimeFormat('ko-KR', {
  month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul',
})

// 0원이면 '무료', 아니면 '1,000원' 형식
export function priceLabel(price: number) {
  return price === 0 ? '무료' : won.format(price) + '원'
}

// 지금 판매 중인 컬렉션인지 (사용 중 표시 + 판매 기간)
export function frameAvailable(collection: Collection, dateNow = Date.now()) {
  return collection.isActive &&
    (!collection.availableFrom || Date.parse(collection.availableFrom) <= dateNow) &&
    (!collection.availableUntil || Date.parse(collection.availableUntil) >= dateNow)
}

// 판매 기간 문구 (예: 12. 1. ~ 12. 31.)
export function availabilityLabel(collection: Collection) {
  const start = collection.availableFrom && new Date(collection.availableFrom)
  const end = collection.availableUntil && new Date(collection.availableUntil)
  if (start && end) return date.format(start) + ' ~ ' + date.format(end)
  if (start) return date.format(start) + '부터'
  if (end) return date.format(end) + '까지'
  return null
}

const koreanNames: Record<string, string> = { Basic: '기본', Mood: '무드', Pattern: '패턴', Christmas: '크리스마스' }

// 화면에 보일 한글 컬렉션 이름
export function collectionName(collection: Collection) {
  return koreanNames[collection.name] ?? collection.name
}

const collectionOrder = Object.keys(koreanNames)

// API 응답에는 순서가 없어 알려진 컬렉션을 정해진 순서로 먼저 보여준다.
export function sortCollections(collections: Collection[]) {
  const rank = ({ name }: Collection) => (collectionOrder.indexOf(name) + 1) || collectionOrder.length + 1
  return [...collections].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
}

// 고른 프레임. 아직 고르지 않았으면 기본 프레임(Pure White)
export function currentFrame(frames: Frame[], frameId: string | null): Frame | undefined {
  return frames.find(({ id }) => id === frameId) ?? frames.find(({ name }) => name === defaultFrameName) ?? frames[0]
}

// 한 컬렉션의 프레임을 표시 순서대로
export function framesIn(frames: Frame[], collectionId: string) {
  return frames.filter((frame) => frame.collectionId === collectionId)
    .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
}
