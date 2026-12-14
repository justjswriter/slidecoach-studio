import { ProfileContainer } from '@/features/auth'
import { SettingsForm } from '@/features/settings'
import { PageHeader } from '@/shared/ui'
import styles from './pages.module.css'

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Профиль и настройки" />
      <div className={styles.columns}>
        <section className={styles.panel}>
          <h2>Профиль</h2>
          <ProfileContainer />
        </section>
        <section className={styles.panel}>
          <h2>Настройки</h2>
          <SettingsForm />
        </section>
      </div>
    </>
  )
}
