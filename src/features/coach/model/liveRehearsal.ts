import { coachApi, liveSocketUrl } from '../api/coachApi'
import { startFaceTracker, type FaceFrame, type FaceTracker } from './faceTracker'
import type { CueEvent } from './types'

/** Звук идёт на сервер как 16-битный PCM 16 кГц пакетами по 250 мс. Число отправленных отсчётов — общие часы сессии. */
const SAMPLE_RATE = 16000
const CHUNK = 4000
const CUE_VISIBLE_MS = 5000

export type RehearsalPhase = 'ready' | 'starting' | 'live' | 'saving' | 'analysing' | 'done' | 'failed'
export type CameraState = 'off' | 'loading' | 'on' | 'unavailable'

export interface LiveCue {
  id: number
  event: CueEvent
}

export interface RehearsalState {
  phase: RehearsalPhase
  error: string | null
  slide: number
  seconds: number
  level: number
  words: number
  lagSeconds: number | null
  wpm: number | null
  paceState: string | null
  audioQuality: number | null
  camera: CameraState
  cameraStream: MediaStream | null
  faceDetected: boolean | null
  faceYaw: number | null
  cue: LiveCue | null
  cuesShown: number
  cuesEnabled: boolean
  step: string | null
}

type ServerMessage =
  | { type: 'cue'; id: number; event: CueEvent; t: number }
  | { type: 'status'; words: number; asr_lag_s: number; wpm: number | null; pace_state?: string; q_audio: number | null }
  | { type: 'saved' }

const initialState: RehearsalState = {
  phase: 'ready',
  error: null,
  slide: 1,
  seconds: 0,
  level: 0,
  words: 0,
  lagSeconds: null,
  wpm: null,
  paceState: null,
  audioQuality: null,
  camera: 'off',
  cameraStream: null,
  faceDetected: null,
  faceYaw: null,
  cue: null,
  cuesShown: 0,
  cuesEnabled: true,
  step: null,
}

/**
 * Живая репетиция: микрофон, камера, WebSocket с сервером системы и подсказки.
 * Это внешнее хранилище для useSyncExternalStore: React получает снимок состояния и подписку.
 */
export class LiveRehearsal {
  private state: RehearsalState = initialState
  private readonly listeners = new Set<() => void>()
  private socket: WebSocket | null = null
  private media: MediaStream | null = null
  private audio: AudioContext | null = null
  private face: FaceTracker | null = null
  private faceFrames: FaceFrame[] = []
  private buffer = new Int16Array(CHUNK)
  private fill = 0
  private samples = 0
  private peak = 0
  private timers: number[] = []
  private cueTimer = 0
  /** Меняется при уходе со страницы: незавершённый запуск после этого останавливается. */
  private epoch = 0

  constructor(
    private readonly sessionId: string,
    private readonly slideCount: number,
  ) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot = () => this.state

  private update(patch: Partial<RehearsalState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  private clock() {
    return Number((this.samples / SAMPLE_RATE).toFixed(3))
  }

  private send(message: object) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message))
  }

  goTo(slide: number) {
    const next = Math.min(this.slideCount, Math.max(1, slide))
    if (next === this.state.slide) return
    this.update({ slide: next })
    if (this.state.phase === 'live') this.send({ type: 'slide', t: this.clock(), slide: next })
  }

  setCuesEnabled(on: boolean) {
    this.update({ cuesEnabled: on, cue: on ? this.state.cue : null })
    if (this.state.phase === 'live') this.send({ type: 'cues_enabled', on, t: this.clock() })
  }

  async start(useCamera: boolean) {
    if (this.state.phase !== 'ready' && this.state.phase !== 'failed') return
    const epoch = this.epoch
    this.update({ ...initialState, slide: this.state.slide, cuesEnabled: this.state.cuesEnabled, phase: 'starting' })

    try {
      this.media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
        video: useCamera,
      })
    } catch (error) {
      return this.fail(`Нет доступа к микрофону${useCamera ? ' или камере' : ''}: ${messageOf(error)}`)
    }
    if (epoch !== this.epoch) return this.releaseCapture()

    const socket = new WebSocket(liveSocketUrl(this.sessionId))
    socket.binaryType = 'arraybuffer'
    this.socket = socket
    try {
      await new Promise<void>((resolve, reject) => {
        socket.onopen = () => resolve()
        socket.onerror = () => reject(new Error('no connection'))
      })
    } catch {
      this.releaseCapture()
      return this.fail('Сервер системы не отвечает. Запустите его: .venv/bin/python server.py')
    }
    if (epoch !== this.epoch) return this.releaseCapture()
    socket.onmessage = (event: MessageEvent<string>) => this.onMessage(JSON.parse(event.data) as ServerMessage)
    socket.onclose = () => this.onClose()
    if (!this.state.cuesEnabled) this.send({ type: 'cues_enabled', on: false, t: 0 })
    if (this.state.slide !== 1) this.send({ type: 'slide', t: 0, slide: this.state.slide })

    // Браузер сам пересчитывает звук микрофона в 16 кГц, если так задать частоту AudioContext.
    const audio = new AudioContext({ sampleRate: SAMPLE_RATE })
    this.audio = audio
    await audio.audioWorklet.addModule('/pcm-worklet.js')
    if (epoch !== this.epoch) return this.releaseCapture()
    const source = audio.createMediaStreamSource(new MediaStream(this.media.getAudioTracks()))
    const tap = new AudioWorkletNode(audio, 'pcm-tap')
    const mute = audio.createGain()
    mute.gain.value = 0
    source.connect(tap)
    tap.connect(mute)
    mute.connect(audio.destination)
    tap.port.onmessage = (event: MessageEvent<Float32Array>) => this.onAudio(event.data)

    this.update({
      phase: 'live',
      camera: useCamera ? 'loading' : 'off',
      cameraStream: useCamera ? new MediaStream(this.media.getVideoTracks()) : null,
    })
    this.timers.push(
      window.setInterval(() => {
        this.update({ level: Math.min(1, this.peak * 1.4), seconds: this.samples / SAMPLE_RATE })
        this.peak = 0
      }, 200),
    )
    if (useCamera) void this.startCamera(epoch)
  }

  private async startCamera(epoch: number) {
    if (!this.media) return
    try {
      this.face = await startFaceTracker(new MediaStream(this.media.getVideoTracks()))
    } catch (error) {
      console.warn('Модель лица недоступна', error)
      if (epoch === this.epoch && this.state.phase === 'live') this.update({ camera: 'unavailable' })
      return
    }
    if (epoch !== this.epoch || this.state.phase !== 'live') {
      this.face.stop()
      this.face = null
      return
    }
    this.update({ camera: 'on' })
    this.timers.push(
      window.setInterval(() => {
        const frame = this.face?.sample(this.clock())
        if (!frame) return
        this.faceFrames.push(frame)
        this.update({ faceDetected: frame.detected, faceYaw: frame.yaw })
      }, 200),
      window.setInterval(() => this.flushFace(), 1000),
    )
  }

  private flushFace() {
    if (!this.faceFrames.length) return
    this.send({ type: 'face', frames: this.faceFrames })
    this.faceFrames = []
  }

  private onAudio(block: Float32Array) {
    if (this.state.phase !== 'live') return
    for (const raw of block) {
      const value = Math.max(-1, Math.min(1, raw))
      this.peak = Math.max(this.peak, Math.abs(value))
      this.buffer[this.fill++] = value * 32767
      if (this.fill === CHUNK) {
        if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(this.buffer.buffer)
        this.buffer = new Int16Array(CHUNK)
        this.fill = 0
      }
    }
    this.samples += block.length
  }

  private onMessage(message: ServerMessage) {
    if (message.type === 'cue') this.showCue(message)
    if (message.type === 'status') {
      this.update({
        words: message.words,
        lagSeconds: message.asr_lag_s,
        wpm: message.wpm,
        paceState: message.pace_state ?? null,
        audioQuality: message.q_audio,
      })
    }
    if (message.type === 'saved') this.waitForReport()
  }

  private showCue(cue: { id: number; event: CueEvent }) {
    if (!this.state.cuesEnabled) return
    this.send({ type: 'cue_shown', id: cue.id, t: this.clock() })
    this.update({ cue: { id: cue.id, event: cue.event }, cuesShown: this.state.cuesShown + 1 })
    window.clearTimeout(this.cueTimer)
    this.cueTimer = window.setTimeout(() => this.update({ cue: null }), CUE_VISIBLE_MS)
  }

  dismissCue() {
    const { cue } = this.state
    if (!cue) return
    window.clearTimeout(this.cueTimer)
    this.update({ cue: null })
    this.send({ type: 'dismiss', id: cue.id, t: this.clock() })
  }

  /** Завершить: отправить остаток звука и признаки камеры, закрыть запись. Сервер сохранит её и запустит анализ. */
  finish() {
    if (this.state.phase !== 'live') return
    this.flushFace()
    if (this.fill && this.socket?.readyState === WebSocket.OPEN) this.socket.send(this.buffer.slice(0, this.fill).buffer)
    this.fill = 0
    this.releaseCapture()
    this.send({ type: 'end' })
    window.clearTimeout(this.cueTimer)
    this.update({ phase: 'saving', cue: null, level: 0 })
  }

  private onClose() {
    this.socket = null
    if (this.state.phase === 'live') {
      this.releaseCapture()
      this.fail('Связь с сервером системы прервалась. Запись до этого момента сохранена и будет обработана.')
    } else if (this.state.phase === 'saving') {
      this.waitForReport()
    }
  }

  private waitForReport() {
    if (this.state.phase === 'analysing') return
    this.update({ phase: 'analysing', step: 'queued' })
    const epoch = this.epoch
    const timer = window.setInterval(async () => {
      try {
        const status = await coachApi.status(this.sessionId)
        if (epoch !== this.epoch) return window.clearInterval(timer)
        if (status.state === 'done') {
          window.clearInterval(timer)
          this.update({ phase: 'done', step: null })
        } else if (status.state === 'error') {
          window.clearInterval(timer)
          this.fail(`Ошибка анализа: ${status.error ?? 'неизвестная'}`)
        } else {
          this.update({ step: status.step ?? status.state })
        }
      } catch {
        // сервер занят распознаванием речи; повторим через секунду
      }
    }, 1000)
    this.timers.push(timer)
  }

  private fail(error: string) {
    this.update({ phase: 'failed', error, cue: null, cameraStream: null, level: 0 })
  }

  /** Остановить микрофон, камеру и таймеры записи. Соединение с сервером остаётся. */
  private releaseCapture() {
    this.timers.forEach((timer) => window.clearInterval(timer))
    this.timers = []
    this.face?.stop()
    this.face = null
    this.media?.getTracks().forEach((track) => track.stop())
    this.media = null
    void this.audio?.close()
    this.audio = null
    if (this.state.cameraStream) this.update({ cameraStream: null })
  }

  /** Уход со страницы: всё остановить. Если запись шла, сервер сохранит её и обработает. */
  dispose() {
    this.epoch++
    this.releaseCapture()
    window.clearTimeout(this.cueTimer)
    if (this.socket) {
      this.socket.onclose = null
      this.socket.onmessage = null
      this.send({ type: 'end' })
      this.socket.close()
      this.socket = null
    }
    if (this.state.phase === 'live' || this.state.phase === 'starting') this.update({ phase: 'ready' })
  }
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))
