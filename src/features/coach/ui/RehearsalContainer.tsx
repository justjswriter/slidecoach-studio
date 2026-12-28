import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { AsyncView, Button, PageHeader } from '@/shared/ui'
import { coachApi, slideUrl } from '../api/coachApi'
import type { RehearsalState } from '../model/liveRehearsal'
import { cueRubric, cueTexts, formatClock, formatNumber, reasonText, rubricLabels, stepText } from '../model/texts'
import type { SessionDetail } from '../model/types'
import { useCoachQuery } from '../model/useCoachQuery'
import { useLiveRehearsal } from '../model/useLiveRehearsal'
import { SessionTabs } from './SessionTabs'
import styles from './coach.module.css'

interface RehearsalContainerProps {
  sessionId: string
  onFinished: () => void
}

export function RehearsalContainer({ sessionId, onFinished }: RehearsalContainerProps) {
  const load = useCallback((signal: AbortSignal) => coachApi.session(sessionId, signal), [sessionId])
  const { data, status, error, reload } = useCoachQuery(sessionId, load)

  return (
    <AsyncView status={status} error={error} onRetry={reload}>
      {data && <RehearsalStage key={data.id} session={data} onFinished={onFinished} />}
    </AsyncView>
  )
}

const nextKeys = ['ArrowRight', 'PageDown', ' ']
const previousKeys = ['ArrowLeft', 'PageUp']

/** Кнопки листания не забирают фокус: иначе пробел нажал бы кнопку второй раз. */
const keepFocus = (event: MouseEvent) => event.preventDefault()

function RehearsalStage({ session, onFinished }: { session: SessionDetail; onFinished: () => void }) {
  const { state, rehearsal } = useLiveRehearsal(session.id, session.slides.length)
  const [useCamera, setUseCamera] = useState(true)

  useEffect(() => {
    if (state.phase === 'done') onFinished()
  }, [state.phase, onFinished])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select')) return
      const { slide } = rehearsal.getSnapshot()
      if (nextKeys.includes(event.key)) {
        event.preventDefault()
        rehearsal.goTo(slide + 1)
      } else if (previousKeys.includes(event.key)) {
        event.preventDefault()
        rehearsal.goTo(slide - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rehearsal])

  return (
    <>
      <PageHeader
        title={session.meta.title}
        description="Листайте слайды стрелками ← → или пробелом. Подсказка появляется не чаще раза в 30 секунд: в паузе или при смене слайда."
        action={<span className={styles.clock}>{formatClock(state.seconds)}</span>}
      />
      <SessionTabs sessionId={session.id} />
      <div className={styles.stage}>
        <section className={styles.slideBox} aria-label="Текущий слайд">
          <img className={styles.slideImage} src={slideUrl(session.id, state.slide)} alt={`Слайд ${state.slide}`} />
          {state.cue && (
            <div className={styles.cue} role="alert">
              <div>
                <small>{rubricLabels[cueRubric[state.cue.event]]}</small>
                {cueTexts[state.cue.event]}
              </div>
              <button type="button" onClick={() => rehearsal.dismissCue()}>
                Скрыть
              </button>
            </div>
          )}
          <div className={styles.slideNav}>
            <Button variant="secondary" onMouseDown={keepFocus} onClick={() => rehearsal.goTo(state.slide - 1)} disabled={state.slide === 1}>
              ← Назад
            </Button>
            <span className={styles.muted}>
              {state.slide} из {session.slides.length}
            </span>
            <Button
              variant="secondary"
              onMouseDown={keepFocus}
              onClick={() => rehearsal.goTo(state.slide + 1)}
              disabled={state.slide === session.slides.length}
            >
              Вперёд →
            </Button>
          </div>
        </section>
        <aside>
          {(state.phase === 'ready' || state.phase === 'starting' || state.phase === 'failed') && (
            <section className={styles.panel} aria-labelledby="consent-title">
              <h2 id="consent-title">Перед началом</h2>
              <label className={styles.check}>
                <input type="checkbox" checked disabled /> Микрофон — нужен для анализа речи
              </label>
              <label className={styles.check}>
                <input type="checkbox" checked={useCamera} onChange={(event) => setUseCamera(event.target.checked)} />
                <span>
                  Камера — поворот головы, свет и резкость считаются в браузере; на сервер уходят только числа, видео не
                  сохраняется
                </span>
              </label>
              <label className={styles.check}>
                <input type="checkbox" checked={state.cuesEnabled} onChange={(event) => rehearsal.setCuesEnabled(event.target.checked)} />
                Показывать подсказки во время репетиции
              </label>
              <p className={styles.note}>
                Первые ~30 секунд речи система изучает ваш обычный темп и громкость, поэтому подсказок о них в это время не будет.
                Звук сохраняется для отчёта.
              </p>
              <Button onClick={() => void rehearsal.start(useCamera)} disabled={state.phase === 'starting'}>
                {state.phase === 'starting' ? 'Подключаюсь…' : 'Начать репетицию'}
              </Button>
              {state.error && (
                <p role="alert" className={styles.error}>
                  {state.error}
                </p>
              )}
            </section>
          )}
          {state.phase === 'live' && <LivePanel state={state} onFinish={() => rehearsal.finish()} onCues={(on) => rehearsal.setCuesEnabled(on)} />}
          {(state.phase === 'saving' || state.phase === 'analysing' || state.phase === 'done') && (
            <section className={styles.panel} role="status">
              <h2>Анализ записи…</h2>
              <p>{state.step ? stepText(state.step) : 'сохраняю запись'}</p>
              <p className={styles.muted}>Обычно это занимает меньше минуты. Потом откроется отчёт.</p>
            </section>
          )}
        </aside>
      </div>
    </>
  )
}

interface LivePanelProps {
  state: RehearsalState
  onFinish: () => void
  onCues: (on: boolean) => void
}

function LivePanel({ state, onFinish, onCues }: LivePanelProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = state.cameraStream
  }, [state.cameraStream])

  return (
    <section className={styles.panel} aria-label="Идёт запись">
      <div className={styles.row}>
        <span className={styles.rec}>● Запись</span>
        <span className={styles.muted}>на связи с системой</span>
        <span className={styles.spacer} />
        <Button onClick={onFinish}>Завершить</Button>
      </div>
      {state.cameraStream && <video ref={videoRef} className={styles.camera} autoPlay muted playsInline />}
      <div className={styles.muted} style={{ marginTop: 10 }}>
        Уровень микрофона
      </div>
      <div className={styles.meter} role="meter" aria-label="Уровень микрофона" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(state.level * 100)}>
        <i style={{ width: `${Math.round(state.level * 100)}%` }} />
      </div>
      <label className={styles.check}>
        <input type="checkbox" checked={state.cuesEnabled} onChange={(event) => onCues(event.target.checked)} />
        Показывать подсказки
      </label>
      <dl className={styles.facts}>
        <Fact label="Распознано слов" value={String(state.words)} />
        <Fact label="Задержка распознавания" value={state.lagSeconds === null ? '–' : `${formatNumber(state.lagSeconds)} с`} />
        <Fact label="Темп за 10 с" value={state.wpm === null ? '–' : `${Math.round(state.wpm)} сл/мин`} />
        <Fact label="Темп на насыщенном слайде" value={state.paceState ? reasonText(state.paceState).replace('.', ',') : '–'} />
        <Fact label="Качество звука" value={state.audioQuality === null ? '–' : formatNumber(state.audioQuality, 2)} />
        <Fact label="Подсказок показано" value={String(state.cuesShown)} />
        <Fact label="Лицо в кадре" value={faceText(state)} />
      </dl>
    </section>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function faceText(state: RehearsalState) {
  if (state.camera === 'off') return 'камера выключена'
  if (state.camera === 'loading') return 'загружается модель…'
  if (state.camera === 'unavailable') return 'модель недоступна'
  if (state.faceDetected === null) return '–'
  return state.faceDetected ? `да, поворот ${Math.round(state.faceYaw ?? 0)}°` : 'нет'
}
