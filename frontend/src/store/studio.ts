import { create } from 'zustand'
import { CUT_COUNT } from '../types/studio'
import type { PhotoTransform, StudioPhoto } from '../types/studio'

interface StudioResult {
  frameId: string
  blob: Blob
  fileName: string
}

interface StudioState {
  frameId: string | null
  photos: (StudioPhoto | null)[]
  bw: boolean
  result: StudioResult | null
  selectFrame: (frameId: string) => void
  addPhotos: (photos: StudioPhoto[]) => void
  setPhoto: (index: number, photo: StudioPhoto | null) => void
  swapPhotos: (from: number, to: number) => void
  setTransform: (index: number, transform: PhotoTransform) => void
  setBw: (bw: boolean) => void
  setResult: (result: StudioResult) => void
  reset: () => void
}

const emptyPhotos = () => Array<StudioPhoto | null>(CUT_COUNT).fill(null)

// 작업 중인 사진과 완성본은 브라우저 메모리에만 둔다. 사용자가 앨범에 넣은 완성본만 lib/album.ts가 이 기기에 저장한다.
// 사진이나 편집 상태가 바뀌면 이전 완성본은 버린다.
export const useStudioStore = create<StudioState>((set) => ({
  frameId: null,
  photos: emptyPhotos(),
  bw: false,
  result: null,
  selectFrame: (frameId) => set({ frameId }),
  addPhotos: (added) => set((state) => {
    const queue = [...added]
    return { photos: state.photos.map((photo) => photo ?? queue.shift() ?? null), result: null }
  }),
  setPhoto: (index, photo) => set((state) => ({ photos: state.photos.with(index, photo), result: null })),
  swapPhotos: (from, to) => set((state) => ({
    photos: state.photos.with(from, state.photos[to]).with(to, state.photos[from]), result: null,
  })),
  setTransform: (index, transform) => set((state) => {
    const photo = state.photos[index]
    return photo ? { photos: state.photos.with(index, { ...photo, transform }), result: null } : state
  }),
  setBw: (bw) => set({ bw, result: null }),
  setResult: (result) => set({ result }),
  reset: () => set({ photos: emptyPhotos(), result: null }),
}))
