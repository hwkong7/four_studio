// 서버 API 응답과 같은 모양의 타입 (CollectionResponse)
export interface Collection {
  id: string
  name: string
  description: string
  price: number
  thumbnailUrl: string | null
  isActive: boolean
  availableFrom: string | null
  availableUntil: string | null
}

// 서버 API 응답과 같은 모양의 타입 (FrameResponse)
export interface Frame {
  id: string
  collectionId: string
  name: string
  description: string
  imageUrl: string | null
  backgroundColor: string
  photoCount: number
  displayOrder: number
}
