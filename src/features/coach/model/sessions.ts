import type { SessionSummary } from './types'

/**
 * Синтетические записи и автоматические прогоны прототипа нужны для экспериментов статьи.
 * В списке они скрыты, но на диске остаются.
 */
export const isSampleSession = (session: SessionSummary) =>
  /^(demo|sweep)-/.test(session.id) || session.title === 'Browser end-to-end rehearsal'
