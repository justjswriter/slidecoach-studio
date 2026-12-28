import { useState } from 'react'
import { useAppDispatch } from '@/shared/store'
import { Button, TextField } from '@/shared/ui'
import { decideReview, fetchRegistryTalk } from '../model/registrySlice'
import type { ReviewDecision } from '../model/types'
import { useCurrentTalk } from '../model/useRegistryTalk'
import styles from './registry.module.css'

export function ReviewContainer() {
  const dispatch = useAppDispatch()
  const talk = useCurrentTalk()
  const [comment, setComment] = useState('')
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (talk.status !== 'submitted') {
    return <p className={styles.empty}>Решение уже принято. Оно показано на вкладке «О докладе».</p>
  }

  async function decide(decision: ReviewDecision) {
    if (decision === 'returned' && !comment.trim()) {
      setError('Напишите, что нужно доработать')
      return
    }
    setIsPending(true)
    setError(null)
    const result = await dispatch(decideReview({ id: talk.id, decision, comment }))
    setIsPending(false)
    if (decideReview.fulfilled.match(result)) return
    setError(result.payload?.message ?? result.error.message ?? 'Не удалось сохранить решение')
    // 409: пока страница была открыта, решение принял другой руководитель. Показываем актуальные данные.
    if (result.payload?.status === 409) void dispatch(fetchRegistryTalk(talk.id))
  }

  return (
    <section className={styles.panel}>
      <h2>Решение о допуске</h2>
      <TextField
        label="Комментарий докладчику (обязателен при возврате)"
        value={comment}
        maxLength={300}
        onChange={(event) => setComment(event.target.value)}
      />
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <Button disabled={isPending} onClick={() => decide('approved')}>
          Допустить
        </Button>
        <Button variant="secondary" disabled={isPending} onClick={() => decide('returned')}>
          Вернуть на доработку
        </Button>
      </div>
    </section>
  )
}
