import { defaultTransform } from '../../types/studio'
import type { StudioPhoto } from '../../types/studio'

export const allowedImages = 'image/jpeg,image/png,image/webp'
const maxFileBytes = 15 * 1024 * 1024
const maxPixels = 24_000_000
const maxEdge = 1600

async function isSupportedImage(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const matches = (offset: number, signature: number[]) =>
    signature.every((byte, index) => bytes[offset + index] === byte)

  return matches(0, [0xff, 0xd8, 0xff]) ||
    matches(0, [137, 80, 78, 71, 13, 10, 26, 10]) ||
    (matches(0, [82, 73, 70, 70]) && matches(8, [87, 69, 66, 80]))
}

// 사진을 브라우저에서 줄이고 다시 그려 원본 파일과 메타데이터를 보관하지 않는다.
export function toStudioPhoto(source: CanvasImageSource, width: number, height: number, name: string, mirrored = false): StudioPhoto {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이 브라우저에서 사진을 편집할 수 없어요.')
  if (mirrored) {
    context.translate(canvas.width, 0)
    context.scale(-1, 1)
  }
  context.drawImage(source, 0, 0, canvas.width, canvas.height)

  const thumb = document.createElement('canvas')
  const thumbScale = Math.min(1, 192 / Math.max(width, height))
  thumb.width = Math.max(1, Math.round(width * thumbScale))
  thumb.height = Math.max(1, Math.round(height * thumbScale))
  const thumbContext = thumb.getContext('2d')
  if (!thumbContext) throw new Error('미리보기를 만들 수 없어요.')
  thumbContext.drawImage(canvas, 0, 0, thumb.width, thumb.height)
  return { id: crypto.randomUUID(), name, image: canvas, thumbnail: thumb.toDataURL('image/webp', 0.82), transform: defaultTransform }
}

export async function prepareGalleryPhoto(file: File): Promise<StudioPhoto> {
  if (file.size > maxFileBytes) throw new Error('사진 한 장은 15MB 이하로 골라주세요.')
  if (!(await isSupportedImage(file))) throw new Error('JPEG, PNG, WebP 사진을 골라주세요. HEIC는 변환한 뒤 사용할 수 있어요.')

  const url = URL.createObjectURL(file)
  const image = new Image()
  image.src = url
  try {
    try {
      await image.decode()
    } catch {
      throw new Error('사진을 열 수 없어요. 다른 파일을 골라주세요.')
    }
    const { naturalWidth: width, naturalHeight: height } = image
    if (!width || !height || width * height > maxPixels) {
      throw new Error('사진 한 장은 2,400만 픽셀 이하로 골라주세요.')
    }

    return toStudioPhoto(image, width, height, file.name)
  } finally {
    URL.revokeObjectURL(url)
  }
}
