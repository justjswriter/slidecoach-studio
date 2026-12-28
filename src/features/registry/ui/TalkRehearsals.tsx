import { formatDate } from '@/shared/lib/dates'
import { useCurrentTalk } from '../model/useRegistryTalk'
import styles from './registry.module.css'

export function TalkRehearsals() {
  const { rehearsals } = useCurrentTalk()
  if (rehearsals.length === 0) return <p className={styles.empty}>Репетиций пока не было.</p>

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Репетиция</th>
            <th scope="col">Дата</th>
            <th scope="col">Темп, слов в минуту</th>
            <th scope="col">Замечаний</th>
          </tr>
        </thead>
        <tbody>
          {rehearsals.map((rehearsal, index) => (
            <tr key={rehearsal.id}>
              <td>№ {index + 1}</td>
              <td>{formatDate(rehearsal.date)}</td>
              <td>{rehearsal.wordsPerMinute}</td>
              <td>{rehearsal.remarks}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
