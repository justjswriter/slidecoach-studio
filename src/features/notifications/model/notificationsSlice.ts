import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit'

export interface Notification {
  id: string
  kind: 'success' | 'error'
  text: string
  createdAt: string
  isRead: boolean
  isToastVisible: boolean
}

type NewNotification = Pick<Notification, 'kind' | 'text'>

interface NotificationsState {
  items: Notification[]
}

const MAX_ITEMS = 30
const initialState: NotificationsState = { items: [] }

export const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    notificationAdded: {
      // Случайный id и время создаются здесь, чтобы сам редьюсер оставался чистой функцией.
      prepare: (notification: NewNotification) => ({
        payload: {
          ...notification,
          id: nanoid(),
          createdAt: new Date().toISOString(),
          isRead: false,
          isToastVisible: true,
        },
      }),
      reducer: (state, { payload }: PayloadAction<Notification>) => {
        state.items = [payload, ...state.items].slice(0, MAX_ITEMS)
      },
    },
    toastHidden: (state, { payload: id }: PayloadAction<string>) => {
      const item = state.items.find((notification) => notification.id === id)
      if (item) item.isToastVisible = false
    },
    allRead: (state) => {
      for (const item of state.items) item.isRead = true
    },
  },
  selectors: {
    selectNotifications: (state) => state.items,
    selectUnreadCount: (state) => state.items.filter((item) => !item.isRead).length,
  },
})

export const { allRead, notificationAdded, toastHidden } = notificationsSlice.actions
