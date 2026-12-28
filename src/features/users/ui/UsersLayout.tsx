import { NavLink, Outlet, useSearchParams } from 'react-router'
import { roleLabels, roles } from '@/shared/access'
import { AsyncView, PageHeader, SelectField } from '@/shared/ui'
import { useUsers } from '../model/useUsers'
import styles from './users.module.css'

const roleOptions = [{ value: '', label: 'Все роли' }, ...roles.map((value) => ({ value, label: roleLabels[value] }))]

/** Список слева не перезагружается при выборе человека: меняется только вложенный маршрут справа. */
export function UsersLayout({ hrefOf }: { hrefOf: (userId: string) => string }) {
  const { users, status, error, reload } = useUsers()
  const [params, setParams] = useSearchParams()
  const role = roles.find((item) => item === params.get('role')) ?? ''
  const visible = role ? users.filter((user) => user.role === role) : users
  const search = role ? `?role=${role}` : ''

  return (
    <>
      <PageHeader title="Пользователи и роли" description="Кто что может делать в системе. Роль меняет только администратор." />
      <AsyncView status={status} error={error} onRetry={reload}>
        <div className={styles.layout}>
          <div>
            <SelectField
              label="Роль"
              options={roleOptions}
              value={role}
              onChange={(event) => setParams(event.target.value ? { role: event.target.value } : {}, { preventScrollReset: true })}
            />
            <nav aria-label="Пользователи" className={styles.list}>
              {visible.map((user) => (
                <NavLink key={user.id} to={hrefOf(user.id) + search} preventScrollReset>
                  {user.name}
                  <small>
                    {roleLabels[user.role]}, {user.department}
                  </small>
                </NavLink>
              ))}
            </nav>
          </div>
          <Outlet />
        </div>
      </AsyncView>
    </>
  )
}
