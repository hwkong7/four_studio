import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toStudioPhoto } from '../lib/studio/gallery'
import { playBeep, playShutter } from '../lib/studio/sound'
import type { Camera, CameraProblem } from '../lib/studio/useCamera'
import { useStudioStore } from '../store/studio'
import { SHOT_COUNT } from '../types/studio'
import { cameraStuck, CameraView } from './CameraView'
import { CutCanvas } from './Cut'

const nextCutDelay = 1100
const maxRetries = 5

// 켜진 카메라로 여덟 컷을 이어 찍는다.
export function CameraCapture({ camera, timer, onStop, onDone }: {
  camera: Camera
  timer: number
  onStop: (problem?: CameraProblem) => void
  onDone: () => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const { shots, bw, addShots } = useStudioStore()
  const [count, setCount] = useState<number | null>(null)
  const [retry, setRetry] = useState(0)
  const [waiting, setWaiting] = useState(false)
  const [flash, setFlash] = useState(0)
  const retries = useRef(0)
  const done = shots.length >= SHOT_COUNT

  function shoot() {
    const source = video.current
    const track = camera.stream?.getVideoTracks()[0]
    // 화면이 잠깐 멈췄으면 1초 뒤에 다시 찍고, 계속 멈춰 있으면 알린다.
    if (!source?.videoWidth || source.paused || track?.muted) {
      if (++retries.current > maxRetries) {
        onStop({ title: '카메라 화면이 멈췄어요', help: '카메라를 다시 켜거나 다른 카메라를 골라주세요' })
        return
      }
      void source?.play().catch(() => undefined)
      setRetry((value) => value + 1)
      setCount(1)
      return
    }
    retries.current = 0
    try {
      // 전면 카메라는 미리보기에 보이는 방향 그대로 저장한다.
      addShots([toStudioPhoto(source, source.videoWidth, source.videoHeight, '촬영한 사진', camera.mirrored)])
      playShutter()
      setFlash((value) => value + 1)
      setWaiting(true)
    } catch {
      onStop({ title: '촬영하지 못했어요', help: '카메라를 다시 켜주세요' })
    }
  }

  const tick = useEffectEvent((current: number) => {
    if (current > 1) {
      setCount(current - 1)
      return
    }
    setCount(null)
    shoot()
  })

  // 숫자가 화면에 뜰 때마다 삑 소리를 내고, 1초 뒤에 다음 숫자로 넘어간다.
  useEffect(() => {
    if (count === null) return
    playBeep()
    const id = window.setTimeout(() => tick(count), 1000)
    return () => window.clearTimeout(id)
  }, [count, retry])

  const startNextCut = useEffectEvent(() => {
    setWaiting(false)
    if (done) onDone()
    else setCount(timer)
  })

  // 한 컷을 찍으면 잠깐 쉬었다가 다음 컷을 이어서 찍는다.
  useEffect(() => {
    if (!waiting) return
    const id = window.setTimeout(() => startNextCut(), nextCutDelay)
    return () => window.clearTimeout(id)
  }, [waiting])

  return (
    <div className="shooting">
      <div className="shooting-top">
        <div className="shooting-title">
          <h1 aria-live="polite">{done ? '다 찍었어요' : `${shots.length + 1}번째 컷이에요`}</h1>
          <p>모두 여덟 번 찍어요. 매번 다른 포즈로!</p>
        </div>
        <div className="shooting-count" role="timer" aria-live="assertive">{done ? '끝' : count ?? timer}</div>
        <button type="button" className="button shooting-stop" onClick={() => onStop()}>그만 찍기</button>
      </div>
      <div className="shooting-screen">
        {/* 카메라 전환은 테스트 화면에서만 한다. */}
        <CameraView camera={camera} bw={bw} video={video} locked onReady={() => setCount(timer)}
          onStuck={() => onStop(cameraStuck)}>
          {flash > 0 && <span key={flash} className="camera-flash" />}
        </CameraView>
      </div>
      <ol className="shooting-cuts" aria-label={`${SHOT_COUNT}컷 중 ${shots.length}컷 찍음`}>
        {Array.from({ length: SHOT_COUNT }, (_, index) => <li key={index} className={index === shots.length ? 'next' : undefined}>
          {shots[index] ? <CutCanvas photo={shots[index]} bw={bw} /> : index + 1}
        </li>)}
      </ol>
    </div>
  )
}
