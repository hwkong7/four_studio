import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router'
import { ErrorState, LoadingState } from '../components/Catalog'
import { listAlbum, removeFromAlbum } from '../lib/album'
import type { AlbumItem } from '../lib/album'
import { useStudioStore } from '../store/studio'

const phone = window.matchMedia('(max-width: 759px)')
const subscribePhone = (notify: () => void) => {
  phone.addEventListener('change', notify)
  return () => phone.removeEventListener('change', notify)
}
const tilts = [-2, 1.5, -1, 2, -1.5, 1]
const day = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' })

function dateLabel(time: number) {
  return new Date(time).toDateString() === new Date().toDateString() ? '오늘' : day.format(time)
}

export function AlbumPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const album = useQuery({ queryKey: ['album'], queryFn: listAlbum, staleTime: 0 })
  const perLine = useSyncExternalStore(subscribePhone, () => phone.matches) ? 2 : 6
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
    if (!opened || !window.confirm('이 사진을 앨범에서 지울까요? 되돌릴 수 없어요.')) return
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
    void navigate('/collections')
  }

  const lines = Array.from({ length: Math.ceil(items.length / perLine) },
    (_, index) => items.slice(index * perLine, (index + 1) * perLine))

  return (
    <div className="album">
      <div className="album-heading">
        <div><h1>내 앨범</h1><p>찍은 사진은 이 기기에만 보관돼요.</p></div>
        <button type="button" className="button primary" onClick={shootAgain}>새로 찍기</button>
      </div>
      {album.isPending && <LoadingState label="앨범을 여는 중이에요." />}
      {album.isError && <ErrorState message="이 브라우저에서 앨범을 열지 못했어요." retry={() => void album.refetch()} />}
      {album.isSuccess && items.length === 0 && <p className="album-empty">아직 걸린 사진이 없어요. 네컷을 찍고 ‘앨범에 넣기’를 눌러보세요.</p>}
      {lines.map((line) => <div key={line[0].id} className="album-line">
        <svg aria-hidden="true" viewBox="0 0 1000 40" preserveAspectRatio="none">
          <path d="M0 4 Q500 44 1000 4" fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul>
          {line.map((item, index) => <li key={item.id}>
            <button type="button" style={{ rotate: tilts[index % tilts.length] + 'deg' }}
              aria-label={dateLabel(item.createdAt) + ' 넣은 사진 크게 보기'} onClick={() => open(item)}>
              <img src={urls[item.id]} alt="" />
            </button>
            <span>{dateLabel(item.createdAt)}</span>
          </li>)}
        </ul>
      </div>)}
      <dialog ref={dialog} className="album-dialog" aria-label="앨범 사진" onClose={() => setOpened(undefined)}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
        {opened && <div>
          <img src={urls[opened.id]} alt={dateLabel(opened.createdAt) + ' 넣은 네컷'} />
          {error && <p className="notice" role="alert">{error}</p>}
          <a className="button primary" href={urls[opened.id]} download={opened.id}>저장하기</a>
          <div className="album-dialog-links">
            <button type="button" className="line-link" onClick={() => void remove()}>지우기</button>
            <button type="button" className="line-link" onClick={() => dialog.current?.close()}>닫기</button>
          </div>
        </div>}
      </dialog>
    </div>
  )
}
