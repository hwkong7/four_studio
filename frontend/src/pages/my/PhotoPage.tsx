import { Icon } from '../../components/Icon'
import { askConfirm } from '../../store/confirm'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { framesQuery } from '../../api/catalog'
import { errorMessage } from '../../api/client'
import { addToBook, bookQuery, booksKey, booksQuery, deletePhoto, photoImageQuery, photosQuery, removeFromBook } from '../../api/photos'
import { ErrorState, LoadingState } from '../../components/Catalog'
import { MemberPhoto } from '../../components/MemberPhoto'
import { dateLabel } from '../../lib/date'
import { useObjectUrl } from '../../lib/useObjectUrl'
import { useStudioStore } from '../../store/studio'

// 보관한 네컷 한 장: 저장, 포토북에 넣기·빼기, 삭제
export function PhotoPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const photos = useQuery(photosQuery)
  const { data: frames = [] } = useQuery(framesQuery)
  const photo = photos.data?.find((item) => item.id === id)
  const image = useQuery({ ...photoImageQuery(id), enabled: !!photo })
  const url = useObjectUrl(image.data)
  const books = useQuery(booksQuery)
  const details = useQueries({ queries: (books.data ?? []).map((book) => bookQuery(book.id)) })

  const toggle = useMutation({
    mutationFn: ({ bookId, inside }: { bookId: string; inside: boolean }) => inside ? removeFromBook(bookId, id) : addToBook(bookId, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: booksKey }),
  })
  const remove = useMutation({
    mutationFn: () => deletePhoto(id),
    onSuccess: async () => {
      useStudioStore.getState().forgetPhoto(id)
      await navigate('/mypage', { replace: true })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: photosQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: booksKey }),
      ])
    },
  })

  if (photos.isPending) return <LoadingState label="네컷을 가져오는 중이에요." />
  if (photos.isError) return <ErrorState message={errorMessage(photos.error, '네컷을 가져오지 못했어요.')} retry={() => photos.refetch()} />
  if (!photo) {
    return <section className="state-panel"><h1>네컷을 찾을 수 없어요</h1><Link className="button primary" to="/mypage">나의 네컷으로</Link></section>
  }

  const frameName = frames.find((frame) => frame.id === photo.frameId)?.name ?? '네컷'
  const error = remove.error ?? toggle.error

  return <div className="photo-detail">
    <div className="photo-detail-image"><MemberPhoto id={id} alt={frameName + ' 프레임으로 찍은 네컷'} /></div>
    <section className="album-panel">
      <Link className="line-link" to="/mypage">나의 네컷으로</Link>
      <h1>{frameName}</h1>
      <p>{dateLabel(photo.createdAt)} 보관했어요.</p>
      {error && <p className="notice" role="alert">{errorMessage(error, '요청을 처리하지 못했어요. 다시 시도해주세요.')}</p>}
      <a className="button primary" href={url} download={`four-studio-${id.slice(0, 8)}.png`} aria-disabled={!url}><Icon name="download" />저장하기</a>
      <fieldset className="book-checks" disabled={toggle.isPending}>
        <legend>이 네컷을 넣을 포토북</legend>
        {books.isError && <p>포토북을 가져오지 못했어요. <button type="button" className="line-link" onClick={() => void books.refetch()}>다시 시도</button></p>}
        {books.data?.length === 0 && <p>아직 포토북이 없어요. <Link className="line-link" to="/photobooks">포토북 만들기</Link></p>}
        {books.data?.map((book, index) => {
          const inside = !!details[index].data?.items.some((item) => item.photoId === id)
          return <label key={book.id}>
            <input type="checkbox" checked={inside} disabled={!details[index].data} onChange={() => toggle.mutate({ bookId: book.id, inside })} />{book.name}
          </label>
        })}
      </fieldset>
      <button type="button" className="line-link" disabled={remove.isPending}
        onClick={() => void askConfirm({ title: '이 네컷을 지울까요?', message: '모든 포토북에서도 빠지고 되돌릴 수 없어요.', ok: '지우기', danger: true }).then((ok) => { if (ok) remove.mutate() })}>
        <Icon name="trash" />{remove.isPending ? '지우는 중이에요' : '네컷 지우기'}
      </button>
    </section>
  </div>
}
