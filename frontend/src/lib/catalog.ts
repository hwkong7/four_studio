import type { Collection, Frame } from '../types/catalog'

const won = new Intl.NumberFormat('ko-KR')
const date = new Intl.DateTimeFormat('ko-KR', {
  month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul',
})

export function priceLabel(price: number) {
  return price === 0 ? '무료' : won.format(price) + '원'
}

export function frameAvailable(collection: Collection, dateNow = Date.now()) {
  return collection.isActive &&
    (!collection.availableFrom || Date.parse(collection.availableFrom) <= dateNow) &&
    (!collection.availableUntil || Date.parse(collection.availableUntil) >= dateNow)
}

export function collectionLabel(collection: Collection) {
  if (!frameAvailable(collection)) return '이용 기간 아님'
  return collection.price > 0 ? '결제 준비 중' : '무료'
}

export function availabilityLabel(collection: Collection) {
  const start = collection.availableFrom && new Date(collection.availableFrom)
  const end = collection.availableUntil && new Date(collection.availableUntil)
  if (start && end) return date.format(start) + ' ~ ' + date.format(end)
  if (start) return date.format(start) + '부터'
  if (end) return date.format(end) + '까지'
  return null
}

export function coverFrame(frames: Frame[], collectionId: string) {
  return frames.reduce<Frame | undefined>((cover, frame) => {
    if (frame.collectionId !== collectionId || !frame.imageUrl) return cover
    return !cover || frame.displayOrder < cover.displayOrder ? frame : cover
  }, undefined)
}
