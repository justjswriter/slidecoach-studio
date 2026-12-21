import { Profiler, useSyncExternalStore, type ReactNode } from 'react'
import { Button } from '@/shared/ui'
import { renderStats } from '../model/renderStats'
import styles from './journal.module.css'

const ms = (value: number) => `${value.toFixed(1).replace('.', ',')} мс`

/**
 * Встроенный в React Profiler: тот же источник данных, что и вкладка Profiler в React DevTools.
 * Работает в режиме разработки и в профилирующей сборке (npm run build:profile).
 */
export function MeasuredArea({ children }: { children: ReactNode }) {
  return (
    <Profiler id="journal" onRender={(_id, _phase, actualDuration) => renderStats.record(actualDuration)}>
      {children}
    </Profiler>
  )
}

export function RenderMeter({ children }: { children?: ReactNode }) {
  const stats = useSyncExternalStore(renderStats.subscribe, renderStats.get)

  return (
    <div
      className={styles.meter}
      data-commits={stats.commits}
      data-total-ms={stats.totalMs.toFixed(2)}
      data-last-ms={stats.lastMs.toFixed(2)}
      data-rows={stats.rowsInDom}
    >
      {children}
      <span>
        Последний рендер <strong>{stats.commits ? ms(stats.lastMs) : '—'}</strong>
      </span>
      <span>
        Рендеров <strong>{stats.commits}</strong>
      </span>
      <span>
        Строк в DOM <strong>{stats.rowsInDom.toLocaleString('ru-RU')}</strong>
      </span>
      <Button variant="secondary" onClick={renderStats.reset}>
        Сбросить
      </Button>
    </div>
  )
}
