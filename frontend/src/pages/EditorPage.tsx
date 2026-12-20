import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Link } from 'react-router'
import { ErrorState, LoadingState } from '../components/Catalog'
import { artworkQuery, slotStyle, StripCanvas } from '../components/Strip'
import { frameWidth, photoPlacement, slots } from '../lib/studio/composition'
import { usePrint } from '../lib/studio/usePrint'
import { useStudioStore } from '../store/studio'
import { defaultTransform } from '../types/studio'
import type { PhotoTransform } from '../types/studio'
import { MissingWork, useStudioFrame } from './StudioLayout'

const maxZoom = 3
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function EditorPage() {
  const frame = useStudioFrame()
  const { photos, bw, setTransform, swapPhotos } = useStudioStore()
  const { print, printing, error } = usePrint(frame)
  const [selected, setSelected] = useState(0)
  const strip = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; transform: PhotoTransform } | null>(null)
  const artwork = useQuery(artworkQuery(frame))
  const photo = photos[selected]
  const ready = photos.every(Boolean)

  if (!ready || !photo) return <MissingWork message="편집할 사진이 네 장 필요해요" />
  if (artwork.isPending) return <LoadingState label="프레임을 준비하는 중이에요." />
  if (artwork.isError) return <ErrorState message={artwork.error.message} retry={() => void artwork.refetch()} />

  const { transform } = photo
  const placement = photoPlacement(photo, slots[selected])

  function update(next: Partial<PhotoTransform>) {
    const merged = { ...transform, ...next }
    setTransform(selected, {
      x: clamp(merged.x, -1, 1), y: clamp(merged.y, -1, 1), zoom: clamp(merged.zoom, 1, maxZoom),
    })
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (index !== selected || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, y: event.clientY, transform }
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const start = drag.current
    const width = strip.current?.getBoundingClientRect().width
    if (!start || !width || !event.isPrimary) return
    const unit = frameWidth / width
    update({
      x: placement.rangeX ? start.transform.x + (event.clientX - start.x) * unit / placement.rangeX : start.transform.x,
      y: placement.rangeY ? start.transform.y + (event.clientY - start.y) * unit / placement.rangeY : start.transform.y,
    })
  }

  function stopDrag() {
    drag.current = null
  }

  function move(to: number) {
    swapPhotos(selected, to)
    setSelected(to)
  }

  const nudges = [
    { label: '왼쪽으로', icon: '←', next: { x: transform.x - 0.1 }, enabled: placement.rangeX > 0 },
    { label: '오른쪽으로', icon: '→', next: { x: transform.x + 0.1 }, enabled: placement.rangeX > 0 },
    { label: '위로', icon: '↑', next: { y: transform.y - 0.1 }, enabled: placement.rangeY > 0 },
    { label: '아래로', icon: '↓', next: { y: transform.y + 0.1 }, enabled: placement.rangeY > 0 },
  ]

  return (
    <div className="studio editor">
      <div className="strip" ref={strip}>
        <StripCanvas frame={frame} photos={photos} bw={bw} label={frame.name + ' 네컷 미리보기'} />
        {slots.map((_, index) => (
          <button key={index} type="button" className="cut-slot" aria-label={`${index + 1}번째 컷 선택`}
            aria-pressed={selected === index} disabled={printing} onClick={() => setSelected(index)}
            onPointerDown={(event) => startDrag(event, index)} onPointerMove={moveDrag}
            onPointerUp={stopDrag} onPointerCancel={stopDrag} style={slotStyle(index)} />
        ))}
      </div>
      <section className="machine">
        <h1>사진 위치를 맞춰요</h1>
        <p>컷을 누르고 끌어서 옮겨요.</p>
        <fieldset className="editor-controls" disabled={printing}>
          <h2 aria-live="polite">{selected + 1}번째 컷</h2>
          <div className="zoom-row">
            <button type="button" className="key" aria-label="축소" disabled={transform.zoom <= 1} onClick={() => update({ zoom: transform.zoom - 0.1 })}>−</button>
            <input type="range" min={1} max={maxZoom} step={0.05} value={transform.zoom} aria-label="확대 정도"
              aria-valuetext={Math.round(transform.zoom * 100) + '%'} onChange={(event) => update({ zoom: event.target.valueAsNumber })} />
            <button type="button" className="key" aria-label="확대" disabled={transform.zoom >= maxZoom} onClick={() => update({ zoom: transform.zoom + 0.1 })}>+</button>
          </div>
          <div className="key-row">
            {nudges.map(({ label, icon, next, enabled }) => (
              <button key={label} type="button" className="key" aria-label={label + ' 이동'} disabled={!enabled} onClick={() => update(next)}>{icon}</button>
            ))}
            <button type="button" className="key" onClick={() => update(defaultTransform)}>처음 위치로</button>
          </div>
          <div className="key-row">
            <button type="button" className="key" disabled={selected === 0} onClick={() => move(selected - 1)}>앞 컷과 바꾸기</button>
            <button type="button" className="key" disabled={selected === photos.length - 1} onClick={() => move(selected + 1)}>뒤 컷과 바꾸기</button>
          </div>
        </fieldset>
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="editor-footer">
          <Link className="line-link" to={'/studio/' + frame.id}>컷 다시 찍기</Link>
          <button type="button" className="button primary" disabled={printing} onClick={() => void print()}>{printing ? '뽑는 중이에요' : '사진 뽑기'}</button>
        </div>
      </section>
    </div>
  )
}
