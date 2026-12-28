import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { mockDb } from '@/mocks/db'
import { server } from '@/mocks/server'
import { storageKeys } from '@/shared/config/storageKeys'
import { addDays, toIsoDate } from '@/shared/lib/dates'
import { renderApp } from '@/test/renderApp'

const email = 'aliya@example.com'
const password = 'slides2026'
const title = 'Оценка темпа речи'
const field = (label: string | RegExp) => screen.getByLabelText(label)
const next = () => screen.findByRole('button', { name: 'Далее' })
const stepTitle = (name: string) => screen.findByRole('heading', { level: 2, name })

afterEach(() => sessionStorage.clear())

async function fillAccount(user: UserEvent, address = email) {
  await stepTitle('Учётная запись')
  await user.type(field('Имя и фамилия'), 'Алия Серикова')
  await user.type(field('Должность или статус'), 'Магистрант')
  await user.type(field('Электронная почта'), address)
  await user.type(field('Пароль'), password)
  await user.type(field('Повторите пароль'), password)
}

async function fillTalk(user: UserEvent) {
  await stepTitle('Доклад')
  await user.type(field('Название доклада'), title)
  await user.selectOptions(field('Событие'), 'Научный семинар')
  await user.selectOptions(field('Кафедра'), 'Программная инженерия')
  await user.type(field('Дата доклада'), toIsoDate(addDays(new Date(), 10)))
  await user.type(field('Краткое содержание'), 'а'.repeat(100))
}

/** Доходит до последнего шага с корректными данными. */
async function reachReview(user: UserEvent) {
  await fillAccount(user)
  await user.click(await next())
  await fillTalk(user)
  await user.click(await next())
  await stepTitle('Соавторы')
  await user.click(await next())
  await stepTitle('План выступления')
  await user.click(await next())
  await stepTitle('Проверка и отправка')
}

describe('заявка на доклад: корректный путь', () => {
  it('гость подаёт заявку, входит с новым паролем и видит её в реестре', async () => {
    const { user, address } = renderApp('/login', null)
    await user.click(await screen.findByRole('link', { name: 'Подать заявку на доклад' }))
    await reachReview(user)

    await user.click(field(/Данные верны/))
    await user.click(screen.getByRole('button', { name: 'Отправить заявку' }))
    expect(await stepTitle('Заявка отправлена')).toHaveFocus()
    expect(sessionStorage.getItem(storageKeys.applicationDraft)).toBeNull()

    await user.click(screen.getByRole('link', { name: 'Войти' }))
    await user.type(await screen.findByLabelText('Электронная почта'), email)
    await user.type(field('Пароль'), password)
    await user.click(screen.getByRole('button', { name: 'Войти' }))

    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
    expect(address()).toBe('/registry/d61')
    expect(mockDb.read().users.at(-1)).toMatchObject({ email, role: 'user' })
    expect(JSON.stringify(mockDb.read())).not.toContain(password)
  })

  it('данные сохраняются при переходе между шагами и по кнопке браузера «Назад»', async () => {
    const { user, router } = renderApp('/register/account', null)
    await fillAccount(user)
    await user.click(await next())
    await stepTitle('Доклад')
    await user.type(field('Название доклада'), title)

    await router.navigate(-1)
    await stepTitle('Учётная запись')
    expect(field('Электронная почта')).toHaveValue(email)
    expect(field('Пароль')).toHaveValue(password)

    await user.click(await next())
    await stepTitle('Доклад')
    expect(field('Название доклада')).toHaveValue(title)
  })
})

describe('заявка на доклад: ошибки', () => {
  it('пустой шаг не пропускает дальше, показывает ошибки и ставит фокус на первое поле', async () => {
    const { user, address } = renderApp('/register/account', null)
    await user.click(await next())

    expect(await screen.findByText('Напишите имя и фамилию')).toBeInTheDocument()
    expect(screen.getByText('Введите почту')).toBeInTheDocument()
    expect(field('Имя и фамилия')).toHaveFocus()
    expect(field('Имя и фамилия')).toHaveAccessibleDescription('Напишите имя и фамилию')
    expect(address()).toBe('/register/account')
  })

  it('после «Далее» с ошибками исправленное поле сразу перестаёт быть красным', async () => {
    const { user } = renderApp('/register/account', null)
    await user.click(await next())
    await screen.findByText('Введите почту')

    // Фокус из поля не уходит: ошибка должна исчезнуть уже во время ввода.
    await user.type(field('Электронная почта'), email)
    await waitFor(() => expect(field('Электронная почта')).not.toHaveAttribute('aria-invalid'))
    expect(await screen.findByText('Почта свободна')).toBeInTheDocument()
  })

  it('исправленный пароль сразу убирает ошибку «Пароли не совпадают»', async () => {
    const { user } = renderApp('/register/account', null)
    await stepTitle('Учётная запись')
    await user.type(field('Пароль'), 'slides202')
    await user.type(field('Повторите пароль'), password)
    await user.tab()
    expect(await screen.findByText('Пароли не совпадают')).toBeInTheDocument()

    await user.type(field('Пароль'), '6')
    await waitFor(() => expect(screen.queryByText('Пароли не совпадают')).not.toBeInTheDocument())
  })

  it('занятая почта не пропускает дальше', async () => {
    const { user, address } = renderApp('/register/account', null)
    await fillAccount(user, 'Demo@SlideCoach.test')
    expect(await screen.findByText('Эта почта уже зарегистрирована')).toBeInTheDocument()

    await user.click(await next())
    await waitFor(() => expect(field('Электронная почта')).toHaveFocus())
    expect(address()).toBe('/register/account')
  })

  it('пока почта проверяется, продолжить нельзя ни кнопкой, ни клавишей Enter', async () => {
    const { user, address } = renderApp('/register/account', null)
    await fillAccount(user)
    await user.type(field('Электронная почта'), 'm')
    expect(screen.getByRole('button', { name: 'Проверяем…' })).toBeDisabled()
    await user.keyboard('{Enter}')
    expect(address()).toBe('/register/account')
  })

  it('сбой проверки не пропускает дальше, после повтора можно продолжить', async () => {
    server.use(http.get('*/api/availability', () => HttpResponse.json({ message: 'Сбой' }, { status: 500 }), { once: true }))
    const { user } = renderApp('/register/account', null)
    await fillAccount(user)

    // Пароли вводятся дольше паузы, поэтому единственный сбойный ответ уже получен.
    await user.click(await screen.findByRole('button', { name: 'Повторить проверку' }))
    expect(await screen.findByText('Почта свободна')).toBeInTheDocument()
    await user.click(await next())
    expect(await stepTitle('Доклад')).toHaveFocus()
  })

  it('на будущий шаг нельзя попасть по прямой ссылке', async () => {
    const { address } = renderApp('/register/review', null)
    await stepTitle('Учётная запись')
    expect(address()).toBe('/register/account')
  })

  it('уменьшенный регламент делает план неверным, отправка возвращает на нужный шаг', async () => {
    const { user } = renderApp('/register/account', null)
    await reachReview(user)
    const progress = within(screen.getByRole('navigation', { name: 'Шаги заявки' }))
    await user.click(progress.getByRole('link', { name: 'Доклад' }))
    await user.clear(await screen.findByLabelText('Регламент, минут'))
    await user.type(field('Регламент, минут'), '8')
    await user.click(progress.getByRole('link', { name: 'Проверка и отправка' }))

    expect(await screen.findByText('Перед отправкой нужно исправить:')).toBeInTheDocument()
    await user.click(field(/Данные верны/))
    await user.click(screen.getByRole('button', { name: 'Отправить заявку' }))
    expect(await screen.findByText('План занимает 10 мин, а регламент доклада 8 мин')).toBeInTheDocument()

    await user.clear(screen.getAllByLabelText('Минут')[1]!)
    await user.type(screen.getAllByLabelText('Минут')[1]!, '4')
    await waitFor(() => expect(screen.queryByText(/План занимает/)).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Удалить часть 3' }))
    expect(screen.getByRole('button', { name: 'Добавить часть' })).toHaveFocus()
  })

  it('если почту заняли после проверки, сервер отказывает и форма возвращает к почте', async () => {
    const { user } = renderApp('/register/account', null)
    await reachReview(user)
    const db = mockDb.read()
    db.users[3]!.email = email
    mockDb.write(db)

    await user.click(field(/Данные верны/))
    await user.click(screen.getByRole('button', { name: 'Отправить заявку' }))

    expect(await screen.findByText('Эту почту только что зарегистрировали')).toBeInTheDocument()
    expect(await screen.findByText('Эта почта уже зарегистрирована')).toBeInTheDocument()
    expect(mockDb.read().registry).toHaveLength(60)
  })
})

describe('соавторы и черновик', () => {
  it('добавляет и удаляет соавторов, не даёт указать почту докладчика', async () => {
    const { user } = renderApp('/register/account', null)
    await fillAccount(user)
    await user.click(await next())
    await fillTalk(user)
    await user.click(await next())
    await stepTitle('Соавторы')

    await user.click(screen.getByRole('button', { name: 'Добавить соавтора' }))
    expect(field('Имя и фамилия')).toHaveFocus()
    await user.type(field('Имя и фамилия'), 'Данияр Омаров')
    await user.type(field('Электронная почта'), email)
    await user.type(field('Организация'), 'AITU')
    await user.click(await next())
    expect(await screen.findByText('Это почта докладчика, укажите почту соавтора')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Удалить соавтора 1' }))
    await user.click(await next())
    expect(await stepTitle('План выступления')).toBeInTheDocument()
  })

  it('черновик переживает перезагрузку, но пароль в нём не хранится', async () => {
    const first = renderApp('/register/account', null)
    await fillAccount(first.user)
    await first.user.click(await next())
    await stepTitle('Доклад')
    expect(sessionStorage.getItem(storageKeys.applicationDraft)).not.toContain(password)
    first.unmount()

    renderApp('/register/account', null)
    expect(await screen.findByText(/Черновик восстановлен/)).toBeInTheDocument()
    expect(field('Электронная почта')).toHaveValue(email)
    expect(field('Пароль')).toHaveValue('')
  })
})

it.each([{}, null, { account: { role: 'admin' } }, { account: {}, talk: {}, coauthors: [{}], plan: 'нет', consent: true }])(
  'сервер сам проверяет заявку, присланную в обход формы: %j',
  async (body) => {
    const response = await fetch('http://localhost/api/applications', { method: 'POST', body: JSON.stringify(body) })
    expect(response.status).toBe(400)
    expect(mockDb.read().users).toHaveLength(8)
  },
)
