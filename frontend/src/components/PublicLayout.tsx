import { t, useLanguage } from '../i18n'
import { Link, Outlet, useLocation } from 'react-router'
import { Brand } from './Brand'
import { LanguageSelector } from './LanguageSelector'

export function PublicLayout() {
  useLanguage()
  const { pathname } = useLocation()

  return (
    <div className="public-shell">
      <div className="scene-backdrop" aria-hidden="true" />
      <header className="site-header">
        <Brand />
        <nav className="site-nav" aria-label={t("Main navigation")}>
          <Link className={pathname === '/' ? "active" : ''} to="/">{t("Home")}</Link>
          <a href="/#platform">{t("The platform")}</a>
          <Link className="nav-secondary" to="/register">{t("Create account")}</Link>
          <Link className="nav-login" to="/login">{t("Log in ")}<span aria-hidden="true">↗</span></Link>
        </nav>
        <LanguageSelector />
      </header>
      <Outlet />
      <footer className="site-footer">
        <span>© {new Date().getFullYear()}{t(" BasketCoach")}</span>
        <span>{t("Made for everyone who lives basketball.")}</span>
      </footer>
    </div>
  )
}
