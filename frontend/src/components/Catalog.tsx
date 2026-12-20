import { useState } from 'react'
import { imageUrl } from '../api/catalog'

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

export function LoadingState({ label = '프레임을 불러오는 중이에요.' }: { label?: string }) {
  return <div className="state-panel" role="status"><span className="loading-dot" aria-hidden="true" />{label}</div>
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div className="state-panel" role="alert"><p>{message}</p><button type="button" className="button" onClick={retry}>다시 시도</button></div>
}
