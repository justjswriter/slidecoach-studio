import { useParams } from 'react-router'
import { useAuth } from '@/features/auth'
import { AccountCard, UsersLayout } from '@/features/users'

export { PermissionMatrix as RolesPage } from '@/features/users'

export function UsersPage() {
  return <UsersLayout hrefOf={(userId) => `/users/${userId}`} />
}

export function UserPage() {
  const { userId = '' } = useParams()
  const { user } = useAuth()
  // key сбрасывает незаконченный выбор роли при переходе к другому человеку.
  return <AccountCard key={userId} userId={userId} currentUserId={user?.id} />
}
