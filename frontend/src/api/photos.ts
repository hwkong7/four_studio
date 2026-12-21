// 나의 네컷(사진)과 포토북 API (로그인 필요)
import { queryOptions } from '@tanstack/react-query'
import type { Photo, PhotoBook, PhotoBookDetail } from '../types/photo'
import { memberApi } from './client'

// 로그아웃할 때 'member'로 시작하는 캐시를 한꺼번에 지운다.
export const memberKey = ['member']
export const booksKey = [...memberKey, 'books']

// 내 사진 목록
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

// 완성한 네컷을 multipart로 올려 계정에 보관한다.
export async function uploadPhoto(frameId: string, blob: Blob, fileName: string) {
  const form = new FormData()
  form.append('frameId', frameId)
  form.append('file', blob, fileName)
  return (await memberApi.post<Photo>('photos', form)).data
}

// 사진 삭제
export async function deletePhoto(id: string) {
  await memberApi.delete('photos/' + id)
}

// 내 포토북 목록
export const booksQuery = queryOptions({
  queryKey: [...booksKey, 'list'],
  queryFn: async ({ signal }) => (await memberApi.get<PhotoBook[]>('photo-books', { signal })).data,
})

// 포토북 하나(사진 목록 포함)
export const bookQuery = (id: string) => queryOptions({
  queryKey: [...booksKey, id],
  queryFn: async ({ signal }) => (await memberApi.get<PhotoBookDetail>('photo-books/' + id, { signal })).data,
})

export interface BookRequest {
  name: string
  description: string | null
}

// 포토북 만들기, 고치기, 지우기
export async function createBook(request: BookRequest) {
  return (await memberApi.post<PhotoBook>('photo-books', request)).data
}

export async function updateBook(id: string, request: BookRequest) {
  return (await memberApi.put<PhotoBook>('photo-books/' + id, request)).data
}

export async function deleteBook(id: string) {
  await memberApi.delete('photo-books/' + id)
}

// 포토북에 사진 넣기
export async function addToBook(bookId: string, photoId: string) {
  await memberApi.post(`photo-books/${bookId}/photos`, { photoId })
}

// 포토북 사진 순서 바꾸기. 맨 앞 사진이 표지가 된다.
export async function orderBook(bookId: string, photoIds: string[]) {
  await memberApi.put(`photo-books/${bookId}/photos/order`, { photoIds })
}

// 포토북에서 사진 빼기
export async function removeFromBook(bookId: string, photoId: string) {
  await memberApi.delete(`photo-books/${bookId}/photos/${photoId}`)
}
