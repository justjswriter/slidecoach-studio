export const reviewStatuses = ['submitted', 'approved', 'returned'] as const
export type ReviewStatus = (typeof reviewStatuses)[number]
export type ReviewDecision = Exclude<ReviewStatus, 'submitted'>

export const statusLabels: Record<ReviewStatus, string> = {
  submitted: 'На рассмотрении',
  approved: 'Допущен',
  returned: 'На доработке',
}

export interface RegistryRow {
  id: string
  title: string
  speakerName: string
  department: string
  date: string
  status: ReviewStatus
}

export interface RegistryRehearsal {
  id: string
  date: string
  wordsPerMinute: number
  remarks: number
}

export interface Review {
  reviewer: string
  date: string
  comment: string
}

export interface RegistryTalk extends RegistryRow {
  speakerId: string
  event: string
  targetMinutes: number
  summary: string
  rehearsals: RegistryRehearsal[]
  review: Review | null
}

export interface RegistryPage {
  items: RegistryRow[]
  total: number
  page: number
  pageCount: number
  /** Кафедры, доступные этому пользователю: по ним строится фильтр. */
  departments: string[]
}
