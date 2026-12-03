type Props = {
  kind: 'success' | 'danger'
  message: string
  onClose?: () => void
}

export function AlertBanner({ kind, message, onClose }: Props) {
  return (
    <div className={`alert alert-${kind}`} role="status">
      <span>{message}</span>
      {onClose ? (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Cerrar">
          ×
        </button>
      ) : null}
    </div>
  )
}
