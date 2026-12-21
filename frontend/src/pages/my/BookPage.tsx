import { Icon } from '../../components/Icon'
import { askConfirm } from '../../store/confirm'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { errorMessage } from '../../api/client'
import { addToBook, bookQuery, booksKey, booksQuery, deleteBook, orderBook, photosQuery, removeFromBook } from '../../api/photos'
import { BookForm } from '../../components/BookForm'
import { ErrorState, LoadingState } from '../../components/Catalog'
import { MemberPhoto } from '../../components/MemberPhoto'
import { Modal } from '../../components/Modal'
import { PhotoLines } from '../../components/PhotoLines'
import { dateLabel } from '../../lib/date'
import type { PhotoBookDetail } from '../../types/photo'

// 포토북에 넣을 사진 고르기 창. 이미 들어 있는 사진은 빼고 보여준다.
function PhotoPicker({ detail, onClose }: { detail: PhotoBookDetail; onClose: () => void }) {
  const queryClient = useQueryClient()
  const photos = useQuery(photosQuery)
  const [chosen, setChosen] = useState<string[]>([])
  const available = photos.data?.filter(({ id }) => !detail.items.some((item) => item.photoId === id))
  // 일부만 들어간 뒤 실패해도 남은 사진만 다시 넣는다.
  const selected = chosen.filter((id) => available?.some((photo) => photo.id === id))
  const add = useMutation({
    mutationFn: async () => {
      for (const id of selected) await addToBook(detail.book.id, id)
    },
    onSuccess: onClose,
    onSettled: () => queryClient.invalidateQueries({ queryKey: booksKey }),
  })

  return <Modal title="네컷 넣기" onClose={onClose}>
    {photos.isPending && <p role="status">네컷을 가져오는 중이에요.</p>}
    {photos.isError && <ErrorState message={errorMessage(photos.error, '네컷을 가져오지 못했어요.')} retry={() => photos.refetch()} />}
    {available?.length === 0 && <p>{photos.data?.length ? '보관한 네컷이 모두 들어 있어요.' : '먼저 네컷을 나의 네컷에 보관해주세요.'}</p>}
    {!!available?.length && <div className="photo-picker">
      {available.map((photo, index) => <button key={photo.id} type="button" disabled={add.isPending} aria-pressed={selected.includes(photo.id)}
        aria-label={`${index + 1}번째 네컷, ${dateLabel(photo.createdAt)}`}
        onClick={() => setChosen(selected.includes(photo.id) ? selected.filter((id) => id !== photo.id) : [...selected, photo.id])}>
        <MemberPhoto id={photo.id} />
      </button>)}
    </div>}
    {add.isError && <p className="notice" role="alert">{errorMessage(add.error, '네컷을 넣지 못했어요. 다시 시도해주세요.')}</p>}
    {!!available?.length && <button type="button" className="button primary" disabled={!selected.length || add.isPending} onClick={() => add.mutate()}>
      {add.isPending ? '넣는 중이에요' : selected.length ? `${selected.length}장 넣기` : '네컷을 골라주세요'}
    </button>}
    <button type="button" className="line-link" onClick={onClose}><Icon name="close" />닫기</button>
  </Modal>
}

// 포토북 한 권: 사진 넣기·빼기, 표지 고르기, 이름 바꾸기, 삭제
export function BookPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const detail = useQuery(bookQuery(id))
  const [open, setOpen] = useState<'edit' | 'add' | null>(null)

  // 포토북에서 사진 빼기
  const takeOut = useMutation({
    mutationFn: (photoId: string) => removeFromBook(id, photoId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: booksKey }),
  })
  // 맨 앞 네컷이 포토북 표지가 되므로, 고른 네컷을 맨 앞으로 옮긴다.
  const cover = useMutation({
    mutationFn: (photoId: string) => orderBook(id, [photoId, ...(detail.data?.items ?? []).map((item) => item.photoId).filter((item) => item !== photoId)]),
    onSettled: () => queryClient.invalidateQueries({ queryKey: booksKey }),
  })
  // 포토북 삭제
  const remove = useMutation({
    mutationFn: () => deleteBook(id),
    onSuccess: async () => {
      await navigate('/photobooks', { replace: true })
      queryClient.removeQueries({ queryKey: bookQuery(id).queryKey })
      await queryClient.invalidateQueries({ queryKey: booksQuery.queryKey })
    },
  })

  if (detail.isPending) return <LoadingState label="포토북을 펼치는 중이에요." />
  if (detail.isError) {
    const missing = isAxiosError(detail.error) && [400, 404].includes(detail.error.response?.status ?? 0)
    return missing
      ? <section className="state-panel"><h1>포토북을 찾을 수 없어요</h1><Link className="button primary" to="/photobooks"><Icon name="back" />포토북 목록으로</Link></section>
      : <ErrorState message={errorMessage(detail.error, '포토북을 가져오지 못했어요.')} retry={() => detail.refetch()} />
  }

  const { book, items } = detail.data
  const error = remove.error ?? takeOut.error ?? cover.error

  return <>
    <Link className="line-link" to="/photobooks"><Icon name="back" />포토북 목록으로</Link>
    <div className="album-heading">
      <div>
        <h1>{book.name}</h1>
        {book.description && <p>{book.description}</p>}
        <p>네컷 {items.length}장, {dateLabel(book.createdAt)} 만듦</p>
      </div>
      <button type="button" className="button primary" onClick={() => setOpen('add')}><Icon name="plus" />네컷 넣기</button>
    </div>
    {error && <p className="notice" role="alert">{errorMessage(error, '요청을 처리하지 못했어요. 다시 시도해주세요.')}</p>}
    {items.length === 0 && <div className="book-empty">
      <PhotoLines items={['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id }))}>
        {(slot, style) => <button type="button" className="hanging empty-slot" style={style} aria-label="네컷 넣기" onClick={() => setOpen('add')}>
          {slot.id === 'a' ? <><Icon name="plus" /><span>네컷 넣기</span></> : null}
        </button>}
      </PhotoLines>
      <p>빈 줄에 네컷을 걸어 한 권을 채워보세요. 맨 앞 네컷이 표지가 돼요.</p>
    </div>}
    <PhotoLines items={items.map(({ photoId }, index) => ({ id: photoId, order: index + 1 }))}>
      {(photo, style) => <>
        <Link className="hanging" style={style} to={'/mypage/photos/' + photo.id} aria-label={`${photo.order}번째 네컷 크게 보기`}><MemberPhoto id={photo.id} /></Link>
        <span className="book-item-actions">
          {photo.order === 1
            ? <span className="cover-mark"><Icon name="star" />표지</span>
            : <button type="button" className="line-link" aria-label={`${photo.order}번째 네컷을 표지로`} disabled={cover.isPending} onClick={() => cover.mutate(photo.id)}><Icon name="star" />표지로</button>}
          <button type="button" className="line-link" aria-label={`${photo.order}번째 네컷 빼기`} disabled={takeOut.isPending} onClick={() => takeOut.mutate(photo.id)}><Icon name="minus" />빼기</button>
        </span>
      </>}
    </PhotoLines>
    <div className="print-links">
      <button type="button" className="line-link" onClick={() => setOpen('edit')}><Icon name="edit" />이름 고치기</button>
      <button type="button" className="line-link" disabled={remove.isPending}
        onClick={() => void askConfirm({ title: '이 포토북을 지울까요?', message: '안에 든 네컷은 나의 네컷에 그대로 남아요.', ok: '지우기', danger: true }).then((ok) => { if (ok) remove.mutate() })}><Icon name="trash" />포토북 지우기</button>
    </div>
    {open === 'edit' && <BookForm book={book} onClose={() => setOpen(null)} onSaved={() => setOpen(null)} />}
    {open === 'add' && <PhotoPicker detail={detail.data} onClose={() => setOpen(null)} />}
  </>
}
