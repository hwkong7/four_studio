import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

// 공통 대화 상자 (<dialog>). 닫기 버튼과 Esc로 닫힌다.
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return <dialog ref={dialog} className="album-dialog modal" aria-label={title}
    onCancel={(event) => {
      event.preventDefault()
      onClose()
    }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div><h2>{title}</h2>{children}</div>
  </dialog>
}
