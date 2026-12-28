import { formatDate } from '@/shared/lib/dates'
import { statusLabels } from '../model/types'
import { useCurrentTalk } from '../model/useRegistryTalk'
import styles from './registry.module.css'

export function TalkOverview() {
  const talk = useCurrentTalk()

  return (
    <section className={styles.panel}>
      <dl className={styles.facts}>
        <div>
          <dt>Событие</dt>
          <dd>{talk.event}</dd>
        </div>
        <div>
          <dt>Дата</dt>
          <dd>{formatDate(talk.date)}</dd>
        </div>
        <div>
          <dt>Регламент</dt>
          <dd>{talk.targetMinutes} мин</dd>
        </div>
      </dl>
      <p>{talk.summary}</p>
      <h2>Решение</h2>
      {talk.review ? (
        <p>
          {statusLabels[talk.status]}, {formatDate(talk.review.date)}, {talk.review.reviewer}.
          {talk.review.comment && ` ${talk.review.comment}`}
        </p>
      ) : (
        <p>Решения пока нет, доклад на рассмотрении.</p>
      )}
    </section>
  )
}
