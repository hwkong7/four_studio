// 네컷 합성. 프레임 SVG와 사진 네 장, 스티커를 Canvas에 겹쳐 그려 PNG를 만든다.
// 프레임 좌표계는 가로 100 × 세로 220이고, 저장할 때는 10배(1000×2200px)로 그린다.
import { imageUrl } from '../../api/catalog'
import type { CompositionPhoto, Sticker } from '../../types/studio'
import { drawStickers } from './stickers'

export const frameWidth = 100
export const frameHeight = 220
const pngScale = 10
const emptySlotColor = '#e6e3df'
const svgNamespace = 'http://www.w3.org/2000/svg'

interface Slot {
  x: number
  y: number
  width: number
  height: number
  radius: number
}

// 사진 칸 네 개의 위치 (프레임 SVG 안의 rect와 같은 값)
export const slots: readonly Slot[] = [9, 55, 101, 147].map((y) => ({
  x: 10, y, width: 80, height: 40, radius: 1,
}))

// base: 사진 아래에 깔리는 배경, overlay: 사진 위에 올라가는 장식
export interface FrameArtwork {
  base: HTMLImageElement
  overlay: HTMLImageElement
}

// SVG 요소가 사진 칸 rect인지 좌표로 확인한다.
function isSlot(element: Element, slot: Slot) {
  return element.localName === 'rect' &&
    ['x', 'y', 'width', 'height'].every((key) => {
      const name = key as 'x' | 'y' | 'width' | 'height'
      return Number(element.getAttribute(name)) === slot[name]
    }) &&
    Number(element.getAttribute('rx')) === slot.radius
}

// SVG 요소를 크게 키워 이미지로 디코딩한다.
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

// 프레임 SVG를 불러와 배경과 장식으로 나눈다.
// 우리 서버의 /images/frames/ 아래 SVG만 받고, 크기·형식이 맞지 않으면 쓰지 않는다.
export async function loadFrameArtwork(value: string | null, signal: AbortSignal): Promise<FrameArtwork> {
  const source = imageUrl(value)
  const frameDirectory = imageUrl('/images/frames/')
  if (!source || !frameDirectory || !source.startsWith(frameDirectory) ||
      !/^[a-z0-9-]+\.svg$/i.test(source.slice(frameDirectory.length))) {
    throw new Error('합성에 사용할 수 있는 프레임 이미지가 없어요.')
  }

  const response = await fetch(source, { signal, credentials: 'omit', redirect: 'error' }).catch(() => null)
  if (!response?.ok) throw new Error('프레임 이미지를 불러오지 못했어요. 연결을 확인하고 다시 눌러주세요.')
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

// 사진을 칸에 꽉 차게(cover) 놓을 위치와 크기를 계산한다. zoom과 x, y(-1~1)로 확대·이동을 반영한다.
export function photoPlacement(photo: CompositionPhoto, slot: Slot) {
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

function drawPhoto(context: CanvasRenderingContext2D, photo: CompositionPhoto, slot: Slot, bw: boolean) {
  const position = photoPlacement(photo, slot)
  context.save()
  context.beginPath()
  context.roundRect(slot.x, slot.y, slot.width, slot.height, slot.radius)
  context.clip()
  context.drawImage(photo.image, position.x, position.y, position.width, position.height)
  if (bw) {
    // Safari는 context.filter를 지원하지 않아 채도만 없애는 합성 모드를 쓴다.
    context.globalCompositeOperation = 'saturation'
    context.fillStyle = '#808080'
    context.fillRect(slot.x, slot.y, slot.width, slot.height)
  }
  context.restore()
}

// 배경 → 사진 네 장 → 장식 순서로 그린다. 빈 칸은 회색으로 채운다.
export function drawComposition(canvas: HTMLCanvasElement, artwork: FrameArtwork,
  photos: readonly (CompositionPhoto | null)[], bw = false, scale = pngScale) {
  if (canvas.width !== frameWidth * scale) canvas.width = frameWidth * scale
  if (canvas.height !== frameHeight * scale) canvas.height = frameHeight * scale
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이 브라우저에서 사진을 합성할 수 없어요.')

  context.setTransform(scale, 0, 0, scale, 0, 0)
  context.clearRect(0, 0, frameWidth, frameHeight)
  context.drawImage(artwork.base, 0, 0, frameWidth, frameHeight)
  slots.forEach((slot, index) => {
    const photo = photos[index]
    if (photo) {
      drawPhoto(context, photo, slot, bw)
      return
    }
    context.fillStyle = emptySlotColor
    context.fillRect(slot.x, slot.y, slot.width, slot.height)
  })
  context.drawImage(artwork.overlay, 0, 0, frameWidth, frameHeight)
}

// 사진 한 컷을 칸 비율에 맞춰 작은 캔버스에 그린다.
export function drawCut(canvas: HTMLCanvasElement, photo: CompositionPhoto, bw = false) {
  const scale = 8
  const slot: Slot = { x: 0, y: 0, width: 80, height: 40, radius: 0 }
  canvas.width = slot.width * scale
  canvas.height = slot.height * scale
  const context = canvas.getContext('2d')
  if (!context) return
  context.scale(scale, scale)
  drawPhoto(context, photo, slot, bw)
}

// Canvas를 PNG Blob으로 바꾼다.
function toPng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG를 만들지 못했어요.')), 'image/png')
  })
}

// 완성 PNG 만들기. 스티커는 프레임 장식 위에 붙인다.
export async function renderPng(artwork: FrameArtwork, photos: readonly (CompositionPhoto | null)[], bw = false,
  stickers: readonly Sticker[] = []) {
  const canvas = document.createElement('canvas')
  drawComposition(canvas, artwork, photos, bw)
  const context = canvas.getContext('2d')
  if (context) await drawStickers(context, stickers, pngScale)
  return toPng(canvas)
}

// 프레임을 불러오지 못했을 때도 흰 종이에 담아 저장할 수 있게 한다.
export async function renderPlainPng(photos: readonly (CompositionPhoto | null)[], bw = false, stickers: readonly Sticker[] = []) {
  const canvas = document.createElement('canvas')
  canvas.width = frameWidth * pngScale
  canvas.height = frameHeight * pngScale
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이 브라우저에서 사진을 합성할 수 없어요.')
  context.scale(pngScale, pngScale)
  context.fillStyle = '#fff'
  context.fillRect(0, 0, frameWidth, frameHeight)
  slots.forEach((slot, index) => {
    const photo = photos[index]
    if (photo) drawPhoto(context, photo, slot, bw)
  })
  await drawStickers(context, stickers, pngScale)
  return toPng(canvas)
}

// 한 컷만 프레임 색 테두리를 둘러 따로 저장한다.
export async function renderCutPng(photo: CompositionPhoto, color: string, bw = false) {
  const border = 3
  const slot: Slot = { x: border, y: border, width: 80, height: 40, radius: 0 }
  const scale = 14
  const canvas = document.createElement('canvas')
  canvas.width = (slot.width + border * 2) * scale
  canvas.height = (slot.height + border * 2) * scale
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이 브라우저에서 사진을 합성할 수 없어요.')
  context.scale(scale, scale)
  context.fillStyle = color
  context.fillRect(0, 0, canvas.width, canvas.height)
  drawPhoto(context, photo, slot, bw)
  return toPng(canvas)
}
