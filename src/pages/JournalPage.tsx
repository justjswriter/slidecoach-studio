import { Link, useSearchParams } from 'react-router'
import { BaselineJournalContainer, JournalContainer, MeasuredArea, RenderMeter } from '@/features/journal'
import styles from './pages.module.css'

/**
 * Профилировщик оборачивает весь журнал: так в замер попадает и пересчёт данных внутри контейнера.
 * ?version=baseline открывает исходную версию, чтобы на защите сравнить её с оптимизированной.
 */
export function JournalPage() {
  const [params] = useSearchParams()
  const isBaseline = params.get('version') === 'baseline'

  return (
    <>
      <MeasuredArea key={isBaseline ? 'baseline' : 'optimized'}>
        {isBaseline ? <BaselineJournalContainer /> : <JournalContainer />}
      </MeasuredArea>
      <RenderMeter>
        <nav className={styles.versions} aria-label="Версия журнала">
          <Link to="/journal" aria-current={isBaseline ? undefined : 'page'}>
            Оптимизированная
          </Link>
          <Link to="/journal?version=baseline" aria-current={isBaseline ? 'page' : undefined}>
            Исходная
          </Link>
        </nav>
      </RenderMeter>
    </>
  )
}
