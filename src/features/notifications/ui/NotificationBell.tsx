import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { allRead, notificationsSlice } from '../model/notificationsSlice'
import styles from './notifications.module.css'

const { selectNotifications, selectUnreadCount } = notificationsSlice.selectors

export function NotificationBell() {
  const dispatch = useAppDispatch()
  const notifications = useSelector(selectNotifications)
  const unreadCount = useSelector(selectUnreadCount)
  const [isOpen, setIsOpen] = useState(false)

  function toggle() {
    if (isOpen) dispatch(allRead())
    setIsOpen(!isOpen)
  }

  return (
    <div className={styles.bell}>
      <button type="button" aria-expanded={isOpen} onClick={toggle}>
        Уведомления{unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
      </button>
      {isOpen && (
        <div className={styles.popover}>
          {notifications.length === 0 ? (
            <p>Здесь появятся события: новые задачи, выступления и ошибки.</p>
          ) : (
            <ul>
              {notifications.map((item) => (
                <li key={item.id} className={styles[item.kind]}>
                  {item.text}
                  <time dateTime={item.createdAt}>
                    {new Date(item.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
