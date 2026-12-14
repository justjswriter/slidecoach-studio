import styles from './analytics.module.css'

// Место под подписи вычитается до умножения на долю, иначе самый длинный столбец сжимается и искажает масштаб.
const barWidth = (share: number) => `calc((100% - 40px) * ${share})`
const columnHeight = (share: number) => `calc((100% - 48px) * ${share})`

interface Bar {
  label: string
  value: number
}

export function BarChart({ data }: { data: Bar[] }) {
  const max = Math.max(1, ...data.map((item) => item.value))
  return (
    <ul className={styles.bars}>
      {data.map(({ label, value }) => (
        <li key={label} data-tip={`${label}: ${value}`}>
          <span>{label}</span>
          <div className={styles.barTrack}>
            <div className={styles.bar} style={{ width: barWidth(value / max) }} />
            <strong>{value}</strong>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function ColumnChart({ data }: { data: Bar[] }) {
  const max = Math.max(1, ...data.map((item) => item.value))
  return (
    <ul className={styles.columns}>
      {data.map(({ label, value }, index) => (
        <li key={`${label}-${index}`} data-tip={`${label}: ${value}`}>
          <strong>{value}</strong>
          <div className={styles.columnBar} style={{ height: columnHeight(value / max) }} />
          <span>{label}</span>
        </li>
      ))}
    </ul>
  )
}

export function ProgressChart({ data }: { data: Array<Bar & { total: number }> }) {
  return (
    <ul className={styles.progress}>
      {data.map(({ label, value, total }) => (
        <li key={label}>
          <span>{label}</span>
          <strong>{total === 0 ? 'нет задач' : `${value} из ${total}`}</strong>
          <div className={styles.progressTrack}>
            <div className={styles.progressBar} style={{ width: total === 0 ? 0 : `${(value / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
