import { useCallback, useState } from 'react'

function read<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<T>) } : fallback
  } catch {
    return fallback
  }
}

/** Состояние-объект, которое сохраняется в localStorage и переживает перезагрузку. */
export function useLocalStorage<T extends object>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => read(key, fallback))

  const update = useCallback(
    (patch: Partial<T>) => {
      const next = { ...read(key, fallback), ...patch }
      localStorage.setItem(key, JSON.stringify(next))
      setValue(next)
    },
    [key, fallback],
  )

  return [value, update] as const
}
