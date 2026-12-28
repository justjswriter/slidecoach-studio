/** Данные сервера системы SlideCoach (Python, FastAPI). Описаны только поля, которые нужны интерфейсу. */

export type Language = 'ru' | 'kk' | 'en'
export type CueEvent = 'pace_dense' | 'low_level' | 'long_silence'
export type FindingEvent = CueEvent | 'screen_orientation'
export type Rubric = 'Delivery' | 'Structure' | 'Interaction' | 'Content'
export type SlideFlag = 'title' | 'question' | 'demo'

export interface SessionMeta {
  title: string
  language: Language
  created: string
  n_slides: number
  recorded?: string
  mode?: string
}

export interface SessionSummary extends SessionMeta {
  id: string
  has_report: boolean
}

export interface Slide {
  index: number
  text: string
  words: number
  text_source: string
  density: number | null
  image: string
}

export type SlideFlags = Record<string, Partial<Record<SlideFlag, boolean>>>
export type SlideConcepts = Record<string, string[]>

export interface SessionStatus {
  state: 'new' | 'running' | 'done' | 'error'
  step?: string
  error?: string
}

export interface SessionDetail {
  id: string
  meta: SessionMeta
  slides: Slide[]
  concepts: SlideConcepts
  flags: SlideFlags
  status: SessionStatus
}

export interface Finding {
  event: FindingEvent
  start: number
  end: number
  slide: number
  n: number
  R_max: number
  rubric: Rubric
}

export interface ReplayCue {
  event: CueEvent
  t: number
  slide: number
  delay_s: number
}

export interface MovedCue {
  event: FindingEvent
  t: number
  slide: number
  reason: string
}

export interface LiveCueRecord {
  event: CueEvent
  t: number
  slide: number
  shown_at?: number | null
  display_latency_s?: number | null
  dismissed?: boolean
}

export interface ConceptReview {
  slide: number
  seg_start: number
  concept: string
  C_lex: number | null
  excerpt: string | null
  excerpt_t?: number
  status: string
}

export interface Report {
  meta: SessionMeta
  language_detected: string
  duration_s: number
  media: string
  params: { window_s: number; pace_ratio_lo: number; cooldown_s: number; hop_s: number; calib_s: number }
  baseline: { valid: boolean; wpm?: number; voiced_s?: number; reason?: string }
  signal: { session_snr_db: number }
  segments: Array<{ slide: number; start: number; end: number }>
  series: Array<{ t: number; wpm: number | null }>
  findings: Finding[]
  cues: ReplayCue[]
  cues_moved_to_report: MovedCue[]
  concept_review: ConceptReview[]
  live?: {
    cues: LiveCueRecord[]
    n_shown: number
    n_dismissed: number
    agree_with_replay: number
    tolerance_s: number
    display_latency_s: { median: number | null }
    asr_compute_s: { median: number | null }
  }
  per_slide: Array<{
    slide: number
    visits: number
    time_s: number
    density: number | null
    median_wpm: number | null
    text_source: string
    flags: Partial<Record<SlideFlag, boolean>>
  }>
  abstentions: Record<FindingEvent, Record<string, number>>
  transcript: Array<{ start: number; text: string }>
  n_windows: number
  real_time_factor: number
  timing_s: Record<string, number>
}
