import type { ReactNode } from 'react'
import type { LoadStatus } from '../lib/asyncState'
import { Button } from './Button'
import styles from './ui.module.css'

interface AsyncViewProps {
  status: LoadStatus
  error: string | null
  onRetry: () => void
  isEmpty?: boolean
  emptyText?: string
  children: ReactNode
}

/** Единое отображение загрузки, ошибки, пустого и готового результата. */
export function AsyncView({ status, error, onRetry, isEmpty, emptyText, children }: AsyncViewProps) {
  if (status === 'failed') {
    return (
      <div role="alert" className={styles.message}>
        <strong>Не удалось загрузить данные</strong>
        <p>{error}</p>
        <Button onClick={onRetry}>Повторить</Button>
      </div>
    )
  }

  if (status !== 'succeeded') return <Skeletons />

  if (isEmpty) return <p className={styles.message}>{emptyText ?? 'Пока ничего нет.'}</p>

  return children
}

/** Заглушка на время загрузки данных или кода страницы. */
export function Skeletons() {
  return (
    <div role="status" aria-label="Загрузка" className={styles.skeletons}>
      <div className={styles.skeleton} />
      <div className={styles.skeleton} />
      <div className={styles.skeleton} />
    </div>
  )
}
