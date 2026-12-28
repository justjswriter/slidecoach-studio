import { Link } from 'react-router'
import { steps, type StepId } from '../model/steps'
import styles from './application.module.css'

interface StepProgressProps {
  current: number
  furthest: number
  invalidSteps: StepId[]
  hrefOf: (step: StepId) => string
}

/** Показывает, где человек находится. На пройденные шаги можно вернуться, вперёд через шаг перепрыгнуть нельзя. */
export function StepProgress({ current, furthest, invalidSteps, hrefOf }: StepProgressProps) {
  return (
    <nav aria-label="Шаги заявки" className={styles.progress}>
      <p>
        Шаг {current + 1} из {steps.length}
      </p>
      <progress max={steps.length} value={current + 1} aria-label="Ход заполнения" />
      <ol>
        {steps.map(({ id, title }, index) => {
          const isReached = index <= furthest
          const state =
            index === current ? 'current' : !isReached ? 'ahead' : invalidSteps.includes(id) ? 'invalid' : index < furthest ? 'done' : 'ahead'
          const mark = { current: '', ahead: '', done: 'готово', invalid: 'нужно исправить' }[state]
          return (
            <li key={id} data-state={state}>
              {isReached && index !== current ? (
                <Link to={hrefOf(id)}>{title}</Link>
              ) : (
                <span aria-current={index === current ? 'step' : undefined}>{title}</span>
              )}
              {mark && <small>{mark}</small>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
