export interface Photo {
  id: string
  frameId: string
  createdAt: string
}

export interface PhotoBook {
  id: string
  name: string
  description: string | null
  photoCount: number
  coverPhotoId: string | null
  createdAt: string
  updatedAt: string
}

export interface PhotoBookDetail {
  book: PhotoBook
  items: { photoId: string; displayOrder: number }[]
}
