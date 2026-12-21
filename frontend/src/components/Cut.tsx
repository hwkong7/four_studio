import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { drawCut } from '../lib/studio/composition'
import type { CompositionPhoto, StudioPhoto } from '../types/studio'
import { slotStyle } from './Strip'

// 사진 한 컷을 칸 비율대로 그린다.
export function CutCanvas({ photo, bw }: { photo: CompositionPhoto; bw: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) drawCut(canvas.current, photo, bw)
  }, [photo, bw])
  return <canvas ref={canvas} className="cut-canvas" aria-hidden="true" />
}

// 프레임을 고르기 전에 쓰는 흰 네컷 종이
export function PlainStrip({ photos, bw, children }: {
  photos: readonly (StudioPhoto | null)[]
  bw: boolean
  children: ReactNode
}) {
  return <div className="strip plain-strip">
    {photos.map((photo, index) => <span key={index} className="plain-cut" style={slotStyle(index)}>
      {photo ? <CutCanvas photo={photo} bw={bw} /> : index + 1}
    </span>)}
    {children}
  </div>
}
