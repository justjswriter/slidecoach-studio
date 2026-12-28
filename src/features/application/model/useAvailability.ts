import { useCallback, useEffect, useState } from 'react'
import { useAppDispatch } from '@/shared/store'
import type { UniqueField } from '../api/applicationApi'
import { checkAvailability } from './applicationThunks'

export type AvailabilityStatus = 'idle' | 'checking' | 'available' | 'taken' | 'failed'

export interface Availability {
  status: AvailabilityStatus
  retry: () => void
}

export const AVAILABILITY_DELAY = 400

interface Answer {
  value: string
  status: 'available' | 'taken' | 'failed'
}

/**
 * Проверяет на сервере, свободно ли значение. value === null означает, что синхронная проверка ещё не пройдена
 * и спрашивать сервер рано.
 *
 * Ответ хранится вместе со значением, для которого он получен. Статус «проверяем» не записывается, а вычисляется:
 * как только значение изменилось, прежний ответ перестаёт подходить. Поэтому нет момента, когда новое значение
 * уже введено, а кнопка «Далее» ещё опирается на старый ответ.
 */
export function useAvailability(field: UniqueField, value: string | null): Availability {
  const dispatch = useAppDispatch()
  const [answer, setAnswer] = useState<Answer | null>(null)
  const isAnswered = answer !== null && answer.value === value

  useEffect(() => {
    if (value === null || isAnswered) return
    let request: ReturnType<ReturnType<typeof checkAvailability>> | undefined

    const timer = setTimeout(async () => {
      request = dispatch(checkAvailability({ field, value }))
      const result = await request
      if (result.meta.requestStatus === 'rejected' && result.meta.aborted) return
      const isAvailable = checkAvailability.fulfilled.match(result) ? result.payload.isAvailable : null
      setAnswer({ value, status: isAvailable === null ? 'failed' : isAvailable ? 'available' : 'taken' })
    }, AVAILABILITY_DELAY)

    return () => {
      clearTimeout(timer)
      request?.abort()
    }
  }, [dispatch, field, value, isAnswered])

  const retry = useCallback(() => setAnswer(null), [])

  return { status: value === null ? 'idle' : isAnswered ? answer.status : 'checking', retry }
}
