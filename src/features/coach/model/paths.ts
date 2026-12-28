const base = (id: string) => `/coach/${encodeURIComponent(id)}`

/** Адреса страниц системы. Маршруты с этими адресами объявлены в app/routes.tsx. */
export const coachPaths = {
  list: '/coach',
  setup: (id: string) => `${base(id)}/setup`,
  rehearse: (id: string) => `${base(id)}/rehearse`,
  report: (id: string) => `${base(id)}/report`,
}
