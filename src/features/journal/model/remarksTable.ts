import { remarkLabels, remarkTypes, type Remark, type RemarkFilters, type RemarkSummary, type SortState } from './types'

/** Фильтр сохраняет порядок записей, поэтому его можно применять к уже отсортированному списку. */
export function filterRemarks(remarks: Remark[], { query, type }: RemarkFilters): Remark[] {
  const text = query.trim().toLowerCase()
  if (!text && !type) return remarks
  return remarks.filter(
    (remark) =>
      (!type || remark.type === type) &&
      (!text || remark.talk.toLowerCase().includes(text) || remarkLabels[remark.type].toLowerCase().includes(text)),
  )
}

const sortValue = (remark: Remark, key: SortState['key']) => (key === 'type' ? remarkLabels[remark.type] : remark[key])

// Один объект сравнения на всё приложение. Вызов localeCompare(…, 'ru') готовит правила сравнения
// заново при каждом сравнении, а сортировка 5 000 строк делает их около 60 000.
const collator = new Intl.Collator('ru')

export function sortRemarks(remarks: Remark[], { key, direction }: SortState): Remark[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...remarks].sort((a, b) => {
    const x = sortValue(a, key)
    const y = sortValue(b, key)
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y))
    return sign * order
  })
}

/** Исходная сортировка из первой версии. Оставлена только для режима сравнения. */
export function sortRemarksBaseline(remarks: Remark[], { key, direction }: SortState): Remark[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...remarks].sort((a, b) => {
    const x = sortValue(a, key)
    const y = sortValue(b, key)
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'ru')
    return sign * order
  })
}

export function summarize(remarks: Remark[], reviewed: ReadonlySet<string>): RemarkSummary {
  const counts = Object.fromEntries(remarkTypes.map((type) => [type, 0])) as Record<Remark['type'], number>
  let reviewedCount = 0
  let high = 0
  for (const remark of remarks) {
    counts[remark.type] += 1
    if (reviewed.has(remark.id)) reviewedCount += 1
    if (remark.severity === 3) high += 1
  }
  let topType: Remark['type'] | null = null
  for (const type of remarkTypes) if (counts[type] > 0 && (!topType || counts[type] > counts[topType])) topType = type
  return { shown: remarks.length, reviewed: reviewedCount, high, topType, topCount: topType ? counts[topType] : 0 }
}

const plural = (count: number, [one, few, many]: [string, string, string]) => {
  const last = count % 10
  const lastTwo = count % 100
  if (last === 1 && lastTwo !== 11) return one
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few
  return many
}

export function formatValue({ type, value }: Remark): string {
  switch (type) {
    case 'fastPace':
      return `${value} сл/мин`
    case 'quietVoice':
      return `−${value} дБ`
    case 'longPause':
      return `${value.toFixed(1).replace('.', ',')} с`
    case 'turnedAway':
      return `${value} с`
    case 'contentGap':
      return `${value} ${plural(value, ['понятие', 'понятия', 'понятий'])}`
  }
}

export const formatCount = (count: number) => count.toLocaleString('ru-RU')
