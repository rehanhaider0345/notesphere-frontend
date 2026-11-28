import React, { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import Modal from './Modal'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  icon: Icon = AlertTriangle,
  danger = true,
  onConfirm,
  onCancel
})
{
  const [busy, setBusy] = useState(false)

  const handleConfirm = async () =>
  {
    setBusy(true)
    try
    {
      await onConfirm?.()
    }
    finally
    {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={busy ? undefined : onCancel} width={420} label={title}>
      <div className="modal-head">
        <div className={`modal-icon${danger ? ' danger' : ''}`}>
          <Icon size={22} />
        </div>
        <div>
          <h3 className="modal-title">{title}</h3>
          {message && <p className="modal-sub">{message}</p>}
        </div>
      </div>

      <div className="modal-foot" style={{ marginTop: 22 }}>
        <button className="btn btn-secondary" onClick={onCancel} disabled={busy}>
          {cancelText}
        </button>
        <button
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={handleConfirm}
          disabled={busy}
          autoFocus
        >
          {busy && <span className="spinner" style={{ width: 14, height: 14 }} />}
          {confirmText}
        </button>
      </div>
    </Modal>
  )
}
