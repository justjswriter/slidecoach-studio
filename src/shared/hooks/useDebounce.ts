import { useEffect, useState } from 'react'

/** Возвращает значение с задержкой: оно обновится, когда ввод остановится на delay мс. */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
