import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import dog from '../assets/dog.svg'
import { CameraCapture } from '../components/CameraCapture'
import { cameraStuck, CameraView } from '../components/CameraView'
import { PhotoInput } from '../components/PhotoInput'
import { sampleCuts } from '../lib/studio/samples'
import { useCamera } from '../lib/studio/useCamera'
import type { CameraProblem } from '../lib/studio/useCamera'
import { useUpload } from '../lib/studio/useUpload'
import { useStudioStore } from '../store/studio'
import { CUT_COUNT, SHOT_COUNT } from '../types/studio'
import { confirmReset } from './StudioLayout'

// 셔터 타이머(초)
const timers = [3, 5, 10]

// 촬영 준비: 카메라로 찍기 또는 갤러리에서 사진 올리기
export function StudioPage() {
  const navigate = useNavigate()
  const { shots, bw, setBw, reset } = useStudioStore()
  const { upload, uploading, message } = useUpload()
  const [timer, setTimer] = useState(3)
  const [step, setStep] = useState<'ready' | 'test' | 'shoot'>('ready')
  const [problem, setProblem] = useState<CameraProblem>()
  const full = shots.length >= SHOT_COUNT
  const camera = useCamera(step !== 'ready', stop)
  const testing = step === 'test'

  // 촬영을 멈추고 준비 화면으로 돌아온다. 이유가 있으면 안내를 띄운다.
  function stop(reason?: CameraProblem) {
    setStep('ready')
    setProblem(reason)
  }

  // 카메라 켜기. 이미 찍은 사진이 있으면 버릴지 먼저 묻는다.
  async function openCamera() {
    if (full) {
      if (!await confirmReset()) return
      reset()
    }
    setProblem(undefined)
    setStep('test')
  }

  // 갤러리에서 고른 사진을 불러오고 고르기 화면으로 넘어간다.
  async function load(files: File[]) {
    const { count, notice } = await upload(files)
    if (count) void navigate('/studio/pick', { state: { notice } })
  }

  if (step === 'shoot') {
    return <CameraCapture camera={camera} timer={timer} onStop={stop} onDone={() => void navigate('/studio/pick')} />
  }

  return (
    <div className="inside">
      <section className="machine">
        <h1>{testing ? '화면에 잘 나오나요?' : full ? '여덟 컷을 다 찍었어요' : shots.length ? shots.length + '컷 찍었어요' : '찍을 준비 됐나요?'}</h1>
        {testing ? <CameraView camera={camera} bw={bw} onStuck={() => stop(cameraStuck)} /> : <div className={'camera-view' + (bw ? ' bw' : '')}>
          {problem
            ? <div className="camera-problem" role="alert"><img src={dog} alt="" /><strong>{problem.title}</strong><span>{problem.help}</span></div>
            : <img className="camera-sample" src={sampleCuts} alt="포즈 예시 그림" />}
        </div>}
        {(testing || problem) && camera.cameras.length > 1 && <label className="camera-choice">
          카메라
          <select value={camera.cameraId} onChange={(event) => camera.chooseCamera(event.target.value)}>
            {camera.cameras.map(({ deviceId, label }) => <option key={deviceId} value={deviceId}>{label.replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/i, '')}</option>)}
          </select>
        </label>}
        {testing && <p>보이는 그대로 찍혀요. 얼굴 위치와 밝기를 확인하고 시작하세요.</p>}
        <div className="camera-controls">
          {testing
            ? <button type="button" className="shutter" disabled={!camera.stream || uploading} onClick={() => setStep('shoot')}>
              <i aria-hidden="true" />{shots.length ? '이어서 찍기' : '찍기 시작'}
            </button>
            : <button type="button" className="button primary" disabled={uploading} onClick={() => void openCamera()}>
              {full ? '여덟 컷 다시 찍기' : problem ? '카메라 다시 켜기' : '카메라 켜기'}
            </button>}
          <div className="camera-options">
            <div className="segment" role="group" aria-label="타이머">
              {timers.map((seconds) => <button key={seconds} type="button" aria-pressed={timer === seconds}
                onClick={() => setTimer(seconds)}>{seconds}초</button>)}
            </div>
            <div className="segment" role="group" aria-label="사진 색">
              <button type="button" aria-pressed={!bw} onClick={() => setBw(false)}>컬러</button>
              <button type="button" aria-pressed={bw} onClick={() => setBw(true)}>흑백</button>
            </div>
          </div>
        </div>
        {testing && <button type="button" className="line-link camera-off" onClick={() => stop()}>카메라 끄기</button>}
        {message && <p className="notice" role="alert">{message}</p>}
        {shots.length >= CUT_COUNT && <Link className="button primary" to="/studio/pick">찍은 사진에서 고르기</Link>}
        <div className="machine-upload">
          {!full && <PhotoInput multiple disabled={uploading} onFiles={(files) => void load(files)}>
            {uploading ? '불러오는 중' : '가진 사진 올리기'}
          </PhotoInput>}
          <p className="small">여덟 컷을 찍고 네 컷을 골라요. 사진은 서버로 보내지 않아요.</p>
        </div>
      </section>
    </div>
  )
}
