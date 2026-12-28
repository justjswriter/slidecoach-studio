import { Link } from 'react-router'
import { LoginContainer, type QuickAccount } from '@/features/auth'
import { roleLabels, roles } from '@/shared/access'
import { demoEmails, demoPassword } from '@/shared/config/demoAccounts'
import styles from './pages.module.css'

const quickAccounts: QuickAccount[] = roles.map((role) => ({
  label: roleLabels[role],
  credentials: { email: demoEmails[role], password: demoPassword },
}))

export function LoginPage() {
  return (
    <main className={styles.login}>
      <section className={styles.panel}>
        <h1>SlideCoach Studio</h1>
        <p>Подготовка выступлений и аналитика репетиций</p>
        <LoginContainer quickAccounts={quickAccounts} />
        <p className={styles.hint}>
          Выступаете впервые? <Link to="/register">Подать заявку на доклад</Link>
        </p>
      </section>
    </main>
  )
}
