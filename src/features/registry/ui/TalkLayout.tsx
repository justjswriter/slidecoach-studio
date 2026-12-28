import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { AsyncView, PageHeader } from '@/shared/ui'
import { useRegistryTalk } from '../model/useRegistryTalk'
import styles from './registry.module.css'
import { StatusBadge } from './StatusBadge'

export interface TalkTab {
  to: string
  label: string
}

interface TalkLayoutProps {
  talkId: string
  registryHref: string
  tabs: TalkTab[]
}

/** Общий макет карточки: загружает доклад один раз, а вкладки получают его через Outlet. */
export function TalkLayout({ talkId, registryHref, tabs }: TalkLayoutProps) {
  const { talk, status, error, errorCode, reload } = useRegistryTalk(talkId)
  const { state } = useLocation() as { state: { registrySearch?: string } | null }
  const backHref = registryHref + (state?.registrySearch ?? '')

  // 403 и 404 повторять бесполезно: ответ не изменится, поэтому вместо кнопки «Повторить» ссылка назад.
  if (errorCode === 403 || errorCode === 404) {
    return (
      <>
        <PageHeader title={errorCode === 403 ? 'Нет доступа' : 'Доклад не найден'} description={error ?? undefined} />
        <Link to={registryHref}>К реестру</Link>
      </>
    )
  }

  return (
    <>
      <Link to={backHref} className={styles.back}>
        ← К реестру
      </Link>
      <AsyncView status={talk ? 'succeeded' : status} error={error} onRetry={reload}>
        {talk && (
          <>
            <PageHeader
              title={talk.title}
              description={`${talk.speakerName}, ${talk.department}`}
              action={<StatusBadge status={talk.status} />}
            />
            <nav className={styles.tabs} aria-label="Разделы доклада">
              {tabs.map(({ to, label }) => (
                <NavLink key={label} to={to} end state={state} replace>
                  {label}
                </NavLink>
              ))}
            </nav>
            <Outlet context={talk} />
          </>
        )}
      </AsyncView>
    </>
  )
}
