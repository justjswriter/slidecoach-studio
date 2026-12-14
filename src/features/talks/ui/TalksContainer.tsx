import { useState } from 'react'
import { useAppDispatch } from '@/shared/store'
import { AsyncView, Button, Modal, PageHeader } from '@/shared/ui'
import { createTalk } from '../model/talksSlice'
import type { NewTalk, Readiness } from '../model/types'
import { useTalks } from '../model/useTalks'
import { TalkForm } from './TalkForm'
import { TalkList } from './TalkList'

interface TalksContainerProps {
  readinessOf: (talkId: string) => Readiness | null
  hrefOf: (talkId: string) => string
}

export function TalksContainer({ readinessOf, hrefOf }: TalksContainerProps) {
  const dispatch = useAppDispatch()
  const { talks, status, error, reload } = useTalks()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  function closeForm() {
    setIsFormOpen(false)
    setFormError(null)
  }

  async function handleCreate(talk: NewTalk) {
    const result = await dispatch(createTalk(talk))
    if (createTalk.fulfilled.match(result)) closeForm()
    else setFormError(result.error.message ?? 'Не удалось сохранить')
  }

  return (
    <>
      <PageHeader
        title="Выступления"
        description="Доклады, к которым вы готовитесь, и готовность каждого."
        action={<Button onClick={() => setIsFormOpen(true)}>Новое выступление</Button>}
      />
      <AsyncView
        status={status}
        error={error}
        onRetry={reload}
        isEmpty={talks.length === 0}
        emptyText="Добавьте первое выступление, чтобы начать подготовку."
      >
        <TalkList talks={talks} readinessOf={readinessOf} hrefOf={hrefOf} />
      </AsyncView>
      {isFormOpen && (
        <Modal title="Новое выступление" onClose={closeForm}>
          <TalkForm error={formError} onSubmit={handleCreate} />
        </Modal>
      )}
    </>
  )
}
