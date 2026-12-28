export const storageKeys = {
  token: 'slidecoach.token',
  settings: 'slidecoach.settings',
  /** Номер в ключе меняется вместе со структурой демо-данных: старые данные просто не читаются. */
  mockDb: 'slidecoach.mock-db.v4',
  applicationDraft: 'slidecoach.application-draft',
} as const
