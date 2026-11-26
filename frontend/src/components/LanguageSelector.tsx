import { getLanguage, setLanguage, normalizeLanguage, t } from '../i18n/core'
import { useLanguage } from '../i18n'
import './language-selector.css'

export function LanguageSelector() {
  useLanguage()
  return <label className="language-selector">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" /></svg>
    <span className="visually-hidden">{t('Language')}</span>
    <select aria-label={t('Language')} value={getLanguage()} onChange={event => {
      const next = normalizeLanguage(event.target.value)
      if (next) setLanguage(next)
    }}>
      <option value="es" lang="es">Castellano (ES)</option>
      <option value="eus" lang="eu">Euskara (EUS)</option>
      <option value="eng" lang="en">English (ENG)</option>
    </select>
  </label>
}
