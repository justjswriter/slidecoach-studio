# Assignment 3. Асинхронные данные, маршруты и роли

Ветка `assignment-3`. Добавлены «Реестр докладов» и «Пользователи и роли», личные разделы закрыты правами.

## Демо-вход

На странице входа есть три кнопки. Те же данные можно ввести вручную, пароль у всех `demo1234`.

| Роль | Почта | Главная страница |
|---|---|---|
| Докладчик (Regular User) | `demo@slidecoach.test` | `/dashboard` |
| Руководитель (Manager) | `manager@slidecoach.test` | `/registry` |
| Администратор (Administrator) | `admin@slidecoach.test` | `/users` |

## Маршруты

![Маршруты](routing.svg)

## Роли и права

Права описаны в одном файле: [`src/shared/access/index.ts`](../../src/shared/access/index.ts). Его читают меню, защищённые маршруты и mock-сервер.

| Право | Что разрешает | Докладчик | Руководитель | Администратор |
|---|---|---|---|---|
| `workspace:use` | аналитика, выступления, задачи, журнал | да | нет | нет |
| `registry:read` | реестр докладов | свои | своя кафедра | все |
| `registry:review` | решение о допуске | нет | своя кафедра | нет |
| `users:manage` | пользователи и смена ролей | нет | нет | да, кроме своей роли |

Профиль и настройки доступны любому вошедшему. Гость видит только страницу входа.

## Где проверяется доступ

| Уровень | Файл | Что делает |
|---|---|---|
| Меню | `src/app/navigation.ts` | показывает только доступные разделы |
| Маршрут | `src/app/guards.tsx` | `RequireAuth`, `GuestOnly`, `RequirePermission` |
| Сервер | `src/mocks/secured.ts` | 401 без входа, 403 без права |
| Запись | `src/mocks/registryHandlers.ts` | 403 на чужой доклад |

Защитой данных является только сервер. Меню и маршруты нужны для удобства и чтобы не загружать лишний код.

## Асинхронные запросы

| Приём | Где | Зачем |
|---|---|---|
| Пауза 300 мс после ввода | `useDebouncedCommit` | один запрос вместо запроса на каждую букву |
| Отмена через `AbortSignal` | `useRegistry`, `useRegistryTalk` | старый запрос прерывается при смене адреса |
| Сверка `requestId` | `registrySlice` | опоздавший ответ не попадает в состояние |
| Срок свежести 30 с | `condition` в `fetchRegistry` | возврат к списку без нового запроса |
| Сброс свежести | `decideReview.fulfilled` | после решения список загружается заново |

## API

| Метод | Адрес | Право |
|---|---|---|
| GET | `/api/registry?q&status&department&sort&dir&page` | `registry:read` |
| GET | `/api/registry/:id` | `registry:read` и доступ к записи |
| POST | `/api/registry/:id/review` | `registry:review` и доступ к записи |
| GET | `/api/users` | `users:manage` |
| PATCH | `/api/users/:id` | `users:manage` |

## Тесты

| Файл | Что проверяет |
|---|---|
| `src/app/access.test.tsx` | меню и главная трёх ролей, прямые ссылки без права, возврат после входа, истёкшая сессия, роль отозвана во время работы |
| `src/mocks/access.test.ts` | запросы к серверу в обход интерфейса |
| `src/app/registry.test.tsx` | поиск, фильтры в адресе, кнопка «Назад», число запросов |
| `src/app/registryRequests.test.ts` | гонка запросов, отмена, срок свежести, код 403 |
| `src/features/registry/model/registryQuery.test.ts` | разбор и сборка адреса |
| `src/shared/hooks/useDebouncedCommit.test.ts` | пауза при вводе |

Запуск: `npm test`.
