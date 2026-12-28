import type { CueEvent, FindingEvent, Rubric, SlideFlag } from './types'

/** Сервер отдаёт коды событий; русские тексты живут в интерфейсе. */
export const cueTexts: Record<CueEvent, string> = {
  pace_dense: 'Сделайте паузу перед следующей мыслью',
  low_level: 'Говорите чуть громче',
  long_silence: 'Переходите к следующему пункту',
}

export const eventLabels: Record<FindingEvent, string> = {
  pace_dense: 'Быстрый темп на насыщенном слайде',
  low_level: 'Голос тише вашего обычного',
  long_silence: 'Долгая пауза',
  screen_orientation: 'Поворот к экрану',
}

export const eventExplanations: Record<FindingEvent, string> = {
  pace_dense: 'Темп заметно выше вашего обычного, а на слайде много текста.',
  low_level: 'Громкость голоса заметно ниже, чем в начале выступления.',
  long_silence: 'Длинная пауза без речи. Она была запланирована?',
  screen_orientation: 'Большую часть этого времени голова была повёрнута к экрану, а не к слушателям.',
}

export const rubricLabels: Record<Rubric, string> = {
  Delivery: 'Подача',
  Structure: 'Структура',
  Interaction: 'Контакт с аудиторией',
  Content: 'Содержание',
}

export const flagLabels: Record<SlideFlag, string> = {
  title: 'титульный',
  question: 'вопросы',
  demo: 'демонстрация',
}

/** Подсказки о темпе и громкости относятся к подаче, о паузе — к структуре выступления. */
export const cueRubric: Record<CueEvent, Rubric> = { pace_dense: 'Delivery', low_level: 'Delivery', long_silence: 'Structure' }

export const rubricColors: Record<Rubric, string> = {
  Delivery: '#d9822b',
  Structure: '#7a5cc7',
  Interaction: '#1f9d8a',
  Content: '#c2457a',
}

export function plural(count: number, [one, few, many]: [string, string, string]) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} ${one}`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} ${few}`
  return `${count} ${many}`
}

export const languageLabels: Record<string, string> = { ru: 'русский', kk: 'казахский', en: 'английский' }

const reasonTexts: Record<string, string> = {
  evaluated: 'оценено',
  'no valid speaker baseline': 'ещё нет вашей нормы темпа',
  'slide transition buffer': 'момент смены слайда',
  'no baseline or too little voiced speech': 'нет нормы громкости или мало речи',
  'question/demonstration segment': 'слайд с вопросами или демонстрацией',
  'no face landmarks or no forward calibration': 'камера выключена или лицо не найдено',
  'discarded: evidence degraded before delivery': 'отменена: сигнал ухудшился до показа',
  'no pause or transition within 5 s; moved to report': 'не было паузы 5 с, перенесена в отчёт',
  'for review': 'на проверку',
  'uncertain transcript or slide text': 'текст распознан неуверенно',
  'no speech recognised in this segment': 'речь в этом фрагменте не распознана',
  'title slide excluded': 'титульный слайд',
  'fewer than 5 voiced seconds': 'меньше 5 секунд речи',
  'slide text unreadable': 'текст слайда не прочитан',
  'quality gate failed (audio/ASR or slide)': 'плохое качество звука или текста слайда',
  'reliability mass below eta': 'недостаточно надёжных признаков',
  'audio quality gate failed (noise/clipping)': 'шум или перегрузка микрофона',
  'audio quality gate failed': 'плохое качество звука',
  'camera features not shared': 'камера не включалась',
  'video quality gate failed (light/blur)': 'темно или кадр размыт',
  'calibrating speaker baseline': 'система изучает ваш обычный темп',
  'no calibration window with enough voiced speech': 'в начале было мало речи',
  native: 'текст из PDF',
  ocr: 'распознан с картинки',
  'unreadable (no OCR engine)': 'не прочитан',
  'unreadable (OCR found no text)': 'не прочитан',
}

/** Перевод служебной причины сервера. Неизвестная причина показывается как есть. */
export const reasonText = (reason: string) => reasonTexts[reason] ?? reason

const stepTexts: Record<string, string> = {
  queued: 'запись сохранена, анализ начинается',
  'decoding audio': 'чтение звука',
  'voice activity detection': 'поиск фрагментов речи',
  'speech recognition': 'распознавание речи',
  'fusion and scheduling': 'объединение признаков и расчёт подсказок',
  new: 'ожидает записи',
  running: 'обработка',
  done: 'готово',
}
export const stepText = (step: string) => stepTexts[step] ?? step

/** Почему не включились микрофон или камера и что сделать. Камера необязательна, без неё репетиция работает. */
export function captureErrorText(error: unknown, useCamera: boolean) {
  const device = useCamera ? 'микрофон или камера' : 'микрофон'
  const withoutCamera = useCamera ? ' Можно продолжить без камеры: снимите галочку «Камера».' : ''
  const name = error instanceof Error ? error.name : ''
  if (name === 'NotAllowedError') return `Браузер не разрешил доступ: ${device}. Разрешите его в адресной строке и начните ещё раз.`
  if (name === 'NotFoundError') return `Не найдено устройство: ${device}. Подключите его и начните ещё раз.${withoutCamera}`
  if (name === 'NotReadableError') return `Не отвечает ${device}: возможно, устройство занято другой программой, например Zoom.${withoutCamera}`
  return `Не удалось включить ${device}. Начните ещё раз.${withoutCamera}`
}

/** Дробные числа по-русски: с запятой. */
export const formatNumber = (value: number, digits = 1) =>
  value.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })

export const formatClock = (seconds: number) => {
  const s = Math.max(0, seconds)
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}
