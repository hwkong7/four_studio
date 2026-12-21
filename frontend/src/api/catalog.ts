// 컬렉션·프레임 조회 API (로그인 없이 사용)
import { queryOptions } from '@tanstack/react-query'
import type { Collection, Frame } from '../types/catalog'
import { api, backendUrl } from './client'

type CollectionResponse = Omit<Collection, 'isActive'> & { isActive?: boolean; active?: boolean }

// 서버 JSON에서 isActive가 active로 올 때도 있어 한 이름으로 맞춘다.
function normalizeCollection(data: CollectionResponse): Collection {
  return { ...data, isActive: data.isActive ?? data.active ?? false }
}

// 프레임 이미지 경로를 백엔드 주소 기준의 전체 주소로 바꾼다. http(s)가 아닌 주소는 쓰지 않는다.
export function imageUrl(value: string | null): string | undefined {
  if (!value) return
  try {
    const url = new URL(value, backendUrl)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
  } catch {
    return
  }
}

// TanStack Query 설정. 같은 키로 부르는 화면끼리 결과를 함께 쓰고 캐시한다.
export const collectionsQuery = queryOptions({
  queryKey: ['catalog', 'collections'],
  queryFn: async ({ signal }) => {
    const { data } = await api.get<CollectionResponse[]>('collections', { signal })
    return data.map(normalizeCollection)
  },
})

// 전체 프레임 목록
export const framesQuery = queryOptions({
  queryKey: ['catalog', 'frames'],
  queryFn: async ({ signal }) => (await api.get<Frame[]>('frames', { signal })).data,
})
