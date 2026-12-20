import { useEffect, useEffectEvent, useState } from 'react'
import { Link } from 'react-router'
import { CameraCapture, ToneSwitch } from '../components/CameraCapture'
import { PhotoInput } from '../components/PhotoInput'
import { slotStyle, StripCanvas } from '../components/Strip'
import { prepareGalleryPhoto } from '../lib/studio/gallery'
import { usePrint } from '../lib/studio/usePrint'
import { useStudioStore } from '../store/studio'
import type { StudioPhoto } from '../types/studio'
import { useStudioFrame } from './StudioLayout'

function LastPhoto({ photo, bw }: { photo: StudioPhoto; bw: boolean }) {
  return <div className={'camera-view' + (bw ? ' bw' : '')} role="img" aria-label="마지막 컷"
    ref={(element) => { element?.replaceChildren(photo.image) }} />
}

export function StudioPage() {
  const frame = useStudioFrame()
  const { photos, bw, addPhotos, setPhoto, setBw } = useStudioStore()
  const { print, printing, error } = usePrint(frame)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [picked, setPicked] = useState<number | null>(null)
  const [justShot, setJustShot] = useState(false)
  const emptyCount = photos.filter((photo) => !photo).length
  const full = emptyCount === 0
  const target = picked ?? photos.findIndex((photo) => !photo)
  const retaking = picked !== null && !!photos[picked]
  const lastPhoto = photos[photos.length - 1]
  const locked = busy || printing || justShot

  // 카메라로 마지막 칸을 채우면 잠깐 보여주고 바로 사진을 뽑는다.
  const printShots = useEffectEvent(() => {
    setJustShot(false)
    void print()
  })
  useEffect(() => {
    if (!justShot) return
    const id = window.setTimeout(() => printShots(), 1100)
    return () => window.clearTimeout(id)
  }, [justShot])

  async function load(files: File[]) {
    if (picked === null && files.length > emptyCount) {
      setMessage(`빈 칸은 ${emptyCount}개인데 ${files.length}장을 골랐어요. ${emptyCount}장 이하로 다시 골라주세요.`)
      return
    }
    setBusy(true)
    setMessage('')
    const loaded: StudioPhoto[] = []
    const errors: string[] = []
    // 큰 사진을 한꺼번에 디코딩하지 않도록 한 장씩 처리한다.
    for (const file of files) {
      try {
        loaded.push(await prepareGalleryPhoto(file))
      } catch (cause) {
        errors.push(`${file.name}: ${cause instanceof Error ? cause.message : '사진을 열 수 없어요.'}`)
      }
    }
    if (loaded.length) {
      if (picked === null) addPhotos(loaded)
      else setPhoto(picked, loaded[0])
      setPicked(null)
    }
    setMessage(errors.join('\n'))
    setBusy(false)
  }

  function capture(photo: StudioPhoto) {
    setPhoto(target, photo)
    setPicked(null)
    setMessage('')
    if (useStudioStore.getState().photos.every(Boolean)) setJustShot(true)
  }

  return (
    <div className="studio">
      <section className="machine">
        <h1 aria-live="polite">{target < 0 ? '네 컷을 다 찍었어요' : `${target + 1}번째 컷${retaking ? '을 다시 찍어요' : '이에요'}`}</h1>
        {target >= 0
          ? <CameraCapture cut={target} onCapture={capture} keepGoing={picked === null && emptyCount > 1}
            label={retaking ? '다시 찍기' : emptyCount === photos.length ? '찍기 시작' : '이어서 찍기'} />
          : lastPhoto && <div className="camera">
            <LastPhoto photo={lastPhoto} bw={bw} />
            <div className="camera-controls">
              <button type="button" className="shutter" disabled={locked} onClick={() => void print()}>
                <i aria-hidden="true" />{printing || justShot ? '사진을 뽑는 중이에요' : '사진 뽑기'}
              </button>
              <ToneSwitch bw={bw} onChange={setBw} />
            </div>
          </div>}
        {(message || error) && <p className="notice" role="alert">{message || error}</p>}
      </section>
      <section className="studio-side" aria-label="내 네컷">
        <div className="strip">
          <StripCanvas frame={frame} photos={photos} bw={bw} label={frame.name + ' 네컷 미리보기'} />
          {photos.map((photo, index) => <button key={index} type="button" style={slotStyle(index)} disabled={locked}
            className={'cut-slot' + (index === target ? ' next' : '') + (photo ? ' filled' : '')}
            aria-label={`${index + 1}번째 컷 ${photo ? '다시 찍기' : '고르기'}`} aria-pressed={index === picked}
            onClick={() => setPicked(index === picked ? null : index)}>{photo ? '' : index + 1}</button>)}
        </div>
        <div className="side-note">
          <p>마음에 안 드는 컷은<br />눌러서 다시 찍어요</p>
          {(!full || picked !== null) && <PhotoInput multiple={picked === null} disabled={locked} onFiles={(files) => void load(files)}>
            {busy ? '불러오는 중' : '가진 사진 올리기'}
          </PhotoInput>}
          {full && <Link className="button" to={`/studio/${frame.id}/edit`}>사진 위치 맞추기</Link>}
          <Link className="line-link" to={'/collections/' + frame.collectionId}>프레임 바꾸기</Link>
          <p className="small">사진은 서버로 보내지 않아요</p>
        </div>
      </section>
    </div>
  )
}
