import { queryOptions } from '@tanstack/react-query'
import sampleCuts from '../../assets/sample-cuts.webp'
import { CUT_COUNT, defaultTransform } from '../../types/studio'
import type { CompositionPhoto } from '../../types/studio'

export { sampleCuts }

// 예시 그림은 가로 2칸, 세로 4칸으로 붙은 한 장이라 앞의 네 컷을 잘라 쓴다.
export const samplePhotosQuery = queryOptions({
  queryKey: ['studio', 'samples'],
  queryFn: async () => {
    const image = new Image()
    image.src = sampleCuts
    await image.decode()
    const width = image.naturalWidth / 2
    const height = image.naturalHeight / 4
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
