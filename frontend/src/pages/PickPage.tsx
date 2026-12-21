import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CutCanvas, PlainStrip } from '../components/Cut'
import { PhotoInput } from '../components/PhotoInput'
import { slotStyle } from '../components/Strip'
import { useUpload } from '../lib/studio/useUpload'
import { useStudioStore } from '../store/studio'
import { SHOT_COUNT } from '../types/studio'
import type { StudioPhoto } from '../types/studio'
import { confirmReset, MissingWork } from './StudioLayout'

// 사진 고르기: 찍은 여덟 장 중 네 장을 고른다.
export function PickPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { shots, photos, bw, togglePhoto, reset } = useStudioStore()
  const { upload, uploading, message } = useUpload((location.state as { notice?: string } | null)?.notice)
  const [full, setFull] = useState(false)
  const left = photos.filter((photo) => !photo).length
  const next = photos.indexOf(null)

  if (shots.length === 0) return <MissingWork message="고를 사진이 없어요" />

  function toggle(shot: StudioPhoto) {
    setFull(left === 0 && !photos.some((photo) => photo?.id === shot.id))
    togglePhoto(shot)
  }

  // 다시 찍기 (확인 후 지금까지 찍은 사진을 비운다)
  async function reshoot() {
    if (!await confirmReset()) return
    reset()
    void navigate('/studio')
  }

  return (
    <div className="studio pick">
      <div className="pick-heading">
        <h1>마음에 드는 <br />네 컷을 골라요</h1>
        <p>누른 순서대로 위 칸부터 채워지고, 다시 누르면 빠져요.</p>
      </div>
      <section className="machine" aria-label="찍은 사진">
        <div className="pick-grid">
          {shots.map((shot, index) => {
            const order = photos.findIndex((photo) => photo?.id === shot.id) + 1
            return <button key={shot.id} type="button" className="pick-cut" aria-pressed={order > 0}
              aria-label={`${index + 1}번째 사진${order ? `, ${order}번 칸에서 빼기` : ' 고르기'}`} onClick={() => toggle(shot)}>
              <CutCanvas photo={shot} bw={bw} />
              {order > 0 && <span className="pick-order">{order}</span>}
            </button>
          })}
          <div className="pick-more">
            {shots.length < SHOT_COUNT
              ? <>
                <PhotoInput multiple disabled={uploading} onFiles={(files) => void upload(files)}>{uploading ? '불러오는 중' : '사진 더 올리기'}</PhotoInput>
                <Link className="button" to="/studio">카메라로 더 찍기</Link>
              </>
              : <button type="button" className="button" onClick={() => void reshoot()}>여덟 컷 다시 찍기</button>}
          </div>
          <div className="pick-next">
            {message && <p className="notice" role="alert">{message}</p>}
            {full && <p className="notice" role="status">네 칸이 다 찼어요. 바꾸려면 뺄 사진을 먼저 눌러주세요.</p>}
            <button type="button" className="button primary" disabled={left > 0} onClick={() => void navigate('/studio/edit')}>
              {left > 0 ? left + '컷 더 골라주세요' : '다음'}
            </button>
          </div>
        </div>
      </section>
      <PlainStrip photos={photos} bw={bw}>
        {photos.map((photo, index) => <button key={index} type="button" style={slotStyle(index)}
          className={'cut-slot' + (index === next ? ' next' : '')} disabled={!photo} aria-label={`${index + 1}번 칸 비우기`}
          onClick={() => photo && toggle(photo)} />)}
      </PlainStrip>
    </div>
  )
}
