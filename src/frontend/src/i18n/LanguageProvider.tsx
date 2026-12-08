import { useEffect, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { getLanguage, languageStorageKey, normalizeLanguage, setLanguage, subscribeLanguage, t } from './core'

export function useLanguage() {
  return useSyncExternalStore(subscribeLanguage, getLanguage, () => 'eng' as const)
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useLanguage()
  useEffect(() => {
    document.documentElement.lang = { es: 'es', eus: 'eu', eng: 'en' }[language]
    document.title = t('BasketCoach · Your game starts here')
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('BasketCoach: your space for basketball on and off the court.'))
  }, [language])
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key !== languageStorageKey) return
      const selected = normalizeLanguage(event.newValue)
      if (selected) setLanguage(selected, false)
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  return children
}
