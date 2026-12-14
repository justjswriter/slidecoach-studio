import type { AsyncState } from './asyncState'

interface Load extends AsyncState {
  reload: () => void
}

/** Сводит несколько загрузок к одному состоянию: ошибка важнее загрузки, загрузка важнее успеха. */
export function mergeLoads(...loads: Load[]): Load {
  const failed = loads.filter((load) => load.status === 'failed')
  return {
    status: failed.length > 0 ? 'failed' : loads.every((load) => load.status === 'succeeded') ? 'succeeded' : 'loading',
    error: failed[0]?.error ?? null,
    reload: () => failed.forEach((load) => load.reload()),
  }
}
