import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { CutCanvas, PlainStrip } from '../components/Cut'
import { slotStyle } from '../components/Strip'
import { photoPlacement, slots } from '../lib/studio/composition'
import { useStudioStore } from '../store/studio'
import { defaultTransform } from '../types/studio'
import type { PhotoTransform } from '../types/studio'
import { MissingWork } from './StudioLayout'

const maxZoom = 3
const keyStep = 0.1
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

// 사진 다듬기: 칸마다 확대·이동, 순서 바꾸기
export function EditorPage() {
  const { photos, bw, setTransform, swapPhotos } = useStudioStore()
  const [selected, setSelected] = useState(0)
  const drag = useRef<{ x: number; y: number; transform: PhotoTransform } | null>(null)
  const navigate = useNavigate()
  const photo = photos[selected]
  const ready = photos.every(Boolean)

  if (!ready || !photo) return <MissingWork message="다듬을 사진이 네 장 필요해요" />

  const { transform } = photo
  const placement = photoPlacement(photo, slots[selected])
  const changed = transform.x !== 0 || transform.y !== 0 || transform.zoom !== 1

  // 확대·이동 값을 범위 안으로 맞춰 저장한다.
  function update(next: Partial<PhotoTransform>) {
    const merged = { ...transform, ...next }
    setTransform(selected, {
      x: clamp(merged.x, -1, 1), y: clamp(merged.y, -1, 1), zoom: clamp(merged.zoom, 1, maxZoom),
    })
  }

  // 사진을 끌어서 위치를 옮긴다 (마우스, 터치 모두 Pointer 이벤트로 처리)
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, y: event.clientY, transform }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start || !event.isPrimary) return
    const unit = slots[selected].width / event.currentTarget.getBoundingClientRect().width
    update({
      x: placement.rangeX ? start.transform.x + (event.clientX - start.x) * unit / placement.rangeX : start.transform.x,
      y: placement.rangeY ? start.transform.y + (event.clientY - start.y) * unit / placement.rangeY : start.transform.y,
    })
  }

  function stopDrag() {
    drag.current = null
  }

  // 키보드 방향키로도 옮길 수 있다.
  function moveByKey(event: KeyboardEvent) {
    const arrow = arrows[event.key]
    if (!arrow) return
    event.preventDefault()
    update({ x: transform.x + arrow[0] * keyStep, y: transform.y + arrow[1] * keyStep })
  }

  // 다듬기를 건너뛴다: 네 칸 모두 처음 배치로 두고 프레임 고르기로 넘어간다.
  function skip() {
    photos.forEach((_, index) => setTransform(index, defaultTransform))
    void navigate('/studio/frames')
  }

  // 고른 칸과 다른 칸의 사진 자리를 바꾼다.
  function reorder(to: number) {
    swapPhotos(selected, to)
    setSelected(to)
  }

  return (
    <div className="studio editor">
      <PlainStrip photos={photos} bw={bw}>
        {slots.map((_, index) => (
          <button key={index} type="button" className="cut-slot" aria-label={`${index + 1}번째 사진 다듬기`}
            aria-pressed={selected === index} onClick={() => setSelected(index)} style={slotStyle(index)} />
        ))}
      </PlainStrip>
      <section className="machine">
        <div className="editor-title">
          <div>
            <h1>{selected + 1}번째 사진 다듬기</h1>
            <p>다듬기 싫으면 건너뛰기를 눌러 그대로 넘어가요.</p>
          </div>
          <button type="button" className="key" onClick={skip}>다듬기 건너뛰기</button>
        </div>
        <div className="crop" role="group" tabIndex={0} aria-label="사진 위치. 끌거나 방향키로 옮겨요."
          onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag} onKeyDown={moveByKey}>
          <CutCanvas photo={photo} bw={bw} />
          <span>사진을 끌어서 옮겨요</span>
        </div>
        <label className="size">
          <b>사진 크기</b>
          <span>작게</span>
          <input type="range" min={1} max={maxZoom} step={0.05} value={transform.zoom} aria-label="사진 크기"
            aria-valuetext={Math.round(transform.zoom * 100) + '%'} onChange={(event) => update({ zoom: event.target.valueAsNumber })} />
          <span>크게</span>
        </label>
        <div className="editor-order">
          <b>사진 순서</b>
          <button type="button" className="key" disabled={selected === 0} onClick={() => reorder(selected - 1)}>한 칸 위로</button>
          <button type="button" className="key" disabled={selected === photos.length - 1} onClick={() => reorder(selected + 1)}>한 칸 아래로</button>
          <button type="button" className="line-link" disabled={!changed} onClick={() => update(defaultTransform)}>처음대로 되돌리기</button>
        </div>
        <div className="editor-footer">
          <Link className="line-link" to="/studio/pick">사진 다시 고르기</Link>
          <Link className="button primary" to="/studio/frames">다음</Link>
        </div>
      </section>
    </div>
  )
}
