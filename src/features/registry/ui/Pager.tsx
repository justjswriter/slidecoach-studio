import { Button } from '@/shared/ui'
import styles from './registry.module.css'

interface PagerProps {
  page: number
  pageCount: number
  onChange: (page: number) => void
}

export function Pager({ page, pageCount, onChange }: PagerProps) {
  if (pageCount === 1) return null
  return (
    <nav className={styles.pager} aria-label="Страницы реестра">
      <Button variant="secondary" disabled={page === 1} onClick={() => onChange(page - 1)}>
        Назад
      </Button>
      <span>
        Страница {page} из {pageCount}
      </span>
      <Button variant="secondary" disabled={page === pageCount} onClick={() => onChange(page + 1)}>
        Вперёд
      </Button>
    </nav>
  )
}
