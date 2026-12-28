import { eventLabels, formatClock, rubricColors } from '../model/texts'
import type { FindingEvent, Report } from '../model/types'
import styles from './coach.module.css'

const WIDTH = 1100
const LEFT = 175
const LANE = 26
const PACE = 60
const TOP = 18

const eventLane: Record<FindingEvent, number> = { pace_dense: 2, low_level: 3, long_silence: 4, screen_orientation: 5 }

interface TimelineProps {
  report: Report
  onSeek: (seconds: number) => void
}

/** Шкала времени: слайды, темп, замечания по каждому признаку и подсказки. Клик переносит запись к моменту. */
export function Timeline({ report, onSeek }: TimelineProps) {
  const total = Math.max(1, report.duration_s)
  const x = (t: number) => LEFT + (t / total) * (WIDTH - LEFT - 10)
  const lanes = [
    'Слайды',
    'Темп, сл/мин',
    eventLabels.pace_dense.replace(' на насыщенном слайде', ''),
    'Тихий голос',
    eventLabels.long_silence,
    eventLabels.screen_orientation,
    'Подсказки (пересчёт)',
    ...(report.live ? ['Показано вживую'] : []),
  ]
  const laneY = (i: number) => TOP + i * LANE + (i > 1 ? PACE - LANE : 0)
  const laneHeight = (i: number) => (i === 1 ? PACE : LANE)
  const height = laneY(lanes.length) + 24

  const points = report.series.filter((point): point is { t: number; wpm: number } => point.wpm !== null)
  const maxWpm = Math.max(200, ...points.map((point) => point.wpm)) * 1.05
  const paceTop = laneY(1)
  const yWpm = (value: number) => paceTop + PACE - 3 - (value / maxWpm) * (PACE - 6)
  const fastLine = report.baseline.valid && report.baseline.wpm ? report.baseline.wpm * report.params.pace_ratio_lo : null
  const step = total > 600 ? 120 : total > 180 ? 60 : 15
  const ticks = Array.from({ length: Math.floor(total / step) + 1 }, (_, i) => i * step)

  return (
    <svg className={styles.timeline} viewBox={`0 0 ${WIDTH} ${height}`} width="100%" role="img" aria-label="Шкала времени репетиции">
      {lanes.map((name, i) => (
        <g key={name}>
          <text x={0} y={laneY(i) + 16} className={styles.lane}>
            {name}
          </text>
          <line x1={LEFT} x2={WIDTH - 10} y1={laneY(i) + laneHeight(i)} y2={laneY(i) + laneHeight(i)} stroke="var(--border)" />
        </g>
      ))}

      {report.segments.map((segment, i) => (
        <g key={`${segment.slide}-${segment.start}`} onClick={() => onSeek(segment.start)} style={{ cursor: 'pointer' }}>
          <rect
            x={x(segment.start)}
            y={TOP + 3}
            width={Math.max(1, x(segment.end) - x(segment.start) - 1)}
            height={LANE - 6}
            rx={3}
            fill={i % 2 ? 'var(--surface-muted)' : 'var(--accent-soft)'}
          />
          <text x={x(segment.start) + 4} y={TOP + 17} style={{ fill: 'var(--text)' }}>
            {segment.slide}
          </text>
        </g>
      ))}

      <text x={LEFT - 6} y={yWpm(maxWpm / 1.05) + 4} textAnchor="end">
        {Math.round(maxWpm / 1.05)}
      </text>
      <polyline
        fill="none"
        stroke={rubricColors.Delivery}
        strokeWidth={1.5}
        points={points.map((point) => `${x(point.t)},${yWpm(point.wpm)}`).join(' ')}
      />
      {fastLine && (
        <>
          <line x1={LEFT} x2={WIDTH - 10} y1={yWpm(fastLine)} y2={yWpm(fastLine)} stroke={rubricColors.Delivery} strokeDasharray="3 3" opacity={0.6} />
          <text x={WIDTH - 12} y={yWpm(fastLine) - 3} textAnchor="end">
            1,2 × ваша норма
          </text>
        </>
      )}

      {report.findings.map((finding, i) => {
        const start = x(Math.max(0, finding.start - report.params.window_s))
        return (
          <rect
            key={i}
            x={start}
            y={laneY(eventLane[finding.event]) + 5}
            width={Math.max(3, x(finding.end) - start)}
            height={LANE - 10}
            rx={3}
            fill={rubricColors[finding.rubric]}
            opacity={0.85}
            style={{ cursor: 'pointer' }}
            onClick={() => onSeek(Math.max(0, finding.start - report.params.window_s))}
          >
            <title>
              {eventLabels[finding.event]} {formatClock(finding.start)}–{formatClock(finding.end)}
            </title>
          </rect>
        )
      })}

      {report.cues.map((cue, i) => (
        <Marker key={i} x={x(cue.t)} y={laneY(6)} color="var(--accent)" title={`${formatClock(cue.t)} ${eventLabels[cue.event]}`} />
      ))}
      {report.live?.cues.map((cue, i) => {
        const at = cue.shown_at ?? cue.t
        return <Marker key={i} x={x(at)} y={laneY(7)} color={rubricColors.Delivery} title={`показано в ${formatClock(at)}: ${eventLabels[cue.event]}`} />
      })}

      {ticks.map((t) => (
        <text key={t} x={x(t)} y={height - 6} textAnchor="middle">
          {formatClock(t)}
        </text>
      ))}
    </svg>
  )
}

function Marker({ x, y, color, title }: { x: number; y: number; color: string; title: string }) {
  return (
    <path d={`M${x - 6},${y + 6} L${x + 6},${y + 6} L${x},${y + 20} Z`} fill={color}>
      <title>{title}</title>
    </path>
  )
}
