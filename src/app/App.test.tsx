import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter } from 'react-router'
import { demoCredentials } from '@/mocks/db'
import { server } from '@/mocks/server'
import { tokenStorage } from '@/shared/api/tokenStorage'
import { App } from './App'
import { createApp } from './createApp'
import { routes } from './routes'

function renderApp(path = '/') {
  render(<App store={createApp()} router={createMemoryRouter(routes, { initialEntries: [path] })} />)
  return userEvent.setup()
}

describe('приложение целиком', () => {
  it('не пускает гостя, а после входа показывает аналитику', async () => {
    const user = renderApp('/tasks')

    await user.type(await screen.findByLabelText('Электронная почта'), demoCredentials.email)
    await user.type(screen.getByLabelText('Пароль'), 'неверный')
    await user.click(screen.getByRole('button', { name: 'Войти' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Неверная почта или пароль')

    await user.clear(screen.getByLabelText('Пароль'))
    await user.type(screen.getByLabelText('Пароль'), demoCredentials.password)
    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByRole('heading', { name: 'Аналитика репетиций' })).toBeInTheDocument()
    expect(await screen.findByText('Что система замечает чаще')).toBeInTheDocument()
  })

  it('показывает ошибку загрузки и восстанавливается по кнопке «Повторить»', async () => {
    tokenStorage.set(demoCredentials.token)
    server.use(http.get('*/api/tasks', () => HttpResponse.json({ message: 'Сбой базы' }, { status: 500 }), { once: true }))
    const user = renderApp('/tasks')

    expect(await screen.findByText('Сбой базы')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Повторить' }))

    expect(await screen.findByText('Сократить слайды до двенадцати')).toBeInTheDocument()
  })

  it('смена статуса на доске переносит карточку и создаёт уведомление', async () => {
    tokenStorage.set(demoCredentials.token)
    const user = renderApp('/tasks?talk=t1')

    const select = await screen.findByLabelText('Статус задачи «Проверить подписи к рисункам»')
    await user.selectOptions(select, 'done')

    const doneColumn = screen.getByRole('region', { name: 'Готово' })
    expect(within(doneColumn).getByText('Проверить подписи к рисункам')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Задача «Проверить подписи к рисункам» готова')).toBeInTheDocument())
  })

  it('при истёкшей сессии возвращает на страницу входа', async () => {
    tokenStorage.set('expired-token')
    renderApp('/')

    expect(await screen.findByRole('button', { name: 'Войти' })).toBeInTheDocument()
    expect(tokenStorage.get()).toBeNull()
  })
})
