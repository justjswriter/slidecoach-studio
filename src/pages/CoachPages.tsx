import { useCallback } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { CoachSessionsContainer, RehearsalContainer, ReportContainer, SlideSetupContainer, coachPaths } from '@/features/coach'

/** Страницы системы SlideCoach: список выступлений, настройка слайдов, репетиция и отчёт. */
export function CoachSessionsPage() {
  const navigate = useNavigate()
  return <CoachSessionsContainer onCreated={(id) => navigate(coachPaths.setup(id))} />
}

export function CoachSetupPage() {
  const { sessionId } = useParams()
  if (!sessionId) return <Navigate to={coachPaths.list} replace />
  return <SlideSetupContainer sessionId={sessionId} />
}

export function CoachRehearsalPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const openReport = useCallback(() => {
    if (sessionId) navigate(coachPaths.report(sessionId))
  }, [navigate, sessionId])
  if (!sessionId) return <Navigate to={coachPaths.list} replace />
  return <RehearsalContainer sessionId={sessionId} onFinished={openReport} />
}

export function CoachReportPage() {
  const { sessionId } = useParams()
  if (!sessionId) return <Navigate to={coachPaths.list} replace />
  return <ReportContainer sessionId={sessionId} />
}
