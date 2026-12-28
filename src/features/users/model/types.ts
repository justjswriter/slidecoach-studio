import type { Role } from '@/shared/access'

export interface Account {
  id: string
  name: string
  email: string
  position: string
  department: string
  role: Role
}
