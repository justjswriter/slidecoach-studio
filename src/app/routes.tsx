import { lazy } from 'react'
import { Navigate, type RouteObject } from 'react-router'
import { useAuth } from '@/features/auth'
import { LoginPage } from '@/pages/LoginPage'
import { AppLayout } from './AppLayout'
import { GuestOnly, RequireAuth, RequirePermission } from './guards'
import { navigation } from './navigation'
import { NotFound, RouteError } from './RouteMessages'

// Код каждой страницы — отдельный файл сборки. Браузер скачивает его при первом переходе на страницу.
// React.lazy выбран вместо поля lazy у маршрута: маршрутизатор загрузил бы код ещё до проверки права.
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const TalksPage = lazy(() => import('@/pages/TalksPage').then((m) => ({ default: m.TalksPage })))
const TasksPage = lazy(() => import('@/pages/TasksPage').then((m) => ({ default: m.TasksPage })))
const JournalPage = lazy(() => import('@/pages/JournalPage').then((m) => ({ default: m.JournalPage })))
const coachPages = () => import('@/pages/CoachPages')
const CoachSessionsPage = lazy(() => coachPages().then((m) => ({ default: m.CoachSessionsPage })))
const CoachSetupPage = lazy(() => coachPages().then((m) => ({ default: m.CoachSetupPage })))
const CoachRehearsalPage = lazy(() => coachPages().then((m) => ({ default: m.CoachRehearsalPage })))
const CoachReportPage = lazy(() => coachPages().then((m) => ({ default: m.CoachReportPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const RegistryPage = lazy(() => import('@/pages/RegistryPage').then((m) => ({ default: m.RegistryPage })))
const RegistryTalkPage = lazy(() => import('@/pages/RegistryTalkPage').then((m) => ({ default: m.RegistryTalkPage })))
const OverviewTab = lazy(() => import('@/pages/RegistryTalkPage').then((m) => ({ default: m.OverviewTab })))
const RehearsalsTab = lazy(() => import('@/pages/RegistryTalkPage').then((m) => ({ default: m.RehearsalsTab })))
const ReviewTab = lazy(() => import('@/pages/ReviewTab').then((m) => ({ default: m.ReviewTab })))
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })))
const UsersPage = lazy(() => import('@/pages/UsersPage').then((m) => ({ default: m.UsersPage })))
const UserPage = lazy(() => import('@/pages/UsersPage').then((m) => ({ default: m.UserPage })))
const RolesPage = lazy(() => import('@/pages/UsersPage').then((m) => ({ default: m.RolesPage })))

/** Главная у каждой роли своя: первый раздел меню, на который есть право. */
function Home() {
  const { can } = useAuth()
  const first = navigation.find(({ permission }) => !permission || can(permission))
  return <Navigate to={first?.to ?? '/settings'} replace />
}

export const routes: RouteObject[] = [
  {
    element: <GuestOnly />,
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: <LoginPage /> },
      // Один маршрут на все шаги: при смене шага меняется только параметр, и форма не создаётся заново.
      { path: '/register/:step?', element: <RegisterPage /> },
    ],
  },
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        errorElement: <RouteError />,
        children: [
          {
            // Ошибка внутри страницы остаётся в области страницы, меню продолжает работать.
            errorElement: <RouteError />,
            children: [
              { index: true, element: <Home /> },
              {
                element: <RequirePermission permission="workspace:use" />,
                children: [
                  { path: 'dashboard', element: <DashboardPage /> },
                  { path: 'talks', element: <TalksPage /> },
                  { path: 'tasks', element: <TasksPage /> },
                  { path: 'journal', element: <JournalPage /> },
                  {
                    path: 'coach',
                    children: [
                      { index: true, element: <CoachSessionsPage /> },
                      { path: ':sessionId/setup', element: <CoachSetupPage /> },
                      { path: ':sessionId/rehearse', element: <CoachRehearsalPage /> },
                      { path: ':sessionId/report', element: <CoachReportPage /> },
                    ],
                  },
                ],
              },
              {
                path: 'registry',
                element: <RequirePermission permission="registry:read" />,
                children: [
                  { index: true, element: <RegistryPage /> },
                  {
                    path: ':talkId',
                    element: <RegistryTalkPage />,
                    children: [
                      { index: true, element: <OverviewTab /> },
                      { path: 'rehearsals', element: <RehearsalsTab /> },
                      {
                        path: 'review',
                        element: <RequirePermission permission="registry:review" />,
                        children: [{ index: true, element: <ReviewTab /> }],
                      },
                    ],
                  },
                ],
              },
              {
                path: 'users',
                element: <RequirePermission permission="users:manage" />,
                children: [
                  {
                    element: <UsersPage />,
                    children: [
                      { index: true, element: <RolesPage /> },
                      { path: ':userId', element: <UserPage /> },
                    ],
                  },
                ],
              },
              { path: 'settings', element: <SettingsPage /> },
              { path: '*', element: <NotFound /> },
            ],
          },
        ],
      },
    ],
  },
]
