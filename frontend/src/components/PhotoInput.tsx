import type { ReactNode } from 'react'
import { allowedImages } from '../lib/studio/gallery'

// 갤러리에서 사진을 고르는 버튼 (숨긴 file input을 버튼 모양으로 감싼다)
export function PhotoInput({ children, label, multiple = false, disabled, onFiles }: {
  children: ReactNode
  label?: string
  multiple?: boolean
  disabled: boolean
  onFiles: (files: File[]) => void
}) {
  return (
    <label className="button file-button">
      {children}
      <input type="file" className="sr-only" accept={allowedImages} aria-label={label} multiple={multiple} disabled={disabled}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = '' // 같은 파일도 다시 고를 수 있게 한다.
          if (files.length) onFiles(files)
        }} />
    </label>
  )
}
