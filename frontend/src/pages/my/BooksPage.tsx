import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { errorMessage } from '../../api/client'
import { booksQuery } from '../../api/photos'
import { AlbumHeading } from '../../components/AlbumHeading'
import { BookForm } from '../../components/BookForm'
import { ErrorState, LoadingState } from '../../components/Catalog'
import { MemberPhoto } from '../../components/MemberPhoto'
import { dateLabel } from '../../lib/date'

export function BooksPage() {
  const navigate = useNavigate()
  const books = useQuery(booksQuery)
  const [creating, setCreating] = useState(false)

  return <>
    <AlbumHeading title="포토북" description="나의 네컷을 골라 한 권으로 묶어요.">
      <button type="button" className="button primary" onClick={() => setCreating(true)}>새 포토북</button>
    </AlbumHeading>
    {books.isPending && <LoadingState label="포토북을 가져오는 중이에요." />}
    {books.isError && <ErrorState message={errorMessage(books.error, '포토북을 가져오지 못했어요.')} retry={() => void books.refetch()} />}
    {books.data?.length === 0 && <p className="album-empty">아직 포토북이 없어요. 첫 포토북을 만들어보세요.</p>}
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
