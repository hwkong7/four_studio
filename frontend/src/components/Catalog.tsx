import { useState } from 'react'
import { Link } from 'react-router'
import { imageUrl } from '../api/catalog'
import { availabilityLabel, collectionLabel, priceLabel } from '../lib/catalog'
import type { Collection, Frame } from '../types/catalog'

export function BrandMark() {
  return <span aria-hidden="true" className="brand-mark"><i /><i /><i /><i /></span>
}

export function Arrow({ back = false }: { back?: boolean }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"
    style={back ? { transform: 'rotate(180deg)' } : undefined}>
    <path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export function CatalogImage({ value, alt, eager = false, className = '' }: {
  value: string | null
  alt: string
  eager?: boolean
  className?: string
}) {
  const src = imageUrl(value)
  const [failedSrc, setFailedSrc] = useState<string>()
  if (!src || failedSrc === src) {
    return <span className={'image-missing ' + className} role="img" aria-label={alt ? alt + ' 이미지 없음' : '이미지 없음'}>이미지<br />준비 중</span>
  }
  return <img src={src} alt={alt} className={className} loading={eager ? 'eager' : 'lazy'}
    decoding="async" onError={() => setFailedSrc(src)} />
}

export function CollectionCard({ collection, cover, count }: {
  collection: Collection
  cover?: Frame
  count?: number
}) {
  const period = availabilityLabel(collection)
  return (
    <Link className="collection-card" to={'/collections/' + collection.id} aria-label={collection.name + ' 프레임 보기'}>
      <div className="collection-art">
        <CatalogImage className={collection.thumbnailUrl ? 'collection-thumbnail' : 'strip-image'}
          value={collection.thumbnailUrl ?? cover?.imageUrl ?? null} alt="" />
        <span className="collection-badge">{collectionLabel(collection)}</span>
      </div>
      <div className="collection-body">
        <div className="collection-heading"><h3>{collection.name}</h3><Arrow /></div>
        <p>{collection.description}</p>
        <div className="collection-meta">
          <span>{priceLabel(collection.price)}{collection.price > 0 && ' / 1회'}</span>
          {period ? <span>{period}</span> : count !== undefined && <span>프레임 {count}개</span>}
        </div>
      </div>
    </Link>
  )
}

export function LoadingState({ label = '컬렉션을 불러오는 중이에요.' }: { label?: string }) {
  return <div className="state-panel" role="status"><span className="loading-dot" aria-hidden="true" />{label}</div>
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div className="state-panel" role="alert"><p>{message}</p><button className="button outline" onClick={retry}>다시 시도</button></div>
}
