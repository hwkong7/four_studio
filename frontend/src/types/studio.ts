// 네컷에 들어갈 사진 수와, 한 번에 찍는 사진 수
export const CUT_COUNT = 4
export const SHOT_COUNT = 8

// 칸 안에서의 사진 위치(x, y: -1 ~ 1)와 확대 배율(zoom: 1 ~ 3)
export interface PhotoTransform {
  x: number
  y: number
  zoom: number
}

// 합성에 쓰는 사진 (줄여서 다시 그린 Canvas)
export interface CompositionPhoto {
  image: HTMLCanvasElement
  transform: PhotoTransform
}

// 작업 중인 사진 한 장
export interface StudioPhoto extends CompositionPhoto {
  id: string
  name: string
}

// 네컷 위에 붙인 스티커. 가운데 위치(x, y)와 크기(size)는 프레임 좌표(가로 100 × 세로 220), rotation은 도 단위
export interface Sticker {
  id: string
  kind: string
  x: number
  y: number
  size: number
  rotation: number
}

export const defaultTransform: PhotoTransform = { x: 0, y: 0, zoom: 1 }

