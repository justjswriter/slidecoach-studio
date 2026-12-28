import { eventExplanations, eventLabels, formatNumber, reasonText } from './texts'
import type { FindingEvent, Report, Rubric } from './types'

export interface ReviewItem {
  key: string
  t: number
  slide: number
  title: string
  text: string
  detail: string
  excerpt: { t: number; text: string } | null
}

export const rubrics: Rubric[] = ['Delivery', 'Structure', 'Interaction', 'Content']

/** Замечания отчёта по четырём разделам рубрики. Каждое ведёт к моменту записи. */
export function groupReport(report: Report): Record<Rubric, ReviewItem[]> {
  const groups: Record<Rubric, ReviewItem[]> = { Delivery: [], Structure: [], Interaction: [], Content: [] }
  const baseline = report.baseline.valid && report.baseline.wpm ? Math.round(report.baseline.wpm) : null

  report.findings.forEach((finding, index) => {
    const text =
      finding.event === 'pace_dense' && baseline
        ? `Темп заметно выше вашей нормы (${baseline} сл/мин), а на слайде много текста.`
        : eventExplanations[finding.event]
    groups[finding.rubric].push({
      key: `f${index}`,
      t: Math.max(0, finding.start - report.params.window_s),
      slide: finding.slide,
      title: eventLabels[finding.event],
      text,
      detail: `окон подряд: ${finding.n}, уверенность R = ${formatNumber(finding.R_max, 2)}`,
      excerpt: null,
    })
  })

  report.concept_review.forEach((item, index) => {
    groups.Content.push({
      key: `c${index}`,
      t: item.seg_start,
      slide: item.slide,
      title: 'Вопрос для самопроверки',
      text: `Объяснено ли понятие «${item.concept}» на слайде ${item.slide}? Проверьте фрагмент или добавьте пример.`,
      detail: `совпадение со словами слайда C = ${item.C_lex === null ? '–' : formatNumber(item.C_lex, 2)} · ${reasonText(item.status)}`,
      excerpt: item.excerpt ? { t: item.excerpt_t ?? item.seg_start, text: item.excerpt } : null,
    })
  })

  return groups
}

export interface AbstentionRow {
  event: FindingEvent
  evaluated: number
  total: number
  reasons: string
}

/** Сколько окон система смогла оценить по каждому признаку и почему воздержалась в остальных. */
export function abstentionRows(report: Report): AbstentionRow[] {
  return (Object.entries(report.abstentions) as Array<[FindingEvent, Record<string, number>]>).map(([event, counts]) => {
    const total = Object.values(counts).reduce((sum, value) => sum + value, 0)
    const reasons = Object.entries(counts)
      .filter(([reason]) => reason !== 'evaluated')
      .sort((a, b) => b[1] - a[1])
      .map(([reason, value]) => `${reasonText(reason)} (${value})`)
      .join('; ')
    return { event, evaluated: counts.evaluated ?? 0, total, reasons }
  })
}
