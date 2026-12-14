import { LoginContainer } from '@/features/auth'
import styles from './pages.module.css'

export function LoginPage() {
  return (
    <main className={styles.login}>
      <section className={styles.panel}>
        <h1>SlideCoach Studio</h1>
        <p>Подготовка выступлений и аналитика репетиций</p>
        <LoginContainer />
        <p className={styles.hint}>
          Демо-вход: <code>demo@slidecoach.test</code>, пароль <code>demo1234</code>
        </p>
      </section>
    </main>
  )
}
