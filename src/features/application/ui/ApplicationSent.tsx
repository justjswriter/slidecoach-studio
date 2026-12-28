import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import type { SubmittedApplication } from '../api/applicationApi'
import styles from './application.module.css'

interface ApplicationSentProps {
  application: SubmittedApplication
  loginLink: { to: string; state: unknown }
}

export function ApplicationSent({ application, loginLink }: ApplicationSentProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <section className={styles.form}>
      <h2 ref={heading} tabIndex={-1}>
        Заявка отправлена
      </h2>
      <p>
        Доклад «{application.title}» ждёт решения руководителя. Номер заявки: <strong>{application.id}</strong>.
      </p>
      <p>
        <Link to={loginLink.to} state={loginLink.state}>
          Войти
        </Link>{' '}
        с почтой {application.email} и посмотреть заявку.
      </p>
    </section>
  )
}
