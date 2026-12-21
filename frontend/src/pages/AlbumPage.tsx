import { Icon } from '../components/Icon'
import { askConfirm } from '../store/confirm'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AlbumHeading } from '../components/AlbumHeading'
import { ErrorState, LoadingState } from '../components/Catalog'
import { EmptyAlbum } from '../components/EmptyAlbum'
import { PhotoLines } from '../components/PhotoLines'
import { listAlbum, removeFromAlbum } from '../lib/album'
import type { AlbumItem } from '../lib/album'
import { dateLabel } from '../lib/date'
import { useAuthStore } from '../store/auth'
import { useStudioStore } from '../store/studio'

// 내 앨범: 로그인하지 않고 이 기기에 넣어 둔 네컷 목록
export function AlbumPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const album = useQuery({ queryKey: ['album'], queryFn: listAlbum, staleTime: 0 })
  const loggedIn = useAuthStore((state) => !!state.tokens)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [opened, setOpened] = useState<AlbumItem>()
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const items = album.data ?? []

  useEffect(() => {
    if (!album.data) return
    const next = Object.fromEntries(album.data.map(({ id, blob }) => [id, URL.createObjectURL(blob)]))
    setUrls(next)
    return () => Object.values(next).forEach((url) => URL.revokeObjectURL(url))
  }, [album.data])

  function open(item: AlbumItem) {
    setError('')
    setOpened(item)
    dialog.current?.showModal()
  }

  async function remove() {
    if (!opened || !await askConfirm({ title: '이 사진을 지울까요?', message: '이 기기 앨범에서 지우면 되돌릴 수 없어요.', ok: '지우기', danger: true })) return
    try {
      await removeFromAlbum(opened.id)
      dialog.current?.close()
      await queryClient.invalidateQueries({ queryKey: ['album'] })
    } catch {
      setError('사진을 지우지 못했어요. 다시 시도해 주세요.')
    }
  }

  function shootAgain() {
    const { result, reset } = useStudioStore.getState()
    // 앨범에 들어간 작업만 비우고, 아직 보관하지 않은 사진은 남겨 둔다.
    if (result && items.some(({ id }) => id === result.fileName)) reset()
    void navigate('/studio')
  }

  return (
    <div className="album">
      <AlbumHeading title={loggedIn ? '이 기기 앨범' : '내 앨범'} description={(loggedIn || items.length > 0) && <>여기 넣은 사진은 이 기기에만 보관돼요.
        {!loggedIn && <> <Link className="line-link" to="/login" state={{ from: '/mypage' }}>로그인하고 나의 네컷 보기</Link></>}</>}>
        {items.length > 0 && <button type="button" className="button primary" onClick={shootAgain}><Icon name="camera" />새로 찍기</button>}
      </AlbumHeading>
      {album.isPending && <LoadingState label="앨범을 여는 중이에요." />}
      {album.isError && <ErrorState message="이 브라우저에서 앨범을 열지 못했어요." retry={() => album.refetch()} />}
      {album.isSuccess && items.length === 0 && <EmptyAlbum title="첫 네컷을 걸어볼까요?">
        {loggedIn ? <>
          <p>네컷을 완성하고 ‘앨범에 넣기’를 누르면 이 줄에 걸려요.</p>
          <button type="button" className="button primary" onClick={shootAgain}>첫 네컷 찍기</button>
        </> : <>
          <p>로그인하면 찍은 네컷이 계정에 모여서 휴대폰과 컴퓨터 어디서나 볼 수 있어요.</p>
          <Link className="button primary" to="/login" state={{ from: '/studio' }}>로그인하고 시작하기</Link>
          <button type="button" className="line-link" onClick={shootAgain}>로그인 없이 찍기 (이 기기에만 저장)</button>
        </>}
      </EmptyAlbum>}
      <PhotoLines items={items}>
        {(item, style) => <>
          <button type="button" className="hanging" style={style} aria-label={dateLabel(item.createdAt) + ' 넣은 사진 크게 보기'} onClick={() => open(item)}>
            <img src={urls[item.id]} alt="" />
          </button>
          <span>{dateLabel(item.createdAt)}</span>
        </>}
      </PhotoLines>
      <dialog ref={dialog} className="album-dialog" aria-label="앨범 사진" onClose={() => setOpened(undefined)}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
        {opened && <div>
          <img src={urls[opened.id]} alt={dateLabel(opened.createdAt) + ' 넣은 네컷'} />
          {error && <p className="notice" role="alert">{error}</p>}
          <a className="button primary" href={urls[opened.id]} download={opened.id}><Icon name="download" />저장하기</a>
          <div className="album-dialog-links">
            <button type="button" className="line-link" onClick={() => void remove()}><Icon name="trash" />지우기</button>
            <button type="button" className="line-link" onClick={() => dialog.current?.close()}><Icon name="close" />닫기</button>
          </div>
        </div>}
      </dialog>
    </div>
  )
}
