import type { Role } from '../access'

export const demoPassword = 'demo1234'

/** Вымышленные учётные записи для демонстрации. В настоящем приложении этого файла не будет. */
export const demoEmails: Record<Role, string> = {
  user: 'demo@slidecoach.test',
  manager: 'manager@slidecoach.test',
  admin: 'admin@slidecoach.test',
}
