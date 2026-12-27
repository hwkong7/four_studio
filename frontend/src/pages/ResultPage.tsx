import { Icon } from '../components/Icon'
import { askConfirm } from '../store/confirm'
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorMessage } from '../api/client'
import { photosQuery, uploadPhoto } from '../api/photos'
import { slotStyle } from '../components/Strip'
import { saveToAlbum } from '../lib/album'
import { renderCutPng } from '../lib/studio/composition'
import { useObjectUrl } from '../lib/useObjectUrl'
import { useAuthStore } from '../store/auth'
import { useStudioStore } from '../store/studio'
import { confirmReset, MissingWork } from './StudioLayout'

// 다른 화면에 다녀와도 같은 완성본을 두 번 보내지 않는다.
const keepKey = ['keep-photo']

// 완성 화면: 저장, 공유, 이 기기 앨범에 넣기, 나의 네컷에 보관하기, 한 컷 오리기
export function ResultPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const { photos, bw, result, reset } = useStudioStore()
  const frame = result?.frame
  // 사진이 인쇄기에서 다 나올 때까지 버튼을 잠시 숨긴다.
  const [printed, setPrinted] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [snipping, setSnipping] = useState(false)
  const [cut, setCut] = useState(1)
  const [cutBlob, setCutBlob] = useState<Blob>()
  const [error, setError] = useState('')
  const keeping = useIsMutating({ mutationKey: keepKey }) > 0
  const upload = useMutation({
    mutationKey: keepKey,
    mutationFn: ({ frame, blob, fileName }: NonNullable<typeof result>) => uploadPhoto(frame.id, blob, fileName),
    onSuccess: (photo, uploaded) => {
      const { result: current, setResult } = useStudioStore.getState()
      if (current?.blob === uploaded.blob && useAuthStore.getState().tokens) setResult({ ...current, photoId: photo.id })
      return queryClient.invalidateQueries({ queryKey: photosQuery.queryKey })
    },
  })
  const stripUrl = useObjectUrl(result?.blob)
  const cutUrl = useObjectUrl(cutBlob)

  const photo = photos[cut]
  useEffect(() => {
    if (!snipping || !photo || !frame) return
    let active = true
    setCutBlob(undefined)
    renderCutPng(photo, frame.backgroundColor, bw)
      .then((blob) => { if (active) setCutBlob(blob) })
      .catch(() => { if (active) setError('컷을 오리지 못했어요. 다시 골라주세요.') })
    return () => { active = false }
  }, [snipping, photo, bw, frame])

  const blob = snipping ? cutBlob : result?.blob
  const url = snipping ? cutUrl : stripUrl
  const fileName = !result ? '' : snipping ? result.fileName.replace('.png', `-${cut + 1}.png`) : result.fileName

  const shareData = useMemo(() => {
    if (!blob) return
    const data = { files: [new File([blob], fileName, { type: 'image/png' })] }
    return navigator.canShare?.(data) ? data : undefined
  }, [blob, fileName])

  if (!result || !frame) return <MissingWork message="완성된 네컷이 없어요" />

  // 휴대폰 공유 시트로 보내기. 사용자가 공유를 취소한 경우는 오류로 보지 않는다.
  async function share() {
    setError('')
    try {
      await navigator.share(shareData)
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) {
        setError('공유하지 못했어요. 저장하기를 이용해 주세요.')
      }
    }
  }

  // 로그인했으면 한 번 확인한 뒤 계정(나의 네컷)에 올리고, 아니면 로그인 화면으로 보낸다.
  async function keepInAccount() {
    if (!result) return
    if (!loggedIn) {
      void navigate('/login', { state: { from: '/studio/result', notice: '로그인하면 이 네컷을 계정에 보관할 수 있어요.' } })
      return
    }
    if (await askConfirm({ title: '내 계정에 보관할까요?', message: '완성된 네컷만 보관하고, 찍은 원본 사진은 보내지 않아요.', ok: '보관하기' })) upload.mutate(result)
  }

  // 이 기기 앨범에 넣기
  async function keep() {
    if (!blob) return
    setError('')
    try {
      await saveToAlbum(fileName, blob)
      void navigate('/album')
    } catch {
      setError('앨범에 넣지 못했어요. 저장하기로 사진을 먼저 보관해 주세요.')
    }
  }

  // 처음부터 다시 찍기
  async function restart() {
    if (!await confirmReset()) return
    reset()
    void navigate('/studio')
  }

  return (
    <div className={'print' + (printed ? '' : ' printing') + (snipping ? ' snipping' : '')}>
      <div className="printer">
        <div className="printer-slot" />
        <div className="printer-paper">
          <div className="strip" onAnimationEnd={() => setPrinted(true)}>
            {stripUrl && <img src={stripUrl} alt={frame.name + ' 프레임으로 완성한 네컷'} />}
            {snipping && photos.map((_, index) => <button key={index} type="button" className="snip-slot" style={slotStyle(index, 3)}
              aria-label={`${index + 1}번째 컷 오리기`} aria-pressed={index === cut} onClick={() => setCut(index)} />)}
          </div>
        </div>
      </div>
      <section className="print-panel">
        <h1 role="status">{snipping ? '한 컷만 오렸어요' : printed ? '사진이 나왔어요' : '사진을 인쇄하고 있어요'}</h1>
        {!printed && <p className="printing-note">잠깐만요, 기계에서 한 장씩 뽑고 있어요.</p>}
        {snipping && <div className="snipped">{cutUrl && <img src={cutUrl} alt={`${cut + 1}번째 컷`} />}</div>}
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="print-buttons">
          <a className="button primary" href={url} download={fileName} aria-disabled={!url}>
            <Icon name="download" />{snipping ? '이 컷 PNG 다운로드' : 'PNG 다운로드'}
          </a>
          {shareData && <button type="button" className="button" onClick={() => void share()}><Icon name="share" />공유하기</button>}
          <button type="button" className="button" disabled={!url} onClick={() => window.print()}><Icon name="print" />프린트하기</button>
          <button type="button" className="button" onClick={() => setSnipping(!snipping)}>
            {!snipping && <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 8 L20 18 M8.5 16 L20 6" />
            </svg>}
            {snipping ? '네 컷 다 보기' : '한 컷 오리기'}
          </button>
          <button type="button" className="button" disabled={!blob} onClick={() => void keep()}><Icon name="album" />이 기기 앨범에 넣기</button>
        </div>
        {!snipping && (result.photoId
          ? <p className="notice info" role="status">나의 네컷에 보관했어요. <Link className="line-link" to={'/mypage/photos/' + result.photoId}>보러 가기</Link></p>
          : <button type="button" className="button" disabled={keeping} onClick={() => void keepInAccount()}><Icon name="cloud" />{keeping ? '보관하는 중이에요' : loggedIn ? '계정에 보관하기' : '로그인하고 계정에 보관하기'}</button>)}
        {!snipping && upload.isError && <p className="notice" role="alert">{errorMessage(upload.error, '보관하지 못했어요. 사진은 그대로 있으니 다시 시도해주세요.')}</p>}
        <p className="small">휴대폰에서 저장이 안 되면 사진을 길게 눌러 저장하세요.</p>
        <div className="print-links">
          <button type="button" className="line-link" onClick={() => void restart()}><Icon name="camera" />한 번 더 찍기</button>
          <Link className="line-link" to="/studio/decorate"><Icon name="star" />스티커 다시 꾸미기</Link>
          <Link className="line-link" to="/studio/frames"><Icon name="frame" />프레임 바꾸기</Link>
        </div>
      </section>
      {url && <img className={'paper' + (snipping ? ' paper-cut' : '')} src={url} alt="" />}
    </div>
  )
}
