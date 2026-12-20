import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toStudioPhoto } from '../lib/studio/gallery'
import { useStudioStore } from '../store/studio'
import { SHOT_COUNT } from '../types/studio'
import { CutCanvas } from './Cut'

export interface CameraProblem {
  title: string
  help: string
}

const nextCutDelay = 1100

function cameraProblem(error: unknown): CameraProblem {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return { title: '카메라 권한이 꺼져 있어요', help: '주소창의 카메라 표시를 눌러 허용해주세요' }
  if (name === 'NotFoundError') return { title: '사용할 수 있는 카메라가 없어요', help: '가진 사진을 올려주세요' }
  if (name === 'NotReadableError') return { title: '다른 앱이 카메라를 쓰고 있어요', help: '그 앱을 닫고 다시 켜주세요' }
  return { title: '카메라를 켜지 못했어요', help: '다시 켜거나 가진 사진을 올려주세요' }
}

// 화면에 나타나면 카메라를 켜서 여덟 컷을 이어 찍고, 사라지면 카메라를 끈다.
export function CameraCapture({ timer, onStop, onDone }: {
  timer: number
  onStop: (problem?: CameraProblem) => void
  onDone: () => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const { shots, bw, addShots } = useStudioStore()
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [mirrored, setMirrored] = useState(true)
  const [canSwitch, setCanSwitch] = useState(false)
  const [ready, setReady] = useState(false)
  const [count, setCount] = useState<number | null>(null)
  const [waiting, setWaiting] = useState(false)
  const [flash, setFlash] = useState(0)
  const done = shots.length >= SHOT_COUNT
  const stopWith = useEffectEvent((problem: CameraProblem) => onStop(problem))

  useEffect(() => {
    let stream: MediaStream | undefined
    let active = true

    function stop(problem?: CameraProblem) {
      active = false
      stream?.getTracks().forEach((track) => track.stop())
      if (problem) stopWith(problem)
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        stop({ title: '이 브라우저에서는 카메라를 쓸 수 없어요', help: '가진 사진을 올려주세요' })
        return
      }
      try {
        const opened = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        })
        if (!active) { // 권한 창이 떠 있는 동안 화면을 벗어난 경우
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        stream = opened
        const [track] = opened.getVideoTracks()
        track.addEventListener('ended', () => {
          if (active) stop({ title: '카메라 연결이 끊겼어요', help: '다시 켜면 이어서 찍을 수 있어요' })
        })
        setMirrored((track.getSettings().facingMode ?? facing) === 'user')
        if (video.current) video.current.srcObject = opened
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        if (active) setCanSwitch(devices.filter(({ kind }) => kind === 'videoinput').length > 1)
      } catch (error) {
        if (active) stop(cameraProblem(error))
      }
    }

    function handleVisibility() {
      // 권한 창을 기다리는 동안에는 건드리지 않고, 켜진 카메라만 끈다.
      if (document.hidden && active && stream) stop({ title: '다른 화면으로 이동해서 카메라를 껐어요', help: '다시 켜면 이어서 찍을 수 있어요' })
    }

    document.addEventListener('visibilitychange', handleVisibility)
    void start()
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      stop()
    }
  }, [facing])

  function shoot() {
    const source = video.current
    if (!source?.videoWidth) return
    try {
      // 전면 카메라는 미리보기에 보이는 방향 그대로 저장한다.
      addShots([toStudioPhoto(source, source.videoWidth, source.videoHeight, '촬영한 사진', mirrored)])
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

  useEffect(() => {
    if (count === null) return
    const id = window.setTimeout(() => tick(count), 1000)
    return () => window.clearTimeout(id)
  }, [count])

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

  function handleReady() {
    setReady(true)
    setCount(timer)
  }

  function switchCamera() {
    setReady(false)
    setCount(null)
    setFacing(facing === 'user' ? 'environment' : 'user')
  }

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
        <div className={'camera-view' + (bw ? ' bw' : '')}>
          <video ref={video} className={mirrored ? 'mirrored' : undefined} autoPlay playsInline muted
            aria-label="카메라 미리보기" onLoadedData={handleReady} />
          {!ready && <span className="camera-wait" role="status">카메라를 켜는 중이에요</span>}
          {flash > 0 && <span key={flash} className="camera-flash" />}
          {canSwitch && ready && !waiting && <button type="button" className="camera-switch" onClick={switchCamera}>카메라 전환</button>}
        </div>
      </div>
      <ol className="shooting-cuts" aria-label={`${SHOT_COUNT}컷 중 ${shots.length}컷 찍음`}>
        {Array.from({ length: SHOT_COUNT }, (_, index) => <li key={index} className={index === shots.length ? 'next' : undefined}>
          {shots[index] ? <CutCanvas photo={shots[index]} bw={bw} /> : index + 1}
        </li>)}
      </ol>
    </div>
  )
}
