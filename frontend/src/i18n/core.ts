import { messages } from './messages'

export type Language = 'es' | 'eus' | 'eng'
export const languageStorageKey = 'basketcoach.language'
export const locales: Record<Language, string> = { es: 'es-ES', eus: 'eu-ES', eng: 'en-GB' }
const listeners = new Set<() => void>()

export function normalizeLanguage(value: string | null | undefined): Language | null {
  if (!value) return null
  const base = value.toLowerCase().split('-')[0]
  if (base === 'es') return 'es'
  if (base === 'eu' || base === 'eus') return 'eus'
  if (base === 'en' || base === 'eng') return 'eng'
  return null
}

function initialLanguage(): Language {
  if (typeof window === 'undefined') return 'eng'
  try {
    const saved = normalizeLanguage(localStorage.getItem(languageStorageKey))
    if (saved) return saved
  } catch { /* Private/disabled storage must not prevent using the application. */ }
  return typeof navigator === 'undefined' ? 'eng' : normalizeLanguage(navigator.language) ?? 'eng'
}

let language: Language = initialLanguage()
export const getLanguage = () => language
export const getLocale = () => locales[language]
export const subscribeLanguage = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }

export function setLanguage(next: Language, persist = true): void {
  if (!['es', 'eus', 'eng'].includes(next)) return
  if (persist) {
    try { localStorage.setItem(languageStorageKey, next) } catch { /* In-memory selection still works. */ }
  }
  if (language === next) return
  language = next
  listeners.forEach(listener => listener())
}

type Values = Record<string, string | number | null | undefined>
const foldedKeys = new Map(Object.keys(messages).map(key => [key.toLowerCase(), key]))
function lookup(source: string): { key: string; prefix: string; suffix: string } | null {
  if (messages[source]) return { key: source, prefix: '', suffix: '' }
  const prefix = source.match(/^[+←]\s+/)?.[0] ?? ''
  let base = source.slice(prefix.length)
  let suffix = base.match(/\s*[↗→↓↑]$/)?.[0] ?? ''
  base = base.slice(0, base.length - suffix.length)
  if (!messages[base] && base.endsWith(':')) { base = base.slice(0, -1); suffix = ':' + suffix }
  const key = messages[base] ? base : foldedKeys.get(base.toLowerCase())
    ?? foldedKeys.get(base.replace(/…/g, '...').toLowerCase())
  return key ? { key, prefix, suffix } : null
}
export const hasTranslation = (source: string): boolean => lookup(source.trim()) !== null
const patterns = Object.keys(messages).filter(key => /\{\d+\}/.test(key)).map(key => {
  const variables: string[] = []
  const source = key.split(/(\{\d+\})/).map(part => {
    if (/^\{\d+\}$/.test(part)) { variables.push(part.slice(1, -1)); return '([\\s\\S]+?)' }
    return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }).join('')
  return { key, variables, pattern: new RegExp(`^${source}$`) }
}).sort((a, b) => b.key.replace(/\{\d+\}/g, '').length - a.key.replace(/\{\d+\}/g, '').length)

export function translate(source: string, target: Language, values: Values = {}): string {
  const key = source.trim()
  if (!key) return source
  let template = key
  let parameters = values
  if (!lookup(key) && !Object.keys(values).length) {
    // Stored system notices stay in the source language so changing the
    // language also updates notices already on screen. Never pass user text.
    for (const item of patterns) {
      const match = key.match(item.pattern)
      if (match) {
        template = item.key
        parameters = Object.fromEntries(item.variables.map((variable, index) => [variable, match[index + 1]]))
        break
      }
    }
  }
  const entry = lookup(template)
  let translated = target === 'eng' || !entry ? template : entry.prefix + messages[entry.key][target === 'es' ? 0 : 1] + entry.suffix
  if (target !== 'eng' && entry && !messages[template] && /[A-Za-z]/.test(template) && template === template.toUpperCase()) translated = translated.toLocaleUpperCase(locales[target])
  const result = translated.replace(/\{(\d+)\}/g, (placeholder, name: string) => String(parameters[name] ?? placeholder))
  return source.slice(0, source.length - source.trimStart().length) + result + source.slice(source.trimEnd().length)
}

export function t(source: string | null | undefined, values?: Values): string {
  return translate(source ?? '', language, values)
}
