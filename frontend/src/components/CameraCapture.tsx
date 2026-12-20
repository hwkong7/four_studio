import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toStudioPhoto } from '../lib/studio/gallery'
import { CUT_COUNT } from '../types/studio'
import type { StudioPhoto } from '../types/studio'

const timers = [0, 3, 5, 10]

function cameraError(error: unknown) {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return '카메라 권한이 꺼져 있어요. 브라우저 설정에서 허용하거나 앨범에서 골라주세요.'
  if (name === 'NotFoundError') return '사용할 수 있는 카메라가 없어요. 앨범에서 골라주세요.'
  if (name === 'NotReadableError') return '다른 앱이 카메라를 쓰고 있어요. 그 앱을 닫고 다시 켜거나 앨범에서 골라주세요.'
  return '카메라를 켜지 못했어요. 다시 켜거나 앨범에서 골라주세요.'
}

export function CameraCapture({ cut, onCapture, onClose }: {
  cut: number
  onCapture: (photo: StudioPhoto) => void
  onClose: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [attempt, setAttempt] = useState(0)
  const [mirrored, setMirrored] = useState(true)
  const [canSwitch, setCanSwitch] = useState(false)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  const [timer, setTimer] = useState(0)
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'start' })
  }, [])

  useEffect(() => {
    let stream: MediaStream | undefined
    let active = true

    function stop(reason = '') {
      active = false
      stream?.getTracks().forEach((track) => track.stop())
      if (reason) {
        setReady(false)
        setCount(null)
        setMessage(reason)
      }
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        stop('이 브라우저에서는 카메라를 쓸 수 없어요. 앨범에서 골라주세요.')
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
          if (active) stop('카메라 연결이 끊겼어요. 다시 켜주세요.')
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
  }, [facing, attempt])

  function shoot() {
    const source = video.current
    if (!source?.videoWidth) return
    try {
      // 전면 카메라는 미리보기에 보이는 방향 그대로 저장한다.
      onCapture(toStudioPhoto(source, source.videoWidth, source.videoHeight, '촬영한 사진', mirrored))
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

  function restart(nextFacing = facing) {
    setReady(false)
    setMessage('')
    setFacing(nextFacing)
    setAttempt((value) => value + 1)
  }

  const counting = count !== null
  return (
    <div ref={panel} className="camera" role="group" aria-label="카메라 촬영">
      <div className="camera-heading" aria-live="polite">
        <span>{cut + 1}번째 컷</span><strong>{cut + 1}/{CUT_COUNT}</strong>
      </div>
      <div className="camera-view">
        <video ref={video} className={mirrored ? 'mirrored' : undefined} autoPlay playsInline muted
          aria-label="카메라 미리보기" onLoadedData={() => setReady(true)} />
        {!ready && !message && <span className="camera-wait" role="status">카메라를 켜는 중이에요.</span>}
        {counting && <span className="camera-count" role="timer" aria-live="assertive">{count}</span>}
      </div>
      {message && <p className="notice" role="alert">{message}</p>}
      <div className="camera-timer" role="group" aria-label="타이머">
        {timers.map((seconds) => (
          <button key={seconds} type="button" className="button outline" aria-pressed={timer === seconds} disabled={counting}
            onClick={() => setTimer(seconds)}>{seconds ? seconds + '초' : '바로'}</button>
        ))}
      </div>
      <div className="studio-actions">
        {message && !ready
          ? <button type="button" className="button primary" onClick={() => restart()}>카메라 다시 켜기</button>
          : counting
            ? <button type="button" className="button primary" onClick={() => setCount(null)}>타이머 취소</button>
            : <button type="button" className="button primary" disabled={!ready}
              onClick={() => timer ? setCount(timer) : shoot()}>찍기</button>}
        {canSwitch && <button type="button" className="button outline" disabled={counting || !ready}
          onClick={() => restart(facing === 'user' ? 'environment' : 'user')}>카메라 전환</button>}
        <button type="button" className="button outline" onClick={onClose}>닫기</button>
      </div>
    </div>
  )
}
