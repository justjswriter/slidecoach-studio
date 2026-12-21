import { lazy } from 'react'
import { Navigate, type RouteObject } from 'react-router'
import { useAuth } from '@/features/auth'
import { LoginPage } from '@/pages/LoginPage'
import { AppLayout } from './AppLayout'

// Код каждой страницы — отдельный файл сборки. Браузер скачивает его при первом переходе на страницу.
// Страница входа остаётся в основном файле: гость видит её первой.
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const TalksPage = lazy(() => import('@/pages/TalksPage').then((m) => ({ default: m.TalksPage })))
const TasksPage = lazy(() => import('@/pages/TasksPage').then((m) => ({ default: m.TasksPage })))
const JournalPage = lazy(() => import('@/pages/JournalPage').then((m) => ({ default: m.JournalPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))

function PrivateArea() {
  const { session } = useAuth()
  if (session === 'checking') return null
  return session === 'authenticated' ? <AppLayout /> : <Navigate to="/login" replace />
}

function GuestArea() {
  const { session } = useAuth()
  if (session === 'checking') return null
  return session === 'authenticated' ? <Navigate to="/" replace /> : <LoginPage />
}

export const routes: RouteObject[] = [
  { path: '/login', element: <GuestArea /> },
  {
    path: '/',
    element: <PrivateArea />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'talks', element: <TalksPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'journal', element: <JournalPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]
