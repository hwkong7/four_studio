// 계정에 보관한 네컷 (PhotoResponse)
export interface Photo {
  id: string
  frameId: string
  createdAt: string
}

// 포토북 목록 항목. coverPhotoId는 맨 앞 사진
export interface PhotoBook {
  id: string
  name: string
  description: string | null
  photoCount: number
  coverPhotoId: string | null
  createdAt: string
  updatedAt: string
}

// 포토북 한 권과 그 안의 사진 순서
export interface PhotoBookDetail {
  book: PhotoBook
  items: { photoId: string; displayOrder: number }[]
}
