import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import dog from '../assets/dog.svg'
import { CameraCapture } from '../components/CameraCapture'
import type { CameraProblem } from '../components/CameraCapture'
import { PhotoInput } from '../components/PhotoInput'
import { sampleCuts } from '../lib/studio/samples'
import { useUpload } from '../lib/studio/useUpload'
import { useStudioStore } from '../store/studio'
import { CUT_COUNT, SHOT_COUNT } from '../types/studio'
import { confirmReset } from './StudioLayout'

const timers = [3, 5, 10]
const steps = ['여덟 번 찍어요', '네 컷을 골라요', '프레임에 담아요']

export function StudioPage() {
  const navigate = useNavigate()
  const { shots, bw, setBw, reset } = useStudioStore()
  const { upload, uploading, message } = useUpload()
  const [timer, setTimer] = useState(3)
  const [shooting, setShooting] = useState(false)
  const [problem, setProblem] = useState<CameraProblem>()
  const full = shots.length >= SHOT_COUNT

  function start() {
    if (full) {
      if (!confirmReset()) return
      reset()
    }
    setProblem(undefined)
    setShooting(true)
  }

  async function load(files: File[]) {
    const { count, notice } = await upload(files)
    if (count) void navigate('/studio/pick', { state: { notice } })
  }

  if (shooting) {
    return <CameraCapture timer={timer} onDone={() => void navigate('/studio/pick')}
      onStop={(reason) => {
        setShooting(false)
        setProblem(reason)
      }} />
  }

  return (
    <div className="inside">
      <section className="machine">
        <h1>{full ? '여덟 컷을 다 찍었어요' : shots.length ? shots.length + '컷 찍었어요' : '찍을 준비 됐나요?'}</h1>
        <div className={'camera-view' + (bw ? ' bw' : '')}>
          {problem
            ? <div className="camera-problem" role="alert"><img src={dog} alt="" /><strong>{problem.title}</strong><span>{problem.help}</span></div>
            : <img className="camera-sample" src={sampleCuts} alt="포즈 예시 그림" />}
        </div>
        <div className="camera-controls">
          {problem
            ? <button type="button" className="button primary" onClick={start}>카메라 다시 켜기</button>
            : <button type="button" className="shutter" disabled={uploading} onClick={start}>
              <i aria-hidden="true" />{full ? '여덟 컷 다시 찍기' : shots.length ? '이어서 찍기' : '찍기 시작'}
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
        {message && <p className="notice" role="alert">{message}</p>}
        {shots.length >= CUT_COUNT && <Link className="button primary" to="/studio/pick">찍은 사진에서 고르기</Link>}
      </section>
      <div className="inside-side">
        <ol className="steps">{steps.map((step, index) => <li key={step}><span aria-hidden="true">{index + 1}</span>{step}</li>)}</ol>
        {!full && <PhotoInput multiple disabled={uploading} onFiles={(files) => void load(files)}>
          {uploading ? '불러오는 중' : '사진 올리기'}
        </PhotoInput>}
        <p className="small">사진은 서버로 보내지 않아요</p>
      </div>
    </div>
  )
}
