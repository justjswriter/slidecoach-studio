import type { Availability, AvailabilityStatus } from '../model/useAvailability'
import styles from './application.module.css'

interface AvailabilityHintProps {
  check: Availability
  texts: Record<Exclude<AvailabilityStatus, 'taken'>, string>
}

/** Ход проверки на сервере. role="status" сообщает об изменении программе чтения с экрана, не перебивая ввод. */
export function AvailabilityHint({ check, texts }: AvailabilityHintProps) {
  return (
    <span role="status" className={check.status === 'available' ? styles.good : undefined}>
      {check.status !== 'taken' && texts[check.status]}
      {check.status === 'failed' && (
        <button type="button" className={styles.linkButton} onClick={check.retry}>
          Повторить проверку
        </button>
      )}
    </span>
  )
}
