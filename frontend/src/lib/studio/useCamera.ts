import { useEffect, useEffectEvent, useState } from 'react'

export interface CameraProblem {
  title: string
  help: string
}

function cameraProblem(error: unknown): CameraProblem {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return { title: '카메라 권한이 꺼져 있어요', help: '주소창의 카메라 표시를 눌러 허용해주세요' }
  if (name === 'NotFoundError') return { title: '사용할 수 있는 카메라가 없어요', help: '가진 사진을 올려주세요' }
  if (name === 'NotReadableError') return { title: '다른 앱이 카메라를 쓰고 있어요', help: '그 앱을 닫고 다시 켜주세요' }
  return { title: '카메라를 켜지 못했어요', help: '다시 켜거나 가진 사진을 올려주세요' }
}

// on인 동안만 카메라를 켜고, 화면을 벗어나면 끈다.
export function useCamera(on: boolean, onProblem: (problem: CameraProblem) => void) {
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [mirrored, setMirrored] = useState(true)
  const [canSwitch, setCanSwitch] = useState(false)
  const report = useEffectEvent(onProblem)

  useEffect(() => {
    if (!on) return
    let opened: MediaStream | undefined
    let active = true

    function stop(problem?: CameraProblem) {
      active = false
      opened?.getTracks().forEach((track) => track.stop())
      setStream(null)
      if (problem) report(problem)
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        stop({ title: '이 브라우저에서는 카메라를 쓸 수 없어요', help: '가진 사진을 올려주세요' })
        return
      }
      try {
        const media = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        })
        if (!active) { // 권한 창이 떠 있는 동안 화면을 벗어난 경우
          media.getTracks().forEach((track) => track.stop())
          return
        }
        opened = media
        const [track] = media.getVideoTracks()
        track.addEventListener('ended', () => {
          if (active) stop({ title: '카메라 연결이 끊겼어요', help: '다시 켜면 이어서 찍을 수 있어요' })
        })
        setMirrored((track.getSettings().facingMode ?? facing) === 'user')
        setStream(media)
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        if (active) setCanSwitch(devices.filter(({ kind }) => kind === 'videoinput').length > 1)
      } catch (error) {
        if (active) stop(cameraProblem(error))
      }
    }

    function handleVisibility() {
      // 권한 창을 기다리는 동안에는 건드리지 않고, 켜진 카메라만 끈다.
      if (document.hidden && active && opened) stop({ title: '다른 화면으로 이동해서 카메라를 껐어요', help: '다시 켜면 이어서 찍을 수 있어요' })
    }

    document.addEventListener('visibilitychange', handleVisibility)
    void start()
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      stop()
    }
  }, [on, facing])

  return { stream, mirrored, canSwitch, switchCamera: () => setFacing(facing === 'user' ? 'environment' : 'user') }
}

export type Camera = ReturnType<typeof useCamera>
