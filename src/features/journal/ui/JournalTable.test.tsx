import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Remark } from '../model/types'
import { JournalTable } from './JournalTable'

// В jsdom нет ResizeObserver и размеров элементов: список берёт высоту из defaultHeight.
class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', NoopResizeObserver)

const remarks: Remark[] = Array.from({ length: 5000 }, (_, index) => ({
  id: `n${index + 1}`,
  date: '2026-12-01',
  talk: `Выступление ${index % 12}`,
  rehearsal: 1 + (index % 40),
  slide: 1 + (index % 18),
  type: 'longPause',
  value: 5,
  severity: 1,
}))

describe('виртуализированная таблица журнала', () => {
  it('из 5 000 записей выводит в DOM только видимые строки', () => {
    render(
      <JournalTable
        remarks={remarks}
        reviewed={new Set()}
        sort={{ key: 'date', direction: 'desc' }}
        onSort={() => {}}
        onToggle={() => {}}
      />,
    )
    const rows = within(screen.getByRole('list', { name: 'Замечания' })).getAllByRole('listitem')
    expect(rows.length).toBeGreaterThan(5)
    expect(rows.length).toBeLessThan(30)
  })

  it('передаёт id записи при отметке «Разобрано»', async () => {
    const onToggle = vi.fn()
    render(
      <JournalTable
        remarks={remarks}
        reviewed={new Set()}
        sort={{ key: 'date', direction: 'desc' }}
        onSort={() => {}}
        onToggle={onToggle}
      />,
    )
    await userEvent.click(screen.getAllByRole('checkbox')[0]!)
    expect(onToggle).toHaveBeenCalledWith(remarks[0]!.id)
  })
})
