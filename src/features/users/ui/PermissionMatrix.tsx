import { hasPermission, permissionLabels, permissions, roleLabels, roles } from '@/shared/access'
import styles from './users.module.css'

/** Таблица строится из того же объекта, который проверяет доступ, поэтому не может разойтись с кодом. */
export function PermissionMatrix() {
  return (
    <section className={styles.panel}>
      <h2>Что может каждая роль</h2>
      <div className={styles.tableWrap}>
        <table>
          <thead>
            <tr>
              <th scope="col">Право</th>
              {roles.map((role) => (
                <th key={role} scope="col">
                  {roleLabels[role]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((permission) => (
              <tr key={permission}>
                <th scope="row">{permissionLabels[permission]}</th>
                {roles.map((role) => (
                  <td key={role}>{hasPermission(role, permission) ? 'Да' : '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.hint}>Выберите человека в списке, чтобы посмотреть или изменить его роль.</p>
    </section>
  )
}
