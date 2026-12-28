import { useCallback, useRef } from 'react'
import { Link } from 'react-router'
import { AsyncView, PageHeader } from '@/shared/ui'
import { coachApi, fileUrl, slideUrl, traceUrl } from '../api/coachApi'
import { coachPaths } from '../model/paths'
import { abstentionRows, groupReport, rubrics } from '../model/report'
import { eventLabels, flagLabels, formatClock, formatNumber, languageLabels, reasonText, rubricColors, rubricLabels } from '../model/texts'
import type { Report, SlideFlag } from '../model/types'
import { useCoachQuery } from '../model/useCoachQuery'
import { SessionTabs } from './SessionTabs'
import { Timeline } from './Timeline'
import styles from './coach.module.css'

export function ReportContainer({ sessionId }: { sessionId: string }) {
  const load = useCallback((signal: AbortSignal) => coachApi.report(sessionId, signal), [sessionId])
  const { data, status, error, reload } = useCoachQuery(sessionId, load)

  return (
    <AsyncView status={status} error={error} onRetry={reload}>
      {data ? (
        <ReportView sessionId={sessionId} report={data} />
      ) : (
        <>
          <PageHeader title="Отчёт" />
          <SessionTabs sessionId={sessionId} />
          <div className={styles.panel}>
            Отчёта пока нет. <Link to={coachPaths.rehearse(sessionId)}>Проведите репетицию</Link>, и он появится здесь.
          </div>
        </>
      )}
    </AsyncView>
  )
}

function ReportView({ sessionId, report }: { sessionId: string; report: Report }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = seconds
    void audio.play()
  }, [])

  const groups = groupReport(report)
  const reviewCount = report.findings.length + report.concept_review.length
  const timing = report.timing_s

  return (
    <>
      <PageHeader
        title={report.meta.title}
        description={`Репетиция ${report.meta.recorded ?? ''} · язык речи: ${languageLabels[report.language_detected] ?? report.language_detected} · отчёт для самопроверки и преподавателя, это не оценка`}
        action={
          <a href={traceUrl(sessionId)} download>
            Скачать журнал решений
          </a>
        }
      />
      <SessionTabs sessionId={sessionId} />

      <div className={styles.stats}>
        <Stat label="Длительность" value={formatClock(report.duration_s)} />
        <Stat
          label="Ваша норма темпа"
          value={report.baseline.valid && report.baseline.wpm ? String(Math.round(report.baseline.wpm)) : 'не определена'}
          unit={report.baseline.valid ? 'сл/мин' : undefined}
        />
        <Stat
          label={report.live ? 'Подсказок показано вживую' : 'Подсказок по пересчёту'}
          value={String(report.live ? report.live.n_shown : report.cues.length)}
          unit={`не чаще раза в ${report.params.cooldown_s} с`}
        />
        <Stat label="Замечаний для проверки" value={String(reviewCount)} />
      </div>

      <section className={styles.panel}>
        <h2>Шкала времени</h2>
        <Timeline report={report} onSeek={seek} />
        <audio ref={audioRef} className={styles.audio} controls src={fileUrl(sessionId, report.media)} />
      </section>

      <div className={styles.groups}>
        {rubrics.map((rubric) => (
          <section key={rubric} className={styles.panel}>
            <h2>
              <span className={styles.rubric} style={{ background: rubricColors[rubric] }}>
                {rubricLabels[rubric]}
              </span>
            </h2>
            {groups[rubric].length === 0 && <p className={styles.muted}>Замечаний нет.</p>}
            {groups[rubric].map((item) => (
              <div key={item.key} className={styles.item}>
                <div>
                  <TimeButton seconds={item.t} onSeek={seek} />
                  <div className={styles.muted}>слайд {item.slide}</div>
                </div>
                <div>
                  <strong>{item.title}</strong> <span className={styles.muted}>· {item.detail}</span>
                  <div>{item.text}</div>
                  {item.excerpt && (
                    <div className={styles.excerpt}>
                      Ближайший фрагмент (<TimeButton seconds={item.excerpt.t} onSeek={seek} />): «{item.excerpt.text}»
                    </div>
                  )}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>

      {report.live && (
        <section className={styles.panel}>
          <h2>Подсказки во время репетиции</h2>
          <p className={styles.muted}>
            Показано: {report.live.n_shown} · скрыто студентом: {report.live.n_dismissed} · совпали с пересчётом по всей записи:{' '}
            {report.live.agree_with_replay} из {report.live.cues.length} (±{report.live.tolerance_s} с) · задержка показа (медиана):{' '}
            {num(report.live.display_latency_s.median)} с · распознавание фрагмента (медиана): {num(report.live.asr_compute_s.median)} с
          </p>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Повод</th>
                <th>Показана</th>
                <th>Слайд</th>
                <th>Подсказка</th>
                <th>Задержка</th>
              </tr>
            </thead>
            <tbody>
              {report.live.cues.length === 0 && (
                <tr>
                  <td colSpan={5} className={styles.muted}>
                    Подсказок не было.
                  </td>
                </tr>
              )}
              {report.live.cues.map((cue, i) => (
                <tr key={i}>
                  <td>
                    <TimeButton seconds={cue.t} onSeek={seek} />
                  </td>
                  <td>{cue.shown_at != null ? formatClock(cue.shown_at) : '–'}</td>
                  <td>{cue.slide}</td>
                  <td>
                    {eventLabels[cue.event]} {cue.dismissed && <span className={styles.muted}>(скрыта)</span>}
                  </td>
                  <td>{num(cue.display_latency_s ?? null, 2)} с</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className={styles.panel}>
        <h2>Пересчёт подсказок по всей записи</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Время</th>
              <th>Слайд</th>
              <th>Подсказка</th>
              <th>Ожидание паузы или причина</th>
            </tr>
          </thead>
          <tbody>
            {report.cues.map((cue, i) => (
              <tr key={`c${i}`}>
                <td>
                  <TimeButton seconds={cue.t} onSeek={seek} />
                </td>
                <td>{cue.slide}</td>
                <td>{eventLabels[cue.event]}</td>
                <td>{formatNumber(cue.delay_s)} с</td>
              </tr>
            ))}
            {report.cues_moved_to_report.map((cue, i) => (
              <tr key={`m${i}`} className={styles.muted}>
                <td>
                  <TimeButton seconds={cue.t} onSeek={seek} />
                </td>
                <td>{cue.slide}</td>
                <td>{eventLabels[cue.event]}</td>
                <td>{reasonText(cue.reason)}</td>
              </tr>
            ))}
            {report.cues.length + report.cues_moved_to_report.length === 0 && (
              <tr>
                <td colSpan={4} className={styles.muted}>
                  Ни одна подсказка не прошла проверки на устойчивость, качество сигнала и интервал.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className={styles.panel}>
        <h2>Слайды</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th />
              <th>Слайд</th>
              <th>Время</th>
              <th>Показов</th>
              <th>Насыщенность D</th>
              <th>Темп, медиана</th>
              <th>Текст</th>
            </tr>
          </thead>
          <tbody>
            {report.per_slide.map((slide) => (
              <tr key={slide.slide}>
                <td>
                  <img className={styles.thumb} style={{ width: 90 }} src={slideUrl(sessionId, slide.slide)} alt={`Слайд ${slide.slide}`} loading="lazy" />
                </td>
                <td>
                  {slide.slide}{' '}
                  {(Object.keys(slide.flags) as SlideFlag[]).map((flag) => (
                    <span key={flag} className={styles.badge}>
                      {flagLabels[flag]}
                    </span>
                  ))}
                </td>
                <td>{formatClock(slide.time_s)}</td>
                <td>{slide.visits}</td>
                <td>{slide.density === null ? 'не прочитан' : formatNumber(slide.density, 2)}</td>
                <td>{slide.median_wpm === null ? '–' : Math.round(slide.median_wpm)}</td>
                <td className={styles.muted}>{reasonText(slide.text_source)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={styles.panel}>
        <h2>Надёжность признаков и воздержание</h2>
        <p className={styles.muted}>
          Система не делает вывод, если сигнал ненадёжен. Отношение сигнал/шум: {formatNumber(report.signal.session_snr_db)} дБ · окон:{' '}
          {report.n_windows} по {report.params.window_s} с с шагом {report.params.hop_s} с · норма:{' '}
          {report.baseline.valid
            ? `${Math.round(report.baseline.voiced_s ?? 0)} с речи в первые ${report.params.calib_s} с`
            : reasonText(report.baseline.reason ?? '')}
        </p>
        <table className={styles.table}>
          <tbody>
            {abstentionRows(report).map((row) => (
              <tr key={row.event}>
                <td>{eventLabels[row.event]}</td>
                <td style={{ width: 200 }}>
                  <div className={styles.bar}>
                    <i style={{ width: `${row.total ? (100 * row.evaluated) / row.total : 0}%` }} />
                  </div>
                  <span className={styles.muted}>
                    оценено {row.evaluated} из {row.total} окон
                  </span>
                </td>
                <td className={styles.muted}>{row.reasons || '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={styles.panel}>
        <h2>Расшифровка речи</h2>
        <div className={styles.transcript}>
          {report.transcript.map((line, i) => (
            <div key={i}>
              <TimeButton seconds={line.start} onSeek={seek} /> {line.text}
            </div>
          ))}
        </div>
      </section>

      <p className={styles.muted}>
        Обработка: чтение звука {timing.decode} с · поиск речи {timing.vad} с · распознавание {timing.asr} с · объединение{' '}
        {timing.fusion} с · подсказки {timing.scheduler} с · понятия {timing.concepts} с · время обработки к длительности записи:{' '}
        {formatNumber(report.real_time_factor, 2)}
      </p>
    </>
  )
}

const num = (value: number | null, digits = 2) => (value === null ? '–' : formatNumber(value, digits))

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.muted}>{label}</span>
      <strong>
        {value} {unit && <small>{unit}</small>}
      </strong>
    </div>
  )
}

function TimeButton({ seconds, onSeek }: { seconds: number; onSeek: (seconds: number) => void }) {
  return (
    <button type="button" className={styles.time} onClick={() => onSeek(seconds)} aria-label={`Прослушать с ${formatClock(seconds)}`}>
      {formatClock(seconds)}
    </button>
  )
}
