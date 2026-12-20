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
