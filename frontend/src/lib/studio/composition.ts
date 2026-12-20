import { imageUrl } from '../../api/catalog'
import type { StudioPhoto } from '../../types/studio'

export const frameWidth = 100
export const frameHeight = 220
const pngScale = 10
const svgNamespace = 'http://www.w3.org/2000/svg'

interface Slot {
  x: number
  y: number
  width: number
  height: number
  radius: number
}

export const slots: readonly Slot[] = [9, 55, 101, 147].map((y) => ({
  x: 10, y, width: 80, height: 40, radius: 1,
}))

export interface FrameArtwork {
  base: HTMLImageElement
  overlay: HTMLImageElement
}

function isSlot(element: Element, slot: Slot) {
  return element.localName === 'rect' &&
    ['x', 'y', 'width', 'height'].every((key) => {
      const name = key as 'x' | 'y' | 'width' | 'height'
      return Number(element.getAttribute(name)) === slot[name]
    }) &&
    Number(element.getAttribute('rx')) === slot.radius
}

async function decodeSvg(svg: Element) {
  svg.setAttribute('width', String(frameWidth * pngScale))
  svg.setAttribute('height', String(frameHeight * pngScale))
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
  const image = new Image()
  image.src = url
  try {
    await image.decode()
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function loadFrameArtwork(value: string | null, signal: AbortSignal): Promise<FrameArtwork> {
  const source = imageUrl(value)
  const frameDirectory = imageUrl('/images/frames/')
  if (!source || !frameDirectory || !source.startsWith(frameDirectory) ||
      !/^[a-z0-9-]+\.svg$/i.test(source.slice(frameDirectory.length))) {
    throw new Error('합성에 사용할 수 있는 프레임 이미지가 없어요.')
  }

  const response = await fetch(source, { signal, credentials: 'omit', redirect: 'error' })
  if (!response.ok) throw new Error('프레임 이미지를 불러오지 못했어요.')
  const markup = await response.text()
  if (markup.length > 100_000 || /<!doctype|<!entity/i.test(markup)) throw new Error('지원하지 않는 프레임 이미지예요.')
  const svg = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement
  if (svg.namespaceURI !== svgNamespace || svg.localName !== 'svg' ||
      svg.getAttribute('viewBox')?.trim().split(/\s+/).join(' ') !== '0 0 100 220') {
    throw new Error('지원하지 않는 프레임 크기예요.')
  }

  const children = [...svg.children]
  const firstSlot = children.findIndex((element) => isSlot(element, slots[0]))
  if (firstSlot < 0 || !slots.every((slot, index) => {
    const element = children[firstSlot + index]
    return !!element && isSlot(element, slot)
  })) {
    throw new Error('프레임의 사진 칸 위치를 확인할 수 없어요.')
  }

  // 원본 SVG에서 사진 칸 네 개를 제외하고, 앞쪽 배경과 뒤쪽 장식을 나눠 원래 그리기 순서를 유지한다.
  const base = svg.cloneNode(false) as Element
  const overlay = svg.cloneNode(false) as Element
  children.slice(0, firstSlot).forEach((element) => base.append(element.cloneNode(true)))
  children.slice(firstSlot + slots.length).forEach((element) => overlay.append(element.cloneNode(true)))
  const [decodedBase, decodedOverlay] = await Promise.all([decodeSvg(base), decodeSvg(overlay)])
  return { base: decodedBase, overlay: decodedOverlay }
}

export function photoPlacement(photo: StudioPhoto, slot: Slot) {
  const scale = Math.max(slot.width / photo.image.width, slot.height / photo.image.height) * photo.transform.zoom
  const width = photo.image.width * scale
  const height = photo.image.height * scale
  const rangeX = Math.max(0, (width - slot.width) / 2)
  const rangeY = Math.max(0, (height - slot.height) / 2)
  return {
    width, height, rangeX, rangeY,
    x: slot.x - rangeX + photo.transform.x * rangeX,
    y: slot.y - rangeY + photo.transform.y * rangeY,
  }
}

export function drawComposition(canvas: HTMLCanvasElement, artwork: FrameArtwork, photos: readonly (StudioPhoto | null)[]) {
  if (canvas.width !== frameWidth * pngScale) canvas.width = frameWidth * pngScale
  if (canvas.height !== frameHeight * pngScale) canvas.height = frameHeight * pngScale
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이 브라우저에서 사진을 합성할 수 없어요.')

  context.setTransform(pngScale, 0, 0, pngScale, 0, 0)
  context.clearRect(0, 0, frameWidth, frameHeight)
  context.drawImage(artwork.base, 0, 0, frameWidth, frameHeight)
  slots.forEach((slot, index) => {
    const photo = photos[index]
    if (!photo) return
    const position = photoPlacement(photo, slot)
    context.save()
    context.beginPath()
    context.roundRect(slot.x, slot.y, slot.width, slot.height, slot.radius)
    context.clip()
    context.drawImage(photo.image, position.x, position.y, position.width, position.height)
    context.restore()
  })
  context.drawImage(artwork.overlay, 0, 0, frameWidth, frameHeight)
}

export async function renderPng(artwork: FrameArtwork, photos: readonly (StudioPhoto | null)[]) {
  const canvas = document.createElement('canvas')
  drawComposition(canvas, artwork, photos)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG를 만들지 못했어요.')), 'image/png')
  })
}
