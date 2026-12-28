import { Link } from 'react-router'
import { formatDate } from '@/shared/lib/dates'
import { formatLabels } from '../model/schema'
import { steps, type StepId } from '../model/steps'
import { useApplicationForm } from '../model/useApplicationForm'
import styles from './application.module.css'

interface ReviewStepProps {
  invalidSteps: StepId[]
  hrefOf: (step: StepId) => string
}

export function ReviewStep({ invalidSteps, hrefOf }: ReviewStepProps) {
  const { getValues, register, formState } = useApplicationForm()
  const { account, talk, coauthors, plan } = getValues()
  const problems = steps.filter(({ id }) => id !== 'review' && invalidSteps.includes(id))
  const consentError = formState.errors.consent?.message

  return (
    <>
      {problems.length > 0 && (
        <div className={styles.problems} role="alert">
          <strong>Перед отправкой нужно исправить:</strong>
          <ul>
            {problems.map(({ id, title }) => (
              <li key={id}>
                <Link to={hrefOf(id)}>{title}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <dl className={styles.summary}>
        <div>
          <dt>Докладчик</dt>
          <dd>
            {account.fullName}, {account.position}
            <br />
            {account.email}
          </dd>
        </div>
        <div>
          <dt>Доклад</dt>
          <dd>
            {talk.title}
            <br />
            {talk.event}, {talk.date && formatDate(talk.date)}, {talk.targetMinutes} мин, {formatLabels[talk.format]?.toLowerCase()}
            <br />
            {talk.department}
          </dd>
        </div>
        <div>
          <dt>Соавторы</dt>
          <dd>{coauthors.length ? coauthors.map(({ fullName }) => fullName).join(', ') : 'Нет'}</dd>
        </div>
        <div>
          <dt>План</dt>
          <dd>{plan.map(({ title, minutes }) => `${title} (${minutes} мин)`).join(', ')}</dd>
        </div>
      </dl>
      <label className={styles.consent}>
        <input
          type="checkbox"
          aria-invalid={consentError ? true : undefined}
          aria-describedby={consentError ? 'consent-error' : undefined}
          {...register('consent')}
        />
        <span>Данные верны, даю согласие передать их организаторам. Указанные соавторы об этом знают.</span>
      </label>
      {consentError && (
        <p id="consent-error" role="alert" className={styles.error}>
          {consentError}
        </p>
      )}
    </>
  )
}
