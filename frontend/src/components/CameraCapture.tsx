import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toStudioPhoto } from '../lib/studio/gallery'
import { sampleCuts } from '../lib/studio/samples'
import { useStudioStore } from '../store/studio'
import type { StudioPhoto } from '../types/studio'

const timers = [3, 5, 10]
const nextCutDelay = 1100

function cameraError(error: unknown) {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return '카메라 권한이 꺼져 있어요. 브라우저 설정에서 허용하거나 가진 사진을 올려주세요.'
  if (name === 'NotFoundError') return '사용할 수 있는 카메라가 없어요. 가진 사진을 올려주세요.'
  if (name === 'NotReadableError') return '다른 앱이 카메라를 쓰고 있어요. 그 앱을 닫고 다시 시작하거나 가진 사진을 올려주세요.'
  return '카메라를 켜지 못했어요. 다시 시작하거나 가진 사진을 올려주세요.'
}

export function CameraCapture({ cut, label, keepGoing, onCapture }: {
  cut: number
  label: string
  keepGoing: boolean
  onCapture: (photo: StudioPhoto) => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const startWhenReady = useRef(false)
  const { bw, setBw } = useStudioStore()
  const [on, setOn] = useState(false)
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [mirrored, setMirrored] = useState(true)
  const [canSwitch, setCanSwitch] = useState(false)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  const [timer, setTimer] = useState(3)
  const [count, setCount] = useState<number | null>(null)
  const [waiting, setWaiting] = useState(false)
  const [flash, setFlash] = useState(0)

  useEffect(() => {
    if (!on) return
    let stream: MediaStream | undefined
    let active = true

    function stop(reason = '') {
      active = false
      stream?.getTracks().forEach((track) => track.stop())
      if (reason) {
        setReady(false)
        setCount(null)
        setWaiting(false)
        setOn(false)
        setMessage(reason)
      }
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        stop('이 브라우저에서는 카메라를 쓸 수 없어요. 가진 사진을 올려주세요.')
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
          if (active) stop('카메라 연결이 끊겼어요. 다시 시작해주세요.')
        })
        setMirrored((track.getSettings().facingMode ?? facing) === 'user')
        if (video.current) video.current.srcObject = opened
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        if (active) setCanSwitch(devices.filter(({ kind }) => kind === 'videoinput').length > 1)
      } catch (error) {
        if (active) stop(cameraError(error))
      }
    }

    function handleVisibility() {
      // 권한 창을 기다리는 동안에는 건드리지 않고, 켜진 카메라만 끈다.
      if (document.hidden && active && stream) stop('다른 화면으로 이동해서 카메라를 껐어요.')
    }

    document.addEventListener('visibilitychange', handleVisibility)
    void start()
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      stop()
    }
  }, [on, facing])

  function shoot() {
    const source = video.current
    if (!source?.videoWidth) return
    try {
      // 전면 카메라는 미리보기에 보이는 방향 그대로 저장한다.
      const photo = toStudioPhoto(source, source.videoWidth, source.videoHeight, '촬영한 사진', mirrored)
      setFlash((value) => value + 1)
      setWaiting(keepGoing)
      onCapture(photo)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '촬영하지 못했어요. 다시 시도해주세요.')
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
    setCount(timer)
  })

  // 한 컷을 찍으면 잠깐 쉬었다가 다음 컷을 이어서 찍는다.
  useEffect(() => {
    if (!waiting) return
    const id = window.setTimeout(() => startNextCut(), nextCutDelay)
    return () => window.clearTimeout(id)
  }, [waiting])

  function handleReady() {
    setReady(true)
    if (!startWhenReady.current) return
    startWhenReady.current = false
    setCount(timer)
  }

  const running = count !== null || waiting
  const opening = on && !ready

  function handleShutter() {
    setMessage('')
    if (running) {
      setCount(null)
      setWaiting(false)
    } else if (ready) {
      setCount(timer)
    } else {
      startWhenReady.current = true
      setOn(true)
    }
  }

  function switchCamera() {
    setReady(false)
    setFacing(facing === 'user' ? 'environment' : 'user')
  }

  return (
    <div className="camera" role="group" aria-label="카메라 촬영">
      <div className={'camera-view' + (bw ? ' bw' : '')}>
        {on
          ? <video ref={video} className={mirrored ? 'mirrored' : undefined} autoPlay playsInline muted
            aria-label="카메라 미리보기" onLoadedData={handleReady} />
          : <img className="camera-sample" src={sampleCuts} alt="포즈 예시 그림"
            style={{ left: -(cut % 2) * 100 + '%', top: -Math.floor(cut / 2) * 100 + '%' }} />}
        {opening && <span className="camera-wait" role="status">카메라를 켜는 중이에요</span>}
        {count !== null && <span className="camera-count" role="timer" aria-live="assertive">{count}</span>}
        {flash > 0 && <span key={flash} className="camera-flash" />}
        {canSwitch && ready && !running && <button type="button" className="camera-switch" onClick={switchCamera}>카메라 전환</button>}
      </div>
      {message && <p className="notice" role="alert">{message}</p>}
      <div className="camera-controls">
        <button type="button" className="shutter" disabled={opening} onClick={handleShutter}>
          <i aria-hidden="true" />{running ? '찍기 멈추기' : label}
        </button>
        <div className="camera-options">
          <div className="segment" role="group" aria-label="타이머">
            {timers.map((seconds) => <button key={seconds} type="button" aria-pressed={timer === seconds}
              onClick={() => setTimer(seconds)}>{seconds}초</button>)}
          </div>
          <ToneSwitch bw={bw} onChange={setBw} />
        </div>
      </div>
    </div>
  )
}

export function ToneSwitch({ bw, onChange }: { bw: boolean; onChange: (bw: boolean) => void }) {
  return <div className="segment" role="group" aria-label="사진 색">
    <button type="button" aria-pressed={!bw} onClick={() => onChange(false)}>컬러</button>
    <button type="button" aria-pressed={bw} onClick={() => onChange(true)}>흑백</button>
  </div>
}
