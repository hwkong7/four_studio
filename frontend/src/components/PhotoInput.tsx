import type { ReactNode } from 'react'
import { allowedImages } from '../lib/studio/gallery'

export function PhotoInput({ children, label, multiple = false, primary = false, disabled, onFiles }: {
  children: ReactNode
  label?: string
  multiple?: boolean
  primary?: boolean
  disabled: boolean
  onFiles: (files: File[]) => void
}) {
  return (
    <label className={'button file-button ' + (primary ? 'primary' : 'outline')}>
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
