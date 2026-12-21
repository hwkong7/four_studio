import { Icon } from '../../components/Icon'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorMessage } from '../../api/client'
import { booksQuery } from '../../api/photos'
import { AlbumHeading } from '../../components/AlbumHeading'
import { BookForm } from '../../components/BookForm'
import { ErrorState, LoadingState } from '../../components/Catalog'
import { EmptyAlbum } from '../../components/EmptyAlbum'
import { MemberPhoto } from '../../components/MemberPhoto'
import { dateLabel } from '../../lib/date'

// 포토북 목록
export function BooksPage() {
  const navigate = useNavigate()
  const books = useQuery(booksQuery)
  const [creating, setCreating] = useState(false)

  return <>
    <AlbumHeading title="포토북" description="나의 네컷을 골라 한 권으로 묶어요.">
      {!!books.data?.length && <button type="button" className="button primary" onClick={() => setCreating(true)}><Icon name="plus" />새 포토북</button>}
    </AlbumHeading>
    {books.isPending && <LoadingState label="포토북을 가져오는 중이에요." />}
    {books.isError && <ErrorState message={errorMessage(books.error, '포토북을 가져오지 못했어요.')} retry={() => books.refetch()} />}
    {books.data?.length === 0 && <EmptyAlbum title="아직 포토북이 없어요">
      <p>여행, 생일처럼 이름을 붙여 네컷을 묶어보세요.</p>
      <button type="button" className="button primary" onClick={() => setCreating(true)}>첫 포토북 만들기</button>
    </EmptyAlbum>}
    {books.data && <ul className="books">
      {books.data.map((book) => <li key={book.id}>
        <Link to={'/photobooks/' + book.id}>
          <span className="book-cover">{book.coverPhotoId ? <MemberPhoto id={book.coverPhotoId} /> : <span>빈 포토북</span>}</span>
          <strong>{book.name}</strong>
          <span>{book.photoCount}장, {dateLabel(book.updatedAt)} 고침</span>
        </Link>
      </li>)}
    </ul>}
    {creating && <BookForm onClose={() => setCreating(false)} onSaved={(book) => void navigate('/photobooks/' + book.id)} />}
  </>
}
