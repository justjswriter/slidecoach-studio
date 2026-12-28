import { useCallback, useEffect, useState } from 'react'
import type { LoadStatus } from '@/shared/lib/asyncState'

interface Result<T> {
  key: string
  data?: T
  error?: string
}

/**
 * Загрузка с сервера системы. Эти данные нужны одной странице, поэтому они не хранятся в Redux.
 * `load` должен быть стабильным (useCallback), `key` меняется вместе с тем, что загружается.
 */
export function useCoachQuery<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)
  const currentKey = `${key}#${attempt}`

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(
      (data) => setResult({ key: currentKey, data }),
      (error: unknown) => {
        if (!controller.signal.aborted) setResult({ key: currentKey, error: error instanceof Error ? error.message : String(error) })
      },
    )
    return () => controller.abort()
  }, [currentKey, load])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  const isCurrent = result?.key === currentKey
  const status: LoadStatus = !isCurrent ? 'loading' : result.error ? 'failed' : 'succeeded'

  return { data: isCurrent ? result.data : undefined, status, error: isCurrent ? (result.error ?? null) : null, reload }
}
