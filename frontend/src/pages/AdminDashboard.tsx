import { t, useLanguage } from '../i18n'
import { Link } from 'react-router'
import { PageHeading } from '../components/WorkspaceUI'
import { useAuth } from '../contexts/AuthContext'

export function AdminDashboard() {
  useLanguage()
  const { user } = useAuth()
  return <main className="wb-page">
    <PageHeading kicker={t("ADMINISTRATION")} title={t("Welcome, {0}.", { "0": user?.name.split(' ')[0] })} description={t("Organise competitions, enroll teams and manage the game calendar.")} />
    <div className="wb-grid">
      <section className="wb-card"><div className="wb-card-heading"><h2>{t("Competitions & seasons")}</h2></div><p className="wb-muted">{t("Manage competition details, season dates and team enrollment.")}</p><Link className="wb-button wb-button-primary" to="/competitions">{t("Manage competitions")}</Link></section>
      <section className="wb-card"><div className="wb-card-heading"><h2>{t("Matches & results")}</h2></div><p className="wb-muted">{t("Schedule official fixtures and friendlies, record results or cancel scheduled matches.")}</p><Link className="wb-button wb-button-primary" to="/matches">{t("Open the calendar")}</Link></section>
    </div>
  </main>
}
