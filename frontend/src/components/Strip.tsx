import { queryOptions, useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { drawComposition, frameHeight, frameWidth, loadFrameArtwork, slots } from '../lib/studio/composition'
import { samplePhotosQuery } from '../lib/studio/samples'
import type { Frame } from '../types/catalog'
import type { CompositionPhoto } from '../types/studio'

const previewScale = 6

// 프레임 SVG를 불러와 캐시한다. 같은 프레임은 다시 내려받지 않는다.
export function artworkQuery(frame: Frame) {
  return queryOptions({
    queryKey: ['studio', 'artwork', frame.imageUrl],
    queryFn: ({ signal }) => loadFrameArtwork(frame.imageUrl, signal),
    staleTime: Infinity,
  })
}

export const slotStyle = (index: number, margin = 0) => ({
  left: (slots[index].x - margin) / frameWidth * 100 + '%',
  top: (slots[index].y - margin) / frameHeight * 100 + '%',
  width: (slots[index].width + margin * 2) / frameWidth * 100 + '%',
  height: (slots[index].height + margin * 2) / frameHeight * 100 + '%',
})

// 프레임에 사진을 합성해 미리보기로 그린다.
export function StripCanvas({ frame, photos, bw = false, scale = previewScale, label }: {
  frame: Frame
  photos: readonly (CompositionPhoto | null)[]
  bw?: boolean
  scale?: number
  label?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { data } = useQuery(artworkQuery(frame))

  useEffect(() => {
    if (canvas.current && data) drawComposition(canvas.current, data, photos, bw, scale)
  }, [data, photos, bw, scale])

  return <canvas ref={canvas} className="strip-canvas" style={data ? undefined : { background: frame.backgroundColor }}
    width={frameWidth * scale} height={frameHeight * scale}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />
}

const noPhotos: null[] = [null, null, null, null]

// 예시 사진을 넣은 프레임 미리보기 (프레임 고르기, 홈 포스터)
export function SampleStrip({ frame, label }: { frame: Frame; label?: string }) {
  const { data } = useQuery(samplePhotosQuery)
  return <StripCanvas frame={frame} photos={data ?? noPhotos} label={label} />
}
