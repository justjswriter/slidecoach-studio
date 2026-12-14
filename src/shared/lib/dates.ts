const DAY = 24 * 60 * 60 * 1000

/** Дата в формате YYYY-MM-DD по местному времени. */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY)

export const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
