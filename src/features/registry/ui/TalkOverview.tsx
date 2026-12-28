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
        <div>
          <dt>Формат</dt>
          <dd>{talk.isOnline ? 'Онлайн' : 'Очно'}</dd>
        </div>
      </dl>
      <p>{talk.summary}</p>
      {talk.coauthors.length > 0 && (
        <p>Соавторы: {talk.coauthors.map(({ fullName, organization }) => `${fullName} (${organization})`).join(', ')}</p>
      )}
      {talk.plan.length > 0 && (
        <>
          <h2>План</h2>
          <ol>
            {talk.plan.map(({ title, minutes }, index) => (
              <li key={index}>
                {title}, {minutes} мин
              </li>
            ))}
          </ol>
        </>
      )}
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
