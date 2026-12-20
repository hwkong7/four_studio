import { queryOptions } from '@tanstack/react-query'
import sampleCuts from '../../assets/sample-cuts.webp'
import { CUT_COUNT, defaultTransform } from '../../types/studio'
import type { CompositionPhoto } from '../../types/studio'

export { sampleCuts }

// 예시 그림은 2×2로 붙은 한 장이라 네 컷으로 잘라 쓴다.
export const samplePhotosQuery = queryOptions({
  queryKey: ['studio', 'samples'],
  queryFn: async () => {
    const image = new Image()
    image.src = sampleCuts
    await image.decode()
    const width = image.naturalWidth / 2
    const height = image.naturalHeight / 2
    return Array.from({ length: CUT_COUNT }, (_, index): CompositionPhoto => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      canvas.getContext('2d')?.drawImage(image, -(index % 2) * width, -Math.floor(index / 2) * height)
      return { image: canvas, transform: defaultTransform }
    })
  },
  staleTime: Infinity,
})
