import { useConfirmStore } from '../store/confirm'
import { Modal } from './Modal'

export function ConfirmModal() {
  const { ask, close } = useConfirmStore()
  if (!ask) return null
  return <Modal title={ask.title} onClose={() => close(false)}>
    <p>{ask.message}</p>
    <div className="confirm-buttons">
      <button type="button" className="button" onClick={() => close(false)}>취소</button>
      <button type="button" className={'button primary' + (ask.danger ? ' danger' : '')} autoFocus onClick={() => close(true)}>{ask.ok}</button>
    </div>
  </Modal>
}
