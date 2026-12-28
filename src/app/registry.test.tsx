import { screen, waitFor } from '@testing-library/react'
import { server } from '@/mocks/server'
import { renderApp } from '@/test/renderApp'

/** Записывает адреса запросов к реестру: видно, сколько их было и с какими параметрами. */
function watchRegistryRequests() {
  const requests: string[] = []
  server.events.on('request:start', ({ request }) => {
    const { pathname, search } = new URL(request.url)
    if (pathname.startsWith('/api/registry')) requests.push(pathname.replace('/api', '') + search)
  })
  return requests
}
afterEach(() => server.events.removeAllListeners())

const total = () => screen.findByText(/Найдено докладов: \d+/)

describe('реестр: адрес, поиск и запросы', () => {
  it('быстрый ввод отправляет один запрос и попадает в адрес', async () => {
    const { user, address } = renderApp('/registry?status=submitted', 'admin')
    await total()
    const requests = watchRegistryRequests()

    await user.type(screen.getByLabelText('Поиск'), 'анализ')

    await waitFor(() => expect(address()).toBe(`/registry?q=${encodeURIComponent('анализ')}&status=submitted`))
    await waitFor(() => expect(requests).toHaveLength(1))
    // Ждём ответ: если бы буквы уходили отдельными запросами, они успели бы появиться в списке.
    await total()
    expect(requests).toEqual([`/registry?q=${encodeURIComponent('анализ')}&status=submitted`])
  })

  it('смена фильтра возвращает на первую страницу, «Назад» возвращает прежний фильтр', async () => {
    const { user, router, address } = renderApp('/registry?page=3', 'admin')
    await total()

    await user.selectOptions(screen.getByLabelText('Статус'), 'approved')
    await waitFor(() => expect(address()).toBe('/registry?status=approved'))

    await router.navigate(-1)
    await waitFor(() => expect(address()).toBe('/registry?page=3'))
    expect(screen.getByLabelText('Статус')).toHaveValue('')
  })

  it('возврат из карточки сохраняет фильтры и не повторяет запрос списка', async () => {
    const { user, address } = renderApp('/registry?q=предзащита&sort=title', 'manager')
    await total()
    await user.click(screen.getByRole('link', { name: 'Предзащита диссертации' }))
    await user.click(await screen.findByRole('link', { name: 'Репетиции' }))
    expect(address()).toBe('/registry/d1/rehearsals')

    const requests = watchRegistryRequests()
    await user.click(screen.getByRole('link', { name: '← К реестру' }))

    expect(await total()).toBeInTheDocument()
    expect(new URLSearchParams(address().split('?')[1]).get('q')).toBe('предзащита')
    expect(requests).toEqual([])
  })

  it('переход между вкладками не загружает доклад повторно', async () => {
    const { user } = renderApp('/registry/d1', 'manager')
    await screen.findByRole('heading', { name: 'Предзащита диссертации' })
    const requests = watchRegistryRequests()

    await user.click(screen.getByRole('link', { name: 'Репетиции' }))
    await user.click(screen.getByRole('link', { name: 'Решение' }))
    await screen.findByRole('button', { name: 'Допустить' })

    expect(requests).toEqual([])
  })

  it('каждая роль видит свой объём реестра', async () => {
    renderApp('/registry', 'user')
    expect(await screen.findByText('Найдено докладов: 3')).toBeInTheDocument()
    expect(screen.queryByLabelText('Кафедра')).not.toBeInTheDocument()
  })
})
