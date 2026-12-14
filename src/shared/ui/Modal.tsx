import { useEffect, useId, useRef, type ReactNode } from 'react'
import styles from './ui.module.css'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/** Обёртка над <dialog>: фокус внутри окна и закрытие по Esc обеспечивает браузер. */
export function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog ref={ref} className={styles.modal} aria-labelledby={titleId} onClose={onClose}>
      <header>
        <h2 id={titleId}>{title}</h2>
        <button type="button" className={styles.iconButton} aria-label="Закрыть" onClick={onClose}>
          ×
        </button>
      </header>
      {children}
    </dialog>
  )
}
