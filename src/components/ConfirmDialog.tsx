import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

type Props = {
  message: string
  confirmText: string
  onConfirm: () => void
  onClose: () => void
}

// En snyggare ersättare för webbläsarens confirm()
export function ConfirmDialog({ message, confirmText, onConfirm, onClose }: Props) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog id="confirm-dialog" ref={dialogRef} onClose={onClose}>
      <p>{message}</p>
      <div className="dialog-buttons">
        <button type="button" onClick={() => dialogRef.current?.close()} autoFocus>
          {t('common.cancel')}
        </button>
        <button type="button" className="danger" onClick={onConfirm}>
          {confirmText}
        </button>
      </div>
    </dialog>
  )
}
