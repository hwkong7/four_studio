import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ErrorState, LoadingState } from '../components/Catalog'
import { drawComposition, frameHeight, frameWidth, loadFrameArtwork, photoPlacement, renderPng, slots } from '../lib/studio/composition'
import { useStudioStore } from '../store/studio'
import { defaultTransform } from '../types/studio'
import type { PhotoTransform } from '../types/studio'
import { MissingWork, useStudioFrame } from './StudioLayout'

const maxZoom = 3
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function resultFileName() {
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format().replaceAll('-', '')
  return `four-studio-${date}-${crypto.randomUUID().slice(0, 8)}.png`
}

export function EditorPage() {
  const frame = useStudioFrame()
  const navigate = useNavigate()
  const { photos, setTransform, swapPhotos, setResult } = useStudioStore()
  const [selected, setSelected] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number; transform: PhotoTransform } | null>(null)
  const artwork = useQuery({
    queryKey: ['studio', 'artwork', frame.imageUrl],
    queryFn: ({ signal }) => loadFrameArtwork(frame.imageUrl, signal),
    staleTime: Infinity,
  })
  const photo = photos[selected]
  const ready = photos.every(Boolean)

  useEffect(() => {
    if (!canvas.current || !artwork.data) return
    try {
      drawComposition(canvas.current, artwork.data, photos)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '사진을 합성하지 못했어요.')
    }
  }, [artwork.data, photos])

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
    const width = canvas.current?.getBoundingClientRect().width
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

  async function finish() {
    if (!artwork.data) return
    setSaving(true)
    setError('')
    try {
      const blob = await renderPng(artwork.data, photos)
      setResult({ frameId: frame.id, blob, fileName: resultFileName() })
      void navigate(`/studio/${frame.id}/result`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'PNG를 만들지 못했어요.')
      setSaving(false)
    }
  }

  const nudges = [
    { label: '왼쪽으로', icon: '←', next: { x: transform.x - 0.1 }, enabled: placement.rangeX > 0 },
    { label: '오른쪽으로', icon: '→', next: { x: transform.x + 0.1 }, enabled: placement.rangeX > 0 },
    { label: '위로', icon: '↑', next: { y: transform.y - 0.1 }, enabled: placement.rangeY > 0 },
    { label: '아래로', icon: '↓', next: { y: transform.y + 0.1 }, enabled: placement.rangeY > 0 },
  ]

  return (
    <div className="studio-layout">
      <div className="strip">
        <canvas ref={canvas} role="img" aria-label={frame.name + ' 네컷 미리보기'} />
        {slots.map((slot, index) => (
          <button key={index} type="button" className="strip-slot" aria-label={`${index + 1}번째 컷 선택`}
            aria-pressed={selected === index} disabled={saving} onClick={() => setSelected(index)}
            onPointerDown={(event) => startDrag(event, index)} onPointerMove={moveDrag}
            onPointerUp={stopDrag} onPointerCancel={stopDrag}
            style={{
              left: slot.x / frameWidth * 100 + '%', top: slot.y / frameHeight * 100 + '%',
              width: slot.width / frameWidth * 100 + '%', height: slot.height / frameHeight * 100 + '%',
            }} />
        ))}
      </div>
      <section className="studio-panel">
        <h1>사진 위치를 맞춰주세요</h1>
        <p>컷을 누른 뒤 끌어서 옮기거나, 아래 버튼으로 조절하세요.</p>
        <fieldset className="editor-controls" disabled={saving}>
          <h2 aria-live="polite">{selected + 1}번째 컷</h2>
          <div className="zoom-row">
            <button type="button" className="button outline" aria-label="축소" disabled={transform.zoom <= 1} onClick={() => update({ zoom: transform.zoom - 0.1 })}>−</button>
            <input type="range" min={1} max={maxZoom} step={0.05} value={transform.zoom} aria-label="확대"
              aria-valuetext={Math.round(transform.zoom * 100) + '%'} onChange={(event) => update({ zoom: event.target.valueAsNumber })} />
            <button type="button" className="button outline" aria-label="확대" disabled={transform.zoom >= maxZoom} onClick={() => update({ zoom: transform.zoom + 0.1 })}>+</button>
          </div>
          <div className="cut-controls">
            {nudges.map(({ label, icon, next, enabled }) => (
              <button key={label} type="button" className="button outline" aria-label={label + ' 이동'} disabled={!enabled} onClick={() => update(next)}>{icon}</button>
            ))}
            <button type="button" className="button outline" onClick={() => update(defaultTransform)}>처음 위치로</button>
          </div>
          <div className="cut-controls">
            <button type="button" className="button outline" disabled={selected === 0} onClick={() => move(selected - 1)}>앞 컷과 바꾸기</button>
            <button type="button" className="button outline" disabled={selected === photos.length - 1} onClick={() => move(selected + 1)}>뒤 컷과 바꾸기</button>
          </div>
        </fieldset>
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="studio-actions">
          <Link className="button outline" to={'/studio/' + frame.id}>사진 교체</Link>
          <button type="button" className="button primary" disabled={saving} onClick={() => void finish()}>{saving ? '만드는 중' : '완성하기'}</button>
        </div>
      </section>
    </div>
  )
}
