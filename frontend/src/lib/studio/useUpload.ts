import { useState } from 'react'
import { useStudioStore } from '../../store/studio'
import { SHOT_COUNT } from '../../types/studio'
import type { StudioPhoto } from '../../types/studio'
import { prepareGalleryPhoto } from './gallery'

// 갤러리에서 고른 사진 여러 장을 불러와 촬영 사진 목록에 넣는다.
export function useUpload(initialMessage = '') {
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState(initialMessage)

  // 불러온 사진 수와, 열지 못한 사진에 대한 안내를 돌려준다.
  async function upload(files: File[]) {
    const { shots, addShots } = useStudioStore.getState()
    const room = SHOT_COUNT - shots.length
    if (files.length > room) {
      const notice = `${room}장까지 더 올릴 수 있는데 ${files.length}장을 골랐어요. 다시 골라주세요.`
      setMessage(notice)
      return { count: 0, notice }
    }
    setUploading(true)
    setMessage('')
    const loaded: StudioPhoto[] = []
    const errors: string[] = []
    // 큰 사진을 한꺼번에 디코딩하지 않도록 한 장씩 처리한다.
    for (const file of files) {
      try {
        loaded.push(await prepareGalleryPhoto(file))
      } catch (cause) {
        errors.push(`${file.name}: ${cause instanceof Error ? cause.message : '사진을 열 수 없어요.'}`)
      }
    }
    addShots(loaded)
    const notice = errors.join('\n')
    setMessage(notice)
    setUploading(false)
    return { count: loaded.length, notice }
  }

  return { upload, uploading, message }
}
