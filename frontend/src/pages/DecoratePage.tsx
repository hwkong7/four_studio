import { Icon } from '../components/Icon'
import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { Link } from 'react-router'
import { collectionsQuery, framesQuery } from '../api/catalog'
import { entitlementsQuery } from '../api/payments'
import { LoadingState } from '../components/Catalog'
import { StripCanvas } from '../components/Strip'
import { currentFrame, frameAvailable } from '../lib/catalog'
import { frameHeight, frameWidth } from '../lib/studio/composition'
import { isStickerKind, stickerKinds, stickerName, stickerUrl } from '../lib/studio/stickers'
import type { StickerKind } from '../lib/studio/stickers'
import { usePrint } from '../lib/studio/usePrint'
import { paymentsOpen } from '../lib/toss'
import { useAuthStore } from '../store/auth'
import { useStudioStore } from '../store/studio'
import type { Sticker } from '../types/studio'
import { MissingWork } from './StudioLayout'

const maxStickers = 30
const newSize = 30
const minSize = 10
const maxSize = 90
const keyStep = 2
const turnStep = 15
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

// 프레임 좌표를 네컷 위의 % 위치로 바꾼다. 스티커 가운데가 (x, y)에 오도록 옮기고 돌린다.
const stickerStyle = ({ x, y, size, rotation }: Sticker): CSSProperties => ({
  left: x / frameWidth * 100 + '%',
  top: y / frameHeight * 100 + '%',
  width: size / frameWidth * 100 + '%',
  transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
})

// move: 스티커 옮기기, turn: 오른쪽 아래 손잡이로 크기와 방향 바꾸기
interface Gesture {
  mode: 'move' | 'turn'
  x: number
  y: number
  centerX: number
  centerY: number
  sticker: Sticker
}

// 꾸미기: 고른 프레임 위에 스티커를 붙이고 옮기고 돌린다.
export function DecoratePage() {
  const collections = useQuery(collectionsQuery)
  const frames = useQuery(framesQuery)
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const entitlements = useQuery({ ...entitlementsQuery, enabled: loggedIn && paymentsOpen })
  const { frameId, photos, bw, stickers, addSticker, updateSticker, removeSticker, clearStickers } = useStudioStore()
  const { print, printing, error } = usePrint()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const paper = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)

  if (!photos.every(Boolean)) return <MissingWork message="꾸밀 사진이 네 장 필요해요" />
  if (!collections.data || !frames.data) {
    return collections.isError || frames.isError ? <BackToFrames /> : <LoadingState />
  }

  // 프레임 고르기 화면과 같은 기준으로, 지금 쓸 수 있는 프레임인지 다시 확인한다.
  const frame = currentFrame(frames.data, frameId)
  const collection = collections.data.find(({ id }) => id === frame?.collectionId)
  const locked = !!collection && collection.price > 0 &&
    !entitlements.data?.some(({ collectionId }) => collectionId === collection.id)
  if (locked && entitlements.isLoading) return <LoadingState />
  if (!frame || !collection || locked || !frameAvailable(collection)) return <BackToFrames />

  const selected = stickers.find(({ id }) => id === selectedId)

  // 새 스티커는 가운데쯤에 붙인다. 여러 개를 연달아 붙여도 겹치지 않게 조금씩 비켜 놓는다.
  function add(kind: StickerKind) {
    if (stickers.length >= maxStickers) return
    const shift = (stickers.length % 5 - 2) * 6
    const sticker = { id: crypto.randomUUID(), kind, x: frameWidth / 2 + shift, y: frameHeight / 2 + shift, size: newSize, rotation: 0 }
    addSticker(sticker)
    setSelectedId(sticker.id)
  }

  function remove(id: string) {
    removeSticker(id)
    setSelectedId(null)
  }

  function change(sticker: Sticker, next: Partial<Sticker>) {
    const merged = { ...sticker, ...next }
    updateSticker(sticker.id, {
      x: clamp(merged.x, 0, frameWidth),
      y: clamp(merged.y, 0, frameHeight),
      size: clamp(merged.size, minSize, maxSize),
      rotation: (merged.rotation % 360 + 360) % 360,
    })
  }

  // 손가락이나 마우스를 누른 곳과 스티커 가운데(화면 좌표)를 기억해 둔다.
  function startGesture(event: PointerEvent<HTMLElement>, sticker: Sticker, mode: Gesture['mode']) {
    if (!event.isPrimary || !paper.current) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    const rect = paper.current.getBoundingClientRect()
    gesture.current = {
      mode, sticker, x: event.clientX, y: event.clientY,
      centerX: rect.left + sticker.x / frameWidth * rect.width,
      centerY: rect.top + sticker.y / frameHeight * rect.height,
    }
    setSelectedId(sticker.id)
  }

  // 옮기기는 움직인 거리만큼, 손잡이는 가운데에서 멀어진 비율만큼 키우고 돌아간 각도만큼 돌린다.
  function moveGesture(event: PointerEvent<HTMLElement>) {
    const start = gesture.current
    if (!start || !event.isPrimary || !paper.current) return
    if (start.mode === 'move') {
      const unit = frameWidth / paper.current.getBoundingClientRect().width
      change(start.sticker, { x: start.sticker.x + (event.clientX - start.x) * unit, y: start.sticker.y + (event.clientY - start.y) * unit })
      return
    }
    const from = Math.hypot(start.x - start.centerX, start.y - start.centerY)
    const to = Math.hypot(event.clientX - start.centerX, event.clientY - start.centerY)
    const turned = Math.atan2(event.clientY - start.centerY, event.clientX - start.centerX) -
      Math.atan2(start.y - start.centerY, start.x - start.centerX)
    change(start.sticker, { size: from ? start.sticker.size * to / from : start.sticker.size, rotation: start.sticker.rotation + turned * 180 / Math.PI })
  }

  function stopGesture() {
    gesture.current = null
  }

  // 고른 스티커는 방향키로 옮기고, Delete 키로 뗀다.
  function keyDown(event: KeyboardEvent, sticker: Sticker) {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      remove(sticker.id)
      return
    }
    const arrow = arrows[event.key]
    if (!arrow) return
    event.preventDefault()
    change(sticker, { x: sticker.x + arrow[0] * keyStep, y: sticker.y + arrow[1] * keyStep })
  }

  const gestureEvents = { onPointerMove: moveGesture, onPointerUp: stopGesture, onPointerCancel: stopGesture }

  return (
    <div className="studio decorate">
      <div className="decorate-paper" ref={paper} onPointerDown={() => setSelectedId(null)}>
        <div className="strip">
          <StripCanvas frame={frame} photos={photos} bw={bw} label={frame.name + ' 프레임에 담은 네컷'} />
          {stickers.filter(({ kind }) => isStickerKind(kind)).map((sticker) => (
            <img key={sticker.id} className="sticker" src={stickerUrl(sticker.kind as StickerKind)} alt="" draggable={false}
              style={stickerStyle(sticker)} onPointerDown={(event) => startGesture(event, sticker, 'move')} {...gestureEvents} />
          ))}
        </div>
        {selected && (
          <div className="sticker-box" style={stickerStyle(selected)} role="group" tabIndex={0}
            aria-label="고른 스티커. 끌거나 방향키로 옮기고, Delete 키로 떼요."
            onPointerDown={(event) => startGesture(event, selected, 'move')} onKeyDown={(event) => keyDown(event, selected)} {...gestureEvents}>
            <button type="button" className="sticker-delete" aria-label="스티커 떼기"
              onPointerDown={(event) => event.stopPropagation()} onClick={() => remove(selected.id)}><Icon name="close" /></button>
            <span className="sticker-turn" aria-hidden="true" onPointerDown={(event) => startGesture(event, selected, 'turn')} {...gestureEvents}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5" />
              </svg>
            </span>
          </div>
        )}
      </div>
      <section className="machine">
        <div className="editor-title">
          <h1>스티커로 꾸며요</h1>
          <p>누르면 붙어요. 끌어서 옮기고, 오른쪽 아래 손잡이로 크기와 방향을 바꿔요. 안 붙여도 괜찮아요.</p>
        </div>
        <ul className="sticker-shelf" aria-label="스티커">
          {stickerKinds.map((kind) => <li key={kind}>
            <button type="button" aria-label={stickerName(kind) + ' 붙이기'} disabled={stickers.length >= maxStickers} onClick={() => add(kind)}>
              <img src={stickerUrl(kind)} alt="" draggable={false} />
            </button>
          </li>)}
        </ul>
        {stickers.length >= maxStickers && <p className="notice" role="status">스티커는 {maxStickers}개까지 붙일 수 있어요.</p>}
        {selected
          ? <div className="editor-order">
            <b>고른 스티커</b>
            <button type="button" className="key" disabled={selected.size <= minSize} onClick={() => change(selected, { size: selected.size - 4 })}>작게</button>
            <button type="button" className="key" disabled={selected.size >= maxSize} onClick={() => change(selected, { size: selected.size + 4 })}>크게</button>
            <button type="button" className="key" aria-label="왼쪽으로 돌리기" onClick={() => change(selected, { rotation: selected.rotation - turnStep })}>↺</button>
            <button type="button" className="key" aria-label="오른쪽으로 돌리기" onClick={() => change(selected, { rotation: selected.rotation + turnStep })}>↻</button>
            <button type="button" className="line-link" onClick={() => remove(selected.id)}><Icon name="trash" />떼기</button>
          </div>
          : <div className="editor-order">
            <b>붙인 스티커</b>
            <span>{stickers.length ? stickers.length + '개' : '아직 없어요'}</span>
            <button type="button" className="line-link" disabled={!stickers.length} onClick={clearStickers}>모두 떼기</button>
          </div>}
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="editor-footer">
          <Link className="line-link" to="/studio/frames">프레임 다시 고르기</Link>
          <button type="button" className="button primary" disabled={printing} onClick={() => void print(frame)}>
            {printing ? '만드는 중이에요' : '완성하기'}
          </button>
        </div>
      </section>
    </div>
  )
}

// 프레임을 불러오지 못했거나 지금 쓸 수 없는 프레임이면 프레임 고르기로 돌려보낸다.
function BackToFrames() {
  return <section className="state-panel">
    <h1>프레임을 먼저 골라주세요</h1>
    <p>고른 사진과 붙인 스티커는 그대로 있어요.</p>
    <Link className="button primary" to="/studio/frames">프레임 고르러 가기</Link>
  </section>
}
