import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/mocks/server'
import { tokenStorage } from '@/shared/api/tokenStorage'
import { demoEmails, demoPassword } from '@/shared/config/demoAccounts'
import { renderApp } from '@/test/renderApp'

describe('приложение целиком', () => {
  it('не пускает гостя с неверным паролем, а после входа показывает аналитику', async () => {
    const { user } = renderApp('/', null)

    await user.type(await screen.findByLabelText('Электронная почта'), demoEmails.user)
    await user.type(screen.getByLabelText('Пароль'), 'неверный')
    await user.click(screen.getByRole('button', { name: 'Войти' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Неверная почта или пароль')

    await user.clear(screen.getByLabelText('Пароль'))
    await user.type(screen.getByLabelText('Пароль'), demoPassword)
    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByRole('heading', { name: 'Аналитика репетиций' })).toBeInTheDocument()
    expect(await screen.findByText('Что система замечает чаще')).toBeInTheDocument()
  })

  it('показывает ошибку загрузки и восстанавливается по кнопке «Повторить»', async () => {
    server.use(http.get('*/api/tasks', () => HttpResponse.json({ message: 'Сбой базы' }, { status: 500 }), { once: true }))
    const { user } = renderApp('/tasks', 'user')

    expect(await screen.findByText('Сбой базы')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Повторить' }))

    expect(await screen.findByText('Сократить слайды до двенадцати')).toBeInTheDocument()
  })

  it('смена статуса на доске переносит карточку и создаёт уведомление', async () => {
    const { user } = renderApp('/tasks?talk=t1', 'user')

    const select = await screen.findByLabelText('Статус задачи «Проверить подписи к рисункам»')
    await user.selectOptions(select, 'done')

    const doneColumn = screen.getByRole('region', { name: 'Готово' })
    expect(within(doneColumn).getByText('Проверить подписи к рисункам')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('Задача «Проверить подписи к рисункам» готова')).toBeInTheDocument())
  })

  it('при истёкшей сессии возвращает на страницу входа', async () => {
    tokenStorage.set('expired-token')
    renderApp('/', null)

    expect(await screen.findByRole('button', { name: 'Войти' })).toBeInTheDocument()
    expect(tokenStorage.get()).toBeNull()
  })
})
