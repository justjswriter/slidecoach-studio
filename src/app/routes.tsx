import { Navigate, type RouteObject } from 'react-router'
import { useAuth } from '@/features/auth'
import { DashboardPage } from '@/pages/DashboardPage'
import { JournalPage } from '@/pages/JournalPage'
import { LoginPage } from '@/pages/LoginPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { TalksPage } from '@/pages/TalksPage'
import { TasksPage } from '@/pages/TasksPage'
import { AppLayout } from './AppLayout'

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
