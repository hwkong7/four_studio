import { queryOptions } from '@tanstack/react-query'
import type { Collection, Frame } from '../types/catalog'
import { api, backendUrl } from './client'

type CollectionResponse = Omit<Collection, 'isActive'> & { isActive?: boolean; active?: boolean }

function normalizeCollection(data: CollectionResponse): Collection {
  return { ...data, isActive: data.isActive ?? data.active ?? false }
}

export function imageUrl(value: string | null): string | undefined {
  if (!value) return
  try {
    const url = new URL(value, backendUrl)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
  } catch {
    return
  }
}

export const collectionsQuery = queryOptions({
  queryKey: ['catalog', 'collections'],
  queryFn: async ({ signal }) => {
    const { data } = await api.get<CollectionResponse[]>('collections', { signal })
    return data.map(normalizeCollection)
  },
})

export const framesQuery = queryOptions({
  queryKey: ['catalog', 'frames'],
  queryFn: async ({ signal }) => (await api.get<Frame[]>('frames', { signal })).data,
})
