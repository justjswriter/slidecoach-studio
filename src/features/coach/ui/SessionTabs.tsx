import { NavLink } from 'react-router'
import { coachPaths } from '../model/paths'
import styles from './coach.module.css'

/** Три шага работы с одним выступлением. */
export function SessionTabs({ sessionId }: { sessionId: string }) {
  return (
    <nav className={styles.tabs} aria-label="Шаги работы с выступлением">
      <NavLink to={coachPaths.setup(sessionId)}>1. Настройка слайдов</NavLink>
      <NavLink to={coachPaths.rehearse(sessionId)}>2. Репетиция</NavLink>
      <NavLink to={coachPaths.report(sessionId)}>3. Отчёт</NavLink>
    </nav>
  )
}
