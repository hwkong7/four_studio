import { Icon } from './Icon'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { errorMessage } from '../api/client'
import { booksKey, createBook, updateBook } from '../api/photos'
import type { PhotoBook } from '../types/photo'
import { Field } from './Field'
import { Modal } from './Modal'

// book을 주면 고치고, 없으면 새로 만든다.
export function BookForm({ book, onSaved, onClose }: { book?: PhotoBook; onSaved: (book: PhotoBook) => void; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(book?.name ?? '')
  const [description, setDescription] = useState(book?.description ?? '')
  const [tried, setTried] = useState(false)
  const save = useMutation({
    mutationFn: () => {
      const request = { name: name.trim(), description: description.trim() || null }
      return book ? updateBook(book.id, request) : createBook(request)
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: booksKey })
      onSaved(saved)
    },
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setTried(true)
    if (name.trim()) save.mutate()
  }

  return <Modal title={book ? '포토북 고치기' : '새 포토북'} onClose={onClose}>
    <form noValidate onSubmit={handleSubmit}>
      <Field label="이름" name="name" maxLength={100} placeholder="가족과 함께" value={name}
        error={tried && !name.trim() && '포토북 이름을 적어주세요.'} onChange={(event) => setName(event.target.value)} />
      <Field label="설명 (안 적어도 돼요)" name="description" maxLength={300} value={description} onChange={(event) => setDescription(event.target.value)} />
      {save.isError && <p className="notice" role="alert">{errorMessage(save.error, '포토북을 저장하지 못했어요. 다시 시도해주세요.')}</p>}
      <button type="submit" className="button primary" disabled={save.isPending}>{save.isPending ? '잠시만요' : book ? '고치기' : '만들기'}</button>
      <button type="button" className="line-link" onClick={onClose}><Icon name="close" />닫기</button>
    </form>
  </Modal>
}
