import { RegistryContainer } from '@/features/registry'

export function RegistryPage() {
  return <RegistryContainer hrefOf={(talkId) => `/registry/${talkId}`} />
}
