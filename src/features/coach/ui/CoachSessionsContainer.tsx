import { useCallback, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { AsyncView, Button, PageHeader, SelectField, TextField } from '@/shared/ui'
import { coachApi } from '../api/coachApi'
import { coachPaths } from '../model/paths'
import { isSampleSession } from '../model/sessions'
import { languageLabels, plural } from '../model/texts'
import type { Language, SessionSummary } from '../model/types'
import { useCoachQuery } from '../model/useCoachQuery'
import styles from './coach.module.css'

const languageOptions = (['ru', 'kk', 'en'] as Language[]).map((value) => ({ value, label: languageLabels[value] ?? value }))

interface CoachSessionsContainerProps {
  onCreated: (sessionId: string) => void
}

/** Выступления, загруженные в систему, и загрузка нового. */
export function CoachSessionsContainer({ onCreated }: CoachSessionsContainerProps) {
  const load = useCallback((signal: AbortSignal) => coachApi.sessions(signal), [])
  const { data, status, error, reload } = useCoachQuery('sessions', load)
  const [showSamples, setShowSamples] = useState(false)
  const samples = data?.filter(isSampleSession).length ?? 0
  const sessions = data?.filter((session) => showSamples || !isSampleSession(session))

  return (
    <>
      <PageHeader
        title="Репетиция с системой"
        description="Система слушает речь, смотрит на поворот головы и сверяет темп со слайдом. Во время репетиции она даёт короткие подсказки, после — отчёт."
      />
      <CreateSessionForm onCreated={onCreated} />
      <section className={styles.panel} aria-labelledby="sessions-title">
        <h2 id="sessions-title">Выступления в системе</h2>
        <AsyncView
          status={status}
          error={error}
          onRetry={reload}
          isEmpty={sessions?.length === 0}
          emptyText="Пока нет ни одного выступления. Загрузите слайды выше."
        >
          <div className={styles.sessions}>
            {sessions?.map((session) => <SessionCard key={session.id} session={session} />)}
          </div>
        </AsyncView>
        {samples > 0 && (
          <label className={styles.check}>
            <input type="checkbox" checked={showSamples} onChange={(event) => setShowSamples(event.target.checked)} />
            <span className={styles.muted}>Показать демонстрационные записи для экспериментов статьи ({samples})</span>
          </label>
        )}
      </section>
    </>
  )
}

function SessionCard({ session }: { session: SessionSummary }) {
  return (
    <article className={styles.session}>
      <div>
        <h3>{session.title}</h3>
        <div className={styles.muted}>
          {languageLabels[session.language] ?? session.language} · {plural(session.n_slides, ['слайд', 'слайда', 'слайдов'])} ·
          создано {session.created}
          {session.recorded && ` · запись ${session.recorded}`}{' '}
          <span className={session.has_report ? `${styles.badge} ${styles.badgeGood}` : styles.badge}>
            {session.has_report ? 'есть отчёт' : 'без записи'}
          </span>
        </div>
      </div>
      <div className={styles.links}>
        <Link to={coachPaths.setup(session.id)}>Настройка</Link>
        <Link to={coachPaths.rehearse(session.id)}>Репетиция</Link>
        {session.has_report && <Link to={coachPaths.report(session.id)}>Отчёт</Link>}
      </div>
    </article>
  )
}

function CreateSessionForm({ onCreated }: CoachSessionsContainerProps) {
  const [title, setTitle] = useState('')
  const [language, setLanguage] = useState<Language>('ru')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!file || !title.trim()) return
    setBusy(true)
    setError(null)
    const form = new FormData()
    form.append('title', title.trim())
    form.append('language', language)
    form.append('slides', file)
    try {
      const created = await coachApi.create(form)
      onCreated(created.id)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
      setBusy(false)
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="create-title">
      <h2 id="create-title">Новое выступление</h2>
      <form className={styles.createForm} onSubmit={submit}>
        <TextField
          label="Название"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Например: защита магистерской диссертации"
          required
        />
        <SelectField
          label="Язык выступления"
          value={language}
          options={languageOptions}
          onChange={(event) => setLanguage(event.target.value as Language)}
        />
        <label className={styles.file}>
          Слайды в PDF
          <input type="file" accept="application/pdf,.pdf" required onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        </label>
        <Button type="submit" disabled={busy || !file || !title.trim()}>
          {busy ? 'Читаю слайды…' : 'Загрузить'}
        </Button>
      </form>
      <p className={styles.muted}>Система извлечёт текст каждого слайда и посчитает, насколько он насыщен текстом.</p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </section>
  )
}
