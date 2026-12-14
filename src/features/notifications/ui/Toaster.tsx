import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useAppDispatch } from '@/shared/store'
import { notificationsSlice, toastHidden, type Notification } from '../model/notificationsSlice'
import styles from './notifications.module.css'

const TOAST_LIFETIME = 5000

export function Toaster() {
  const notifications = useSelector(notificationsSlice.selectors.selectNotifications)

  return (
    <div className={styles.toaster} role="status" aria-live="polite">
      {notifications
        .filter((item) => item.isToastVisible)
        .slice(0, 3)
        .map((item) => (
          <Toast key={item.id} notification={item} />
        ))}
    </div>
  )
}

function Toast({ notification }: { notification: Notification }) {
  const dispatch = useAppDispatch()
  const { id, kind, text } = notification

  useEffect(() => {
    const timer = setTimeout(() => dispatch(toastHidden(id)), TOAST_LIFETIME)
    return () => clearTimeout(timer)
  }, [dispatch, id])

  return <p className={styles[kind]}>{text}</p>
}
