import { screen, waitFor, within } from '@testing-library/react'
import { demoUserIds, mockDb } from '@/mocks/db'
import type { Role } from '@/shared/access'
import { tokenStorage } from '@/shared/api/tokenStorage'
import { renderApp } from '@/test/renderApp'

const menu = () => screen.findByRole('navigation', { name: 'Основная навигация' })
const setRoleOnServer = (userId: string, role: Role) => {
  const db = mockDb.read()
  db.users.find((user) => user.id === userId)!.role = role
  mockDb.write(db)
}

describe('что видит каждая роль', () => {
  it.each<[Role, string, string[]]>([
    ['user', '/dashboard', ['Аналитика', 'Репетиция с системой', 'Выступления', 'Задачи', 'Журнал замечаний', 'Реестр докладов', 'Профиль и настройки']],
    ['manager', '/registry', ['Реестр докладов', 'Профиль и настройки']],
    ['admin', '/users', ['Пользователи и роли', 'Реестр докладов', 'Профиль и настройки']],
  ])('%s: главная %s и своё меню', async (role, home, links) => {
    const { address } = renderApp('/', role)

    const items = within(await menu()).getAllByRole('link')
    expect(items.map((item) => item.textContent)).toEqual(links)
    await waitFor(() => expect(address()).toBe(home))
  })
})

describe('попытки открыть чужое', () => {
  it.each<[Role, string, string]>([
    ['user', '/users', 'Пользователи: просмотр и смена ролей'],
    ['user', '/users/u2', 'Пользователи: просмотр и смена ролей'],
    ['user', '/registry/d1/review', 'Реестр докладов: решение о допуске'],
    ['manager', '/users', 'Пользователи: просмотр и смена ролей'],
    ['manager', '/tasks', 'Личная подготовка: репетиции, аналитика, выступления, задачи, журнал'],
    ['manager', '/coach', 'Личная подготовка: репетиции, аналитика, выступления, задачи, журнал'],
    ['admin', '/coach/demo/report', 'Личная подготовка: репетиции, аналитика, выступления, задачи, журнал'],
    ['admin', '/registry/d1/review', 'Реестр докладов: решение о допуске'],
  ])('%s по прямой ссылке %s видит отказ', async (role, path, missing) => {
    renderApp(path, role)

    expect(await screen.findByRole('heading', { name: 'Нет доступа' })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(missing))).toBeInTheDocument()
  })

  it('докладчик не откроет чужой доклад, даже если знает его адрес', async () => {
    renderApp('/registry/d10', 'user')

    expect(await screen.findByRole('heading', { name: 'Нет доступа' })).toBeInTheDocument()
    expect(screen.getByText('Этот доклад вам недоступен')).toBeInTheDocument()
  })

  it('несуществующий адрес показывает «Страница не найдена»', async () => {
    renderApp('/secret', 'user')
    expect(await screen.findByRole('heading', { name: 'Страница не найдена' })).toBeInTheDocument()
  })
})

describe('сессия и возврат', () => {
  it('после входа возвращает на исходный адрес вместе с фильтрами', async () => {
    const { user, address } = renderApp('/registry?status=submitted&page=2', null)

    await user.click(await screen.findByRole('button', { name: 'Руководитель' }))

    expect(await screen.findByRole('heading', { name: 'Реестр докладов' })).toBeInTheDocument()
    expect(address()).toBe('/registry?status=submitted&page=2')
  })

  it('после кнопки «Выйти» следующий человек попадает на свою главную, а не на чужую страницу', async () => {
    const { user, address } = renderApp('/users', 'admin')

    await user.click(await screen.findByRole('button', { name: 'Выйти' }))
    await user.click(await screen.findByRole('button', { name: 'Руководитель' }))

    await waitFor(() => expect(address()).toBe('/registry'))
  })

  it('при истёкшей сессии просит войти снова и открывает ту же страницу', async () => {
    const { user, address } = renderApp('/registry/d1', 'manager')
    await screen.findByRole('heading', { name: 'Предзащита диссертации' })

    tokenStorage.set('expired-token')
    await user.click(screen.getByRole('link', { name: '← К реестру' }))

    expect(await screen.findByText(/Сессия закончилась/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Руководитель' }))
    await waitFor(() => expect(address()).toBe('/registry'))
  })

  it('если роль забрали во время работы, сервер отказывает, а интерфейс обновляет права', async () => {
    const { user } = renderApp('/registry/d1/review', 'manager')
    const approve = await screen.findByRole('button', { name: 'Допустить' })

    setRoleOnServer(demoUserIds.manager, 'user')
    await user.click(approve)

    expect(await screen.findByRole('heading', { name: 'Нет доступа' })).toBeInTheDocument()
    expect(mockDb.read().registry.find((talk) => talk.id === 'd1')?.status).toBe('submitted')
  })
})

describe('рабочие сценарии', () => {
  it('руководитель допускает доклад, и решение видно в карточке и уведомлении', async () => {
    const { user } = renderApp('/registry/d1/review', 'manager')

    await user.click(await screen.findByRole('button', { name: 'Вернуть на доработку' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Напишите, что нужно доработать')

    await user.click(screen.getByRole('button', { name: 'Допустить' }))
    expect(await screen.findByText('Доклад «Предзащита диссертации» допущен')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'О докладе' }))
    expect(await screen.findByText(/Допущен, .*Серик Ахметов/)).toBeInTheDocument()
  })

  it('если решение уже принял другой руководитель, показывает актуальное состояние', async () => {
    const { user } = renderApp('/registry/d1/review', 'manager')
    const approve = await screen.findByRole('button', { name: 'Допустить' })

    const db = mockDb.read()
    db.registry[0] = { ...db.registry[0]!, status: 'returned', review: { reviewer: 'Другой', date: '2026-12-01', comment: 'Нет' } }
    mockDb.write(db)
    await user.click(approve)

    expect(await screen.findByText(/Решение уже принято/)).toBeInTheDocument()
    expect(screen.getByText('По этому докладу решение уже принято')).toBeInTheDocument()
  })

  it('администратор меняет роль другому, но не себе', async () => {
    const { user } = renderApp('/users', 'admin')

    await user.click(await screen.findByRole('link', { name: /Тимур Есенов/ }))
    await user.selectOptions(await screen.findByLabelText('Роль в системе'), 'manager')
    await user.click(screen.getByRole('button', { name: 'Сохранить роль' }))
    expect(await screen.findByText('Тимур Есенов: новая роль «Руководитель»')).toBeInTheDocument()
    expect(mockDb.read().users.find((item) => item.id === 'u4')?.role).toBe('manager')

    await user.click(screen.getByRole('link', { name: /Динара Касымова/ }))
    expect(await screen.findByText(/Собственную роль изменить нельзя/)).toBeInTheDocument()
    expect(screen.getByLabelText('Роль в системе')).toBeDisabled()
  })
})
