import type { ApiFailure } from '../store'
import { HttpError } from './httpClient'

/** Ответ сервера с ошибкой превращает в данные для Redux, остальные ошибки (сеть, отмена) пробрасывает дальше. */
export function toFailure(error: unknown): ApiFailure {
  if (error instanceof HttpError) return { status: error.status, message: error.message, field: error.field }
  throw error
}
