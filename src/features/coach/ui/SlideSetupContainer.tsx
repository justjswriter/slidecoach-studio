import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { AsyncView, Button, PageHeader } from '@/shared/ui'
import { coachApi, slideUrl } from '../api/coachApi'
import { coachPaths } from '../model/paths'
import { flagLabels, reasonText } from '../model/texts'
import type { SessionDetail, SlideConcepts, SlideFlag, SlideFlags } from '../model/types'
import { useCoachQuery } from '../model/useCoachQuery'
import { SessionTabs } from './SessionTabs'
import styles from './coach.module.css'

const flagNames: SlideFlag[] = ['title', 'question', 'demo']

/** Настройка преподавателя: тип слайда и ключевые понятия, которые студент должен объяснить. */
export function SlideSetupContainer({ sessionId }: { sessionId: string }) {
  const load = useCallback((signal: AbortSignal) => coachApi.session(sessionId, signal), [sessionId])
  const { data, status, error, reload } = useCoachQuery(sessionId, load)

  return (
    <AsyncView status={status} error={error} onRetry={reload}>
      {data && <SetupForm key={data.id} session={data} />}
    </AsyncView>
  )
}

function SetupForm({ session }: { session: SessionDetail }) {
  const [flags, setFlags] = useState<SlideFlags>(session.flags)
  const [concepts, setConcepts] = useState<Record<string, string>>(() =>
    Object.fromEntries(session.slides.map((slide) => [String(slide.index), (session.concepts[slide.index] ?? []).join('\n')])),
  )
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')

  function toggleFlag(slide: number, flag: SlideFlag) {
    setSaveState('idle')
    setFlags((current) => ({ ...current, [slide]: { ...current[slide], [flag]: !current[slide]?.[flag] } }))
  }

  async function save() {
    setSaveState('saving')
    const cleanConcepts: SlideConcepts = {}
    for (const [slide, text] of Object.entries(concepts)) {
      const lines = text.split('\n').map((line) => line.trim()).filter(Boolean)
      if (lines.length) cleanConcepts[slide] = lines
    }
    const cleanFlags: SlideFlags = {}
    for (const [slide, value] of Object.entries(flags)) {
      const set = Object.fromEntries(Object.entries(value).filter(([, on]) => on))
      if (Object.keys(set).length) cleanFlags[slide] = set
    }
    try {
      await coachApi.saveSetup(session.id, { concepts: cleanConcepts, flags: cleanFlags })
      setSaveState('saved')
    } catch {
      setSaveState('failed')
    }
  }

  return (
    <>
      <PageHeader
        title={session.meta.title}
        description="Отметьте слайды, где темп не оценивается, и перечислите ключевые понятия. Понятия — это идеи, которые нужно объяснить, а не слова для чтения вслух."
        action={
          <div className={styles.row}>
            <span className={styles.muted} role="status">
              {saveState === 'saved' && 'Сохранено'}
              {saveState === 'failed' && 'Не удалось сохранить'}
            </span>
            <Button onClick={save} disabled={saveState === 'saving'}>
              {saveState === 'saving' ? 'Сохраняю…' : 'Сохранить настройку'}
            </Button>
            <Link to={coachPaths.rehearse(session.id)}>К репетиции →</Link>
          </div>
        }
      />
      <SessionTabs sessionId={session.id} />
      <section className={styles.panel}>
        <table className={styles.slides}>
          <thead>
            <tr>
              <th>Слайд</th>
              <th>Текст слайда</th>
              <th>Тип</th>
              <th>Ключевые понятия (по одному в строке)</th>
            </tr>
          </thead>
          <tbody>
            {session.slides.map((slide) => (
              <tr key={slide.index}>
                <td>
                  <img className={styles.thumb} src={slideUrl(session.id, slide.index)} alt={`Слайд ${slide.index}`} loading="lazy" />
                  <span className={styles.muted}>№ {slide.index}</span>
                </td>
                <td>
                  <div className={styles.muted}>
                    {reasonText(slide.text_source)} · слов: {slide.words} · насыщенность D = {slide.density ?? '–'}
                  </div>
                  <div className={styles.slideText}>{slide.text.slice(0, 400)}</div>
                </td>
                <td>
                  <div className={styles.flags}>
                    {flagNames.map((flag) => (
                      <label key={flag}>
                        <input
                          type="checkbox"
                          checked={Boolean(flags[slide.index]?.[flag])}
                          onChange={() => toggleFlag(slide.index, flag)}
                        />
                        {flagLabels[flag]}
                      </label>
                    ))}
                  </div>
                </td>
                <td>
                  <textarea
                    className={styles.concepts}
                    aria-label={`Ключевые понятия слайда ${slide.index}`}
                    value={concepts[slide.index] ?? ''}
                    onChange={(event) => {
                      setSaveState('idle')
                      setConcepts((current) => ({ ...current, [slide.index]: event.target.value }))
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
