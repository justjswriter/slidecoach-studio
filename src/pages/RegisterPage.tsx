import { useParams } from 'react-router'
import { ApplicationWizard } from '@/features/application'
import styles from './pages.module.css'

export function RegisterPage() {
  const { step } = useParams()

  return (
    <main className={styles.register}>
      <h1>Заявка на доклад</h1>
      <p>Вместе с заявкой создаётся учётная запись докладчика в SlideCoach Studio.</p>
      <ApplicationWizard
        stepId={step}
        hrefOf={(id) => `/register/${id}`}
        loginLinkOf={(id) => ({ to: '/login', state: { from: { pathname: `/registry/${id}` } } })}
      />
    </main>
  )
}
