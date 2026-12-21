export interface RenderStats {
  commits: number
  lastMs: number
  totalMs: number
  rowsInDom: number
}

const empty: RenderStats = { commits: 0, lastMs: 0, totalMs: 0, rowsInDom: 0 }
let stats = empty
let isScheduled = false
const listeners = new Set<() => void>()

function publish() {
  isScheduled = false
  stats = { ...stats, rowsInDom: document.querySelectorAll('[data-journal-row]').length }
  listeners.forEach((listener) => listener())
}

/**
 * Хранилище замеров вне дерева React. Если бы замер хранился в состоянии измеряемого
 * компонента, каждый замер вызывал бы новый рендер и новый замер.
 */
export const renderStats = {
  record(actualDuration: number) {
    stats = { ...stats, commits: stats.commits + 1, lastMs: actualDuration, totalMs: stats.totalMs + actualDuration }
    if (isScheduled) return
    isScheduled = true
    requestAnimationFrame(publish)
  },
  reset() {
    stats = empty
    requestAnimationFrame(publish)
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
  get: () => stats,
}
