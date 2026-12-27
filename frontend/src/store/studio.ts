// 촬영부터 완성까지의 작업 상태(Zustand). 고른 프레임, 찍은 사진, 고른 네 장, 편집 값, 스티커, 완성본을 담는다.
import { create } from 'zustand'
import type { Frame } from '../types/catalog'
import { CUT_COUNT, SHOT_COUNT } from '../types/studio'
import type { PhotoTransform, Sticker, StudioPhoto } from '../types/studio'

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
  stickers: Sticker[]
  result: StudioResult | null
  selectFrame: (frameId: string) => void
  addShots: (shots: StudioPhoto[]) => void
  togglePhoto: (shot: StudioPhoto) => void
  swapPhotos: (from: number, to: number) => void
  setTransform: (index: number, transform: PhotoTransform) => void
  setBw: (bw: boolean) => void
  addSticker: (sticker: Sticker) => void
  updateSticker: (id: string, change: Partial<Sticker>) => void
  removeSticker: (id: string) => void
  clearStickers: () => void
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
  stickers: [],
  result: null,
  selectFrame: (frameId) => set({ frameId, result: null }),
  addShots: (added) => set((state) => ({ shots: [...state.shots, ...added].slice(0, SHOT_COUNT) })),
  // 고른 사진이면 빼고, 아니면 가장 앞의 빈 칸에 넣는다.
  togglePhoto: (shot) => set((state) => {
    const chosen = state.photos.findIndex((photo) => photo?.id === shot.id)
    const index = chosen < 0 ? state.photos.indexOf(null) : chosen
    return index < 0 ? state : { photos: state.photos.with(index, chosen < 0 ? shot : null), result: null }
  }),
  // 두 칸의 사진 자리를 바꾼다.
  swapPhotos: (from, to) => set((state) => ({
    photos: state.photos.with(from, state.photos[to]).with(to, state.photos[from]), result: null,
  })),
  // 한 칸의 확대·이동 값을 바꾼다.
  setTransform: (index, transform) => set((state) => {
    const photo = state.photos[index]
    return photo ? { photos: state.photos.with(index, { ...photo, transform }), result: null } : state
  }),
  setBw: (bw) => set({ bw, result: null }),
  // 스티커는 나중에 붙인 것이 위에 보인다.
  addSticker: (sticker) => set((state) => ({ stickers: [...state.stickers, sticker], result: null })),
  updateSticker: (id, change) => set((state) => ({
    stickers: state.stickers.map((sticker) => sticker.id === id ? { ...sticker, ...change } : sticker), result: null,
  })),
  removeSticker: (id) => set((state) => ({ stickers: state.stickers.filter((sticker) => sticker.id !== id), result: null })),
  clearStickers: () => set({ stickers: [], result: null }),
  setResult: (result) => set({ result }),
  // 보관한 사진이 지워지거나 로그아웃하면 다시 보관할 수 있게 한다.
  forgetPhoto: (photoId) => set(({ result }) => result?.photoId && (!photoId || result.photoId === photoId)
    ? { result: { ...result, photoId: undefined } } : {}),
  // 처음부터 다시 찍기
  reset: () => set({ shots: [], photos: emptyPhotos(), stickers: [], result: null }),
}))
