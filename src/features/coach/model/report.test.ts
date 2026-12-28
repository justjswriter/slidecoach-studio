import { imageQuality, yawFromMatrix } from './faceTracker'
import { abstentionRows, groupReport } from './report'
import { isSampleSession } from './sessions'
import { captureErrorText, plural, reasonText } from './texts'
import type { Report } from './types'

const report = {
  baseline: { valid: true, wpm: 150 },
  params: { window_s: 10, pace_ratio_lo: 1.2, cooldown_s: 30, hop_s: 2, calib_s: 60 },
  findings: [
    { event: 'pace_dense', start: 50, end: 52, slide: 3, n: 2, R_max: 0.966, rubric: 'Delivery' },
    { event: 'long_silence', start: 5, end: 9, slide: 1, n: 1, R_max: 0.9, rubric: 'Structure' },
  ],
  concept_review: [
    { slide: 3, seg_start: 38, concept: 'градиент', C_lex: 0.03, excerpt: 'шаг против градиента', excerpt_t: 40, status: 'for review' },
  ],
  abstentions: { low_level: { evaluated: 30, 'no baseline or too little voiced speech': 10 } },
} as unknown as Report

describe('отчёт системы', () => {
  it('раскладывает замечания по разделам рубрики и ведёт к началу окна', () => {
    const groups = groupReport(report)
    expect(groups.Delivery[0]).toMatchObject({ t: 40, slide: 3, title: 'Быстрый темп на насыщенном слайде' })
    expect(groups.Delivery[0]?.text).toContain('150 сл/мин')
    expect(groups.Delivery[0]?.detail).toContain('R = 0,97')
    expect(groups.Structure[0]?.t).toBe(0)
    expect(groups.Content[0]?.text).toContain('«градиент»')
    expect(groups.Interaction).toEqual([])
  })

  it('считает долю оценённых окон и переводит причины воздержания', () => {
    expect(abstentionRows(report)).toEqual([
      { event: 'low_level', evaluated: 30, total: 40, reasons: 'нет нормы громкости или мало речи (10)' },
    ])
    expect(reasonText('незнакомая причина')).toBe('незнакомая причина')
  })

  it('склоняет слова после чисел', () => {
    expect(plural(1, ['слайд', 'слайда', 'слайдов'])).toBe('1 слайд')
    expect(plural(3, ['слайд', 'слайда', 'слайдов'])).toBe('3 слайда')
    expect(plural(11, ['слайд', 'слайда', 'слайдов'])).toBe('11 слайдов')
  })
})

describe('микрофон и камера не включились', () => {
  const problem = (name: string) => Object.assign(new Error('system text'), { name })

  it('объясняет причину и что сделать, без текста браузера', () => {
    expect(captureErrorText(problem('NotAllowedError'), true)).toContain('Разрешите его в адресной строке')
    expect(captureErrorText(problem('NotReadableError'), false)).toContain('занято другой программой')
    expect(captureErrorText(problem('UnknownError'), true)).not.toContain('system text')
  })

  it('предлагает продолжить без камеры, только если камера была включена', () => {
    expect(captureErrorText(problem('NotFoundError'), true)).toContain('снимите галочку «Камера»')
    expect(captureErrorText(problem('NotFoundError'), false)).not.toContain('Камера')
  })
})

describe('признаки камеры', () => {
  it('ровный серый кадр: яркость равна цвету, резкость ноль', () => {
    const pixels = new Uint8ClampedArray(4 * 4 * 4).fill(100)
    expect(imageQuality(pixels, 4, 4)).toEqual({ lum: 100, sharp: 0 })
  })

  it('поворот головы из матрицы: прямо 0°, вбок 90°', () => {
    const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
    expect(yawFromMatrix(identity)).toBe(0)
    const turned = [...identity]
    turned[8] = 1
    turned[10] = 0
    expect(yawFromMatrix(turned)).toBe(90)
  })
})

describe('список выступлений', () => {
  it('скрывает синтетические записи и автопрогоны, но не записи студента', () => {
    const session = (id: string, title: string) => ({ id, title }) as Parameters<typeof isSampleSession>[0]
    expect(isSampleSession(session('demo-synthetic', 'Demo'))).toBe(true)
    expect(isSampleSession(session('sweep-30', 'Demo'))).toBe(true)
    expect(isSampleSession(session('20261104-121622-71d5', 'Browser end-to-end rehearsal'))).toBe(true)
    expect(isSampleSession(session('20261104-123700-1550', 'Пробная репетиция'))).toBe(false)
  })
})
