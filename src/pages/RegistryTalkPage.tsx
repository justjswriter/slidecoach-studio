import { useParams } from 'react-router'
import { useAuth } from '@/features/auth'
import { TalkLayout, type TalkTab } from '@/features/registry'

export { TalkOverview as OverviewTab, TalkRehearsals as RehearsalsTab } from '@/features/registry'

export function RegistryTalkPage() {
  const { talkId = '' } = useParams()
  const { can } = useAuth()
  const base = `/registry/${talkId}`

  const tabs: TalkTab[] = [
    { to: base, label: 'О докладе' },
    { to: `${base}/rehearsals`, label: 'Репетиции' },
  ]
  if (can('registry:review')) tabs.push({ to: `${base}/review`, label: 'Решение' })

  return <TalkLayout talkId={talkId} registryHref="/registry" tabs={tabs} />
}
