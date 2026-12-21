import { useEffect, useEffectEvent, useState } from 'react'

// 카메라를 켜지 못했을 때 보여줄 안내
export interface CameraProblem {
  title: string
  help: string
}

// 브라우저 오류 이름에 맞는 안내 문구를 고른다.
function cameraProblem(error: unknown): CameraProblem {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return { title: '카메라 권한이 꺼져 있어요', help: '주소창의 카메라 표시를 눌러 허용해주세요' }
  if (name === 'NotFoundError') return { title: '사용할 수 있는 카메라가 없어요', help: '가진 사진을 올려주세요' }
  if (name === 'NotReadableError') return { title: '다른 앱이 카메라를 쓰고 있어요', help: '그 앱을 닫거나 다른 카메라를 골라주세요' }
  return { title: '카메라를 켜지 못했어요', help: '다시 켜거나 가진 사진을 올려주세요' }
}

const storageKey = 'four-studio-camera'
// 휴대폰에서는 전면·후면만 바꾸고, 컴퓨터에서는 연결된 카메라 목록에서 고른다.
const onPhone = window.matchMedia('(pointer: coarse)').matches
// 컴퓨터에 연결된 휴대폰 카메라. 내장 카메라가 있으면 먼저 켜지 않는다.
const phoneCamera = /phone|galaxy|android|pixel|windows virtual camera|연결된 카메라|휴대폰/i

// 연결된 카메라 목록
async function listCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [])
  return devices.filter(({ kind }) => kind === 'videoinput')
}

// 컴퓨터에서 처음 켤 카메라를 고른다. 저장해 둔 카메라가 있으면 그것을, 없으면 내장 카메라를 먼저 쓴다.
function pickCamera(cameras: MediaDeviceInfo[], chosen: string | null) {
  if (onPhone) return
  const saved = cameras.find(({ deviceId }) => deviceId && deviceId === chosen)
  if (saved) return saved.deviceId
  // 이름은 카메라를 한 번 허용한 뒤에만 보인다.
  if (!cameras.some(({ label }) => phoneCamera.test(label))) return
  return cameras.find(({ label }) => label && !phoneCamera.test(label))?.deviceId
}

// on인 동안만 카메라를 켜고, 화면을 벗어나면 끈다.
export function useCamera(on: boolean, onProblem: (problem: CameraProblem) => void) {
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [chosen, setChosen] = useState(() => localStorage.getItem(storageKey))
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [cameraId, setCameraId] = useState('')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [mirrored, setMirrored] = useState(true)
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

    function open(deviceId?: string) {
      return navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: facing } }),
          width: { ideal: 1920 }, height: { ideal: 1080 },
        },
      })
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        stop({ title: '이 브라우저에서는 카메라를 쓸 수 없어요', help: '가진 사진을 올려주세요' })
        return
      }
      try {
        const wanted = pickCamera(await listCameras(), chosen)
        if (!active) return
        let media = await open(wanted)
        const found = await listCameras()
        const better = pickCamera(found, chosen)
        if (active && better && better !== media.getVideoTracks()[0].getSettings().deviceId) {
          media.getTracks().forEach((track) => track.stop())
          media = await open(better)
        }
        if (!active) { // 권한 창이 떠 있는 동안 화면을 벗어난 경우
          media.getTracks().forEach((track) => track.stop())
          return
        }
        opened = media
        const [track] = media.getVideoTracks()
        const settings = track.getSettings()
        track.addEventListener('ended', () => {
          if (active) stop({ title: '카메라 연결이 끊겼어요', help: '다시 켜면 이어서 찍을 수 있어요' })
        })
        setMirrored((settings.facingMode ?? facing) === 'user')
        setCameras(found)
        setCameraId(settings.deviceId ?? '')
        setStream(media)
      } catch (error) {
        if (!active) return
        stop(cameraProblem(error))
        setCameras(await listCameras())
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
  }, [on, facing, chosen])

  return {
    stream, mirrored,
    canSwitch: onPhone && cameras.length > 1,
    switchCamera: () => setFacing(facing === 'user' ? 'environment' : 'user'),
    cameras: onPhone ? [] : cameras.filter(({ deviceId, label }) => deviceId && label),
    cameraId: on && stream ? cameraId : chosen ?? cameraId,
    chooseCamera: (deviceId: string) => {
      localStorage.setItem(storageKey, deviceId)
      setChosen(deviceId)
    },
  }
}

export type Camera = ReturnType<typeof useCamera>
