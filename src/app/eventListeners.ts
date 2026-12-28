import { createListenerMiddleware } from '@reduxjs/toolkit'
import { updateProfile } from '@/features/auth'
import { notificationAdded } from '@/features/notifications'
import { decideReview } from '@/features/registry'
import { createTalk } from '@/features/talks'
import { createTask, moveTask, tasksSlice } from '@/features/tasks'
import { changeRole } from '@/features/users'
import { roleLabels } from '@/shared/access'

type ListenerState = Parameters<typeof tasksSlice.selectors.selectById>[0]

/**
 * Связь между модулями через события.
 * tasks и talks не знают про notifications: соответствие «событие → уведомление» описано только здесь.
 */
export function createEventListeners() {
  const listeners = createListenerMiddleware<ListenerState>()

  listeners.startListening({
    actionCreator: createTalk.fulfilled,
    effect: ({ payload }, { dispatch }) => {
      dispatch(notificationAdded({ kind: 'success', text: `Добавлено выступление «${payload.title}»` }))
    },
  })

  listeners.startListening({
    actionCreator: createTask.fulfilled,
    effect: ({ payload }, { dispatch }) => {
      dispatch(notificationAdded({ kind: 'success', text: `Добавлена задача «${payload.title}»` }))
    },
  })

  listeners.startListening({
    actionCreator: moveTask.fulfilled,
    effect: ({ payload }, { dispatch }) => {
      if (payload.status !== 'done') return
      dispatch(notificationAdded({ kind: 'success', text: `Задача «${payload.title}» готова` }))
    },
  })

  listeners.startListening({
    actionCreator: moveTask.rejected,
    effect: ({ meta }, { dispatch, getState }) => {
      const title = tasksSlice.selectors.selectById(getState(), meta.arg.id)?.title ?? ''
      dispatch(notificationAdded({ kind: 'error', text: `Не удалось переместить «${title}». Статус возвращён.` }))
    },
  })

  listeners.startListening({
    actionCreator: updateProfile.fulfilled,
    effect: (_, { dispatch }) => {
      dispatch(notificationAdded({ kind: 'success', text: 'Профиль сохранён' }))
    },
  })

  listeners.startListening({
    actionCreator: updateProfile.rejected,
    effect: (_, { dispatch }) => {
      dispatch(notificationAdded({ kind: 'error', text: 'Не удалось сохранить профиль' }))
    },
  })

  listeners.startListening({
    actionCreator: decideReview.fulfilled,
    effect: ({ payload }, { dispatch }) => {
      const result = payload.status === 'approved' ? 'допущен' : 'возвращён на доработку'
      dispatch(notificationAdded({ kind: 'success', text: `Доклад «${payload.title}» ${result}` }))
    },
  })

  listeners.startListening({
    actionCreator: decideReview.rejected,
    effect: ({ payload, error }, { dispatch }) => {
      dispatch(notificationAdded({ kind: 'error', text: payload?.message ?? error.message ?? 'Решение не сохранено' }))
    },
  })

  listeners.startListening({
    actionCreator: changeRole.fulfilled,
    effect: ({ payload }, { dispatch }) => {
      dispatch(notificationAdded({ kind: 'success', text: `${payload.name}: новая роль «${roleLabels[payload.role]}»` }))
    },
  })

  return listeners
}
