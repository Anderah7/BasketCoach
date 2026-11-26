import { t, useLanguage } from '../i18n'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../contexts/AuthContext'
import { dashboardPath } from '../types/auth'
import type { UserRole } from '../types/auth'

function SessionState({ message, retry }: { message: string; retry?: () => void }) {
  useLanguage()
  return (
    <div className="session-state" role="status">
      <span className="session-state-mark" aria-hidden="true">{t("BC")}</span>
      <h1>{t("BasketCoach")}</h1>
      <p>{t(message)}</p>
      {retry && <button className="button button-primary" onClick={retry}>{t("Try again")}</button>}
    </div>
  )
}

export function GuestOnly({ children }: { children: ReactNode }) {
  useLanguage()
  const { user, loading, restoreError, retrySession } = useAuth()
  if (loading) return <SessionState message={t("Checking your session...")} />
  if (restoreError) return <SessionState message={t(restoreError)} retry={retrySession} />
  if (user) return <Navigate to={dashboardPath[user.role]} replace />
  return children
}

export function RequireAuth({ children }: { children: ReactNode }) {
  useLanguage()
  const { user, loading, restoreError, retrySession } = useAuth()
  const location = useLocation()
  if (loading) return <SessionState message={t("Checking your session...")} />
  if (restoreError) return <SessionState message={t(restoreError)} retry={retrySession} />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

export function RequireRole({ role, children }: { role: UserRole; children: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={dashboardPath[user.role]} replace />
  return children
}
