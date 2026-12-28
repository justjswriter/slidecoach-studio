import { useEffect, useState } from 'react'

/**
 * Поле ввода, которое отдаёт значение наружу только после паузы.
 * Источник истины снаружи (адрес страницы): если он изменился сам, например по кнопке «Назад», поле подхватит новое значение.
 * Собственное отправленное значение, вернувшееся снаружи, ввод не сбивает.
 */
export function useDebouncedCommit(value: string, commit: (value: string) => void, delay = 300) {
  const [draft, setDraft] = useState(value)
  const [seen, setSeen] = useState(value)
  const [sent, setSent] = useState(value)

  if (value !== seen) {
    setSeen(value)
    if (value !== sent) {
      setSent(value)
      setDraft(value)
    }
  }

  useEffect(() => {
    if (draft === sent) return
    const timer = setTimeout(() => {
      setSent(draft)
      commit(draft)
    }, delay)
    return () => clearTimeout(timer)
  }, [draft, sent, commit, delay])

  return [draft, setDraft] as const
}
