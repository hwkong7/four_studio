import { queryOptions } from '@tanstack/react-query'
import type { Photo, PhotoBook, PhotoBookDetail } from '../types/photo'
import { memberApi } from './client'

// 로그아웃할 때 'member'로 시작하는 캐시를 한꺼번에 지운다.
export const memberKey = ['member']
export const booksKey = [...memberKey, 'books']

export const photosQuery = queryOptions({
  queryKey: [...memberKey, 'photos'],
  queryFn: async ({ signal }) => (await memberApi.get<Photo[]>('photos', { signal })).data,
})

// 저장소 주소는 곧 만료되므로 주소 대신 받은 사진을 보관한다.
export const photoImageQuery = (id: string) => queryOptions({
  queryKey: [...memberKey, 'image', id],
  staleTime: Infinity,
  queryFn: async ({ signal }) => {
    const { data } = await memberApi.get<{ url: string }>(`photos/${id}/download-url`, { signal })
    const response = await fetch(data.url, { signal })
    if (!response.ok) throw new Error('사진을 불러오지 못했어요.')
    return response.blob()
  },
})

export async function uploadPhoto(frameId: string, blob: Blob, fileName: string) {
  const form = new FormData()
  form.append('frameId', frameId)
  form.append('file', blob, fileName)
  return (await memberApi.post<Photo>('photos', form)).data
}

export async function deletePhoto(id: string) {
  await memberApi.delete('photos/' + id)
}

export const booksQuery = queryOptions({
  queryKey: [...booksKey, 'list'],
  queryFn: async ({ signal }) => (await memberApi.get<PhotoBook[]>('photo-books', { signal })).data,
})

export const bookQuery = (id: string) => queryOptions({
  queryKey: [...booksKey, id],
  queryFn: async ({ signal }) => (await memberApi.get<PhotoBookDetail>('photo-books/' + id, { signal })).data,
})

export interface BookRequest {
  name: string
  description: string | null
}

export async function createBook(request: BookRequest) {
  return (await memberApi.post<PhotoBook>('photo-books', request)).data
}

export async function updateBook(id: string, request: BookRequest) {
  return (await memberApi.put<PhotoBook>('photo-books/' + id, request)).data
}

export async function deleteBook(id: string) {
  await memberApi.delete('photo-books/' + id)
}

export async function addToBook(bookId: string, photoId: string) {
  await memberApi.post(`photo-books/${bookId}/photos`, { photoId })
}

export async function orderBook(bookId: string, photoIds: string[]) {
  await memberApi.put(`photo-books/${bookId}/photos/order`, { photoIds })
}

export async function removeFromBook(bookId: string, photoId: string) {
  await memberApi.delete(`photo-books/${bookId}/photos/${photoId}`)
}
