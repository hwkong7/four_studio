import { create } from 'zustand'
import type { Frame } from '../types/catalog'
import { CUT_COUNT, SHOT_COUNT } from '../types/studio'
import type { PhotoTransform, StudioPhoto } from '../types/studio'

interface StudioResult {
  frame: Frame
  blob: Blob
  fileName: string
  photoId?: string // 나의 네컷에 보관한 사진 ID
}

interface StudioState {
  frameId: string | null
  shots: StudioPhoto[]
  photos: (StudioPhoto | null)[]
  bw: boolean
  result: StudioResult | null
  selectFrame: (frameId: string) => void
  addShots: (shots: StudioPhoto[]) => void
  togglePhoto: (shot: StudioPhoto) => void
  swapPhotos: (from: number, to: number) => void
  setTransform: (index: number, transform: PhotoTransform) => void
  setBw: (bw: boolean) => void
  setResult: (result: StudioResult) => void
  forgetPhoto: (photoId?: string) => void
  reset: () => void
}

const emptyPhotos = () => Array<StudioPhoto | null>(CUT_COUNT).fill(null)

// shots는 찍거나 올린 사진 전체, photos는 그중 네컷에 넣을 사진이다.
// 작업 중인 사진과 완성본은 브라우저 메모리에만 둔다. 사용자가 앨범에 넣거나 나의 네컷에 보관한 완성본만 저장한다.
// 고른 사진, 편집 상태, 프레임이 바뀌면 이전 완성본은 버린다.
export const useStudioStore = create<StudioState>((set) => ({
  frameId: null,
  shots: [],
  photos: emptyPhotos(),
  bw: false,
  result: null,
  selectFrame: (frameId) => set({ frameId, result: null }),
  addShots: (added) => set((state) => ({ shots: [...state.shots, ...added].slice(0, SHOT_COUNT) })),
  // 고른 사진이면 빼고, 아니면 가장 앞의 빈 칸에 넣는다.
  togglePhoto: (shot) => set((state) => {
    const chosen = state.photos.findIndex((photo) => photo?.id === shot.id)
    const index = chosen < 0 ? state.photos.indexOf(null) : chosen
    return index < 0 ? state : { photos: state.photos.with(index, chosen < 0 ? shot : null), result: null }
  }),
  swapPhotos: (from, to) => set((state) => ({
    photos: state.photos.with(from, state.photos[to]).with(to, state.photos[from]), result: null,
  })),
  setTransform: (index, transform) => set((state) => {
    const photo = state.photos[index]
    return photo ? { photos: state.photos.with(index, { ...photo, transform }), result: null } : state
  }),
  setBw: (bw) => set({ bw, result: null }),
  setResult: (result) => set({ result }),
  // 보관한 사진이 지워지거나 로그아웃하면 다시 보관할 수 있게 한다.
  forgetPhoto: (photoId) => set(({ result }) => result?.photoId && (!photoId || result.photoId === photoId)
    ? { result: { ...result, photoId: undefined } } : {}),
  reset: () => set({ shots: [], photos: emptyPhotos(), result: null }),
}))
