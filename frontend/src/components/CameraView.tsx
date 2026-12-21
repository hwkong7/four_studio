import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import type { Camera } from '../lib/studio/useCamera'

const readyLimit = 12_000
export const cameraStuck = { title: '카메라 화면이 나오지 않아요', help: '다른 카메라를 고르거나 다시 켜주세요' }

// 미리보기의 잘리는 범위와 좌우 방향은 저장되는 사진과 같다.
// 카메라 미리보기. 12초 안에 화면이 나오지 않으면 onStuck으로 알린다.
export function CameraView({ camera, bw, video, onReady, onStuck, locked = false, children }: {
  camera: Camera
  bw: boolean
  video?: RefObject<HTMLVideoElement | null>
  onReady?: () => void
  onStuck: () => void
  locked?: boolean
  children?: ReactNode
}) {
  const ownVideo = useRef<HTMLVideoElement>(null)
  const ref = video ?? ownVideo
  const { stream } = camera
  const [readyStream, setReadyStream] = useState<MediaStream | null>(null)
  const ready = !!stream && readyStream === stream

  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [ref, stream])

  const giveUp = useEffectEvent(onStuck)
  useEffect(() => {
    if (!stream || ready) return
    const id = window.setTimeout(() => giveUp(), readyLimit)
    return () => window.clearTimeout(id)
  }, [stream, ready])

  return <div className={'camera-view' + (bw ? ' bw' : '')}>
    <video ref={ref} className={camera.mirrored ? 'mirrored' : undefined} autoPlay playsInline muted aria-label="카메라 미리보기"
      onLoadedData={() => {
        setReadyStream(stream)
        onReady?.()
      }} />
    {!ready && <span className="camera-wait" role="status">카메라를 켜는 중이에요</span>}
    {children}
    {camera.canSwitch && ready && !locked && <button type="button" className="camera-switch" onClick={camera.switchCamera}>카메라 전환</button>}
  </div>
}
