export const CUT_COUNT = 4
export const SHOT_COUNT = 8

export interface PhotoTransform {
  x: number
  y: number
  zoom: number
}

export interface CompositionPhoto {
  image: HTMLCanvasElement
  transform: PhotoTransform
}

export interface StudioPhoto extends CompositionPhoto {
  id: string
  name: string
}

export const defaultTransform: PhotoTransform = { x: 0, y: 0, zoom: 1 }

