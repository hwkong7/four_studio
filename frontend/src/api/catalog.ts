import { queryOptions } from '@tanstack/react-query'
import axios from 'axios'
import type { Collection, Frame } from '../types/catalog'

const backendUrl = new URL(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080')
const api = axios.create({ baseURL: new URL('/api/v1/', backendUrl).href, timeout: 60_000 })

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

export function collectionQuery(id: string) {
  return queryOptions({
    queryKey: ['catalog', 'collections', id],
    queryFn: async ({ signal }) => normalizeCollection(
      (await api.get<CollectionResponse>('collections/' + encodeURIComponent(id), { signal })).data,
    ),
  })
}

export function frameQuery(id: string) {
  return queryOptions({
    queryKey: ['catalog', 'frames', id],
    queryFn: async ({ signal }) => (await api.get<Frame>('frames/' + encodeURIComponent(id), { signal })).data,
  })
}

export function collectionFramesQuery(id: string) {
  return queryOptions({
    queryKey: ['catalog', 'frames', 'collection', id],
    queryFn: async ({ signal }) => {
      const { data } = await api.get<Frame[]>('frames/collection/' + encodeURIComponent(id), { signal })
      return [...data].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
    },
  })
}

export function isNotFound(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404
}
