import { t, useLanguage } from '../i18n'
import { PageHeading } from '../components/WorkspaceUI'
import { AvatarEditor } from '../components/AvatarEditor'
import { UsernameEditor } from '../components/UsernameEditor'
import { useAuth } from '../contexts/AuthContext'
import { formatDate } from '../services/format'

export function AccountPage() {
  useLanguage()
  const { user } = useAuth()
  if (!user) return null

  const role = user.role === 'coach' ? 'Coach' : 'Fan'

  return <main className="wb-page">
    <PageHeading kicker={t("MY ACCOUNT")} title={t("Your details")} description={t("Your account information, verified by BasketCoach.")} />
    <AvatarEditor />
    <UsernameEditor />
    <section className="wb-card">
      <div className="wb-card-heading"><h2>{role}{t(" profile")}</h2></div>
      <ul className="wb-list">
        <li className="wb-list-row"><span className="wb-list-main"><strong>{t("Name")}</strong></span><span className="wb-list-end">{user.name}</span></li>
        <li className="wb-list-row"><span className="wb-list-main"><strong>{t("Email address")}</strong></span><span className="wb-list-end">{user.email}</span></li>
        <li className="wb-list-row"><span className="wb-list-main"><strong>{t("Role")}</strong></span><span className="wb-list-end">{role}</span></li>
        <li className="wb-list-row"><span className="wb-list-main"><strong>{t("Account created")}</strong></span><span className="wb-list-end">{formatDate(user.created_at)}</span></li>
      </ul>
    </section>
  </main>
}
