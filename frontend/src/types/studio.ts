export const CUT_COUNT = 4

export interface PhotoTransform {
  x: number
  y: number
  zoom: number
}

export interface StudioPhoto {
  id: string
  name: string
  image: HTMLCanvasElement
  thumbnail: string
  transform: PhotoTransform
}

export const defaultTransform: PhotoTransform = { x: 0, y: 0, zoom: 1 }

