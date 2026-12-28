import type { Role } from '@/shared/access'

export interface User {
  id: string
  name: string
  email: string
  position: string
  department: string
  role: Role
}

export interface Credentials {
  email: string
  password: string
}

/** Роли здесь нет намеренно: её меняет только администратор. */
export type ProfileChanges = Pick<User, 'name' | 'position'>
