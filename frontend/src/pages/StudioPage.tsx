import { useState } from 'react'
import { useNavigate } from 'react-router'
import { CameraCapture } from '../components/CameraCapture'
import { CatalogImage } from '../components/Catalog'
import { PhotoInput } from '../components/PhotoInput'
import { prepareGalleryPhoto } from '../lib/studio/gallery'
import { useStudioStore } from '../store/studio'
import type { StudioPhoto } from '../types/studio'
import { useStudioFrame } from './StudioLayout'

export function StudioPage() {
  const frame = useStudioFrame()
  const navigate = useNavigate()
  const { photos, addPhotos, setPhoto, swapPhotos } = useStudioStore()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [cameraOpen, setCameraOpen] = useState(false)
  const [retake, setRetake] = useState<number | null>(null)
  const target = retake ?? photos.findIndex((photo) => !photo)
  const emptyCount = photos.filter((photo) => !photo).length

  async function load(files: File[], save: (loaded: StudioPhoto[]) => void) {
    setBusy(true)
    setMessage('')
    const loaded: StudioPhoto[] = []
    const errors: string[] = []
    // 큰 사진을 한꺼번에 디코딩하지 않도록 한 장씩 처리한다.
    for (const file of files) {
      try {
        loaded.push(await prepareGalleryPhoto(file))
      } catch (error) {
        errors.push(`${file.name}: ${error instanceof Error ? error.message : '사진을 열 수 없어요.'}`)
      }
    }
    if (loaded.length) save(loaded)
    setMessage(errors.join('\n'))
    setBusy(false)
  }

  function choose(files: File[]) {
    if (files.length > emptyCount) {
      setMessage(`빈 칸은 ${emptyCount}개인데 ${files.length}장을 골랐어요. ${emptyCount}장 이하로 다시 골라주세요.`)
      return
    }
    void load(files, addPhotos)
  }

  function openCamera(index: number | null) {
    setMessage('')
    setRetake(index)
    setCameraOpen(true)
  }

  function closeCamera() {
    setCameraOpen(false)
    setRetake(null)
  }

  function capture(photo: StudioPhoto) {
    setPhoto(target, photo)
    setRetake(null)
    if (useStudioStore.getState().photos.every(Boolean)) setCameraOpen(false)
  }

  return (
    <div className="studio-layout">
      <div className="strip strip-preview"><CatalogImage value={frame.imageUrl} alt={frame.name + ' 프레임'} eager /></div>
      <section className="studio-panel">
        <h1>사진 네 장을 채워주세요</h1>
        <p>지금 촬영하거나 앨범에서 고를 수 있고, 섞어서 채워도 돼요. 사진은 서버로 보내지 않고 이 기기에서만 사용해요.</p>
        {cameraOpen && target >= 0 && <CameraCapture cut={target} onCapture={capture} onClose={closeCamera} />}
        {emptyCount > 0 && <div className="studio-actions">
          {!cameraOpen && <button type="button" className="button primary" disabled={busy} onClick={() => openCamera(null)}>촬영하기</button>}
          <PhotoInput multiple disabled={busy} onFiles={choose}>앨범에서 고르기 ({emptyCount}장 남음)</PhotoInput>
        </div>}
        <p role="status" className={busy ? undefined : 'sr-only'}>{busy ? '사진을 불러오는 중이에요.' : `사진 ${photos.length - emptyCount}장을 골랐어요.`}</p>
        {message && <p className="notice" role="alert">{message}</p>}
        <ol className="cut-list">
          {photos.map((photo, index) => {
            const cut = `${index + 1}번째 컷`
            return <li key={index} className="cut-item">
              <div className="cut-photo">{photo ? <img src={photo.thumbnail} alt={cut + ' 사진'} /> : '비어 있음'}</div>
              <div className="cut-controls">
                <strong>{cut}</strong>
                <PhotoInput label={cut + (photo ? ' 앨범 사진으로 교체' : ' 앨범에서 추가')} disabled={busy}
                  onFiles={(files) => void load(files, ([loaded]) => setPhoto(index, loaded))}>앨범</PhotoInput>
                <button type="button" className="button outline" aria-label={cut + (photo ? ' 다시 찍기' : ' 촬영')} disabled={busy}
                  onClick={() => openCamera(index)}>{photo ? '다시 찍기' : '촬영'}</button>
                {photo && <>
                  <button type="button" className="button outline" aria-label={cut + ' 위로'} disabled={busy || index === 0}
                    onClick={() => swapPhotos(index, index - 1)}>↑</button>
                  <button type="button" className="button outline" aria-label={cut + ' 아래로'} disabled={busy || index === photos.length - 1}
                    onClick={() => swapPhotos(index, index + 1)}>↓</button>
                  <button type="button" className="button outline" aria-label={cut + ' 빼기'} disabled={busy}
                    onClick={() => setPhoto(index, null)}>빼기</button>
                </>}
              </div>
            </li>
          })}
        </ol>
        <div className="studio-actions">
          <button type="button" className="button primary" disabled={busy || emptyCount > 0}
            onClick={() => void navigate(`/studio/${frame.id}/edit`)}>
            {emptyCount > 0 ? `${emptyCount}장 더 필요해요` : '편집하기'}
          </button>
        </div>
      </section>
    </div>
  )
}
