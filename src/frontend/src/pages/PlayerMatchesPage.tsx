import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { t, useLanguage } from '../i18n'
import { useAuth } from '../contexts/AuthContext'
import { AvailabilityBadge } from '../components/LineupCourt'
import { EmptyState, Notice, PageHeading } from '../components/WorkspaceUI'
import { errorText, formatDateTime } from '../services/format'
import { availabilityLabels } from '../services/lineups'
import { matchStatusLabel, matchTypeLabel } from '../services/matches'
import type { PlayerMatch } from '../types/lineups'

function MatchResponseForm({ item, onSaved }: { item: PlayerMatch; onSaved: (item: PlayerMatch) => void }) {
  useLanguage()
  const { request } = useAuth()
  const [status, setStatus] = useState(item.status === 'PENDING' ? 'AVAILABLE' : item.status)
  const [comment, setComment] = useState(item.comment ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const changed = status !== item.status || comment.trim() !== (item.comment ?? '')
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(null); setSuccess(false)
    try {
      const updated = await request<PlayerMatch>(`/players/me/matches/${item.match.id}/availability`, {
        method: 'PUT', body: { status, comment: comment.trim() || null },
      })
      onSaved(updated); setComment(updated.comment ?? ''); setSuccess(true)
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy(false) }
  }
  return <form className="wb-form" onSubmit={save}>
    <div className="wb-form-grid"><label className="wb-field">{t("Your availability")}<select value={status} disabled={busy} onChange={event => { setStatus(event.target.value as typeof status); setSuccess(false) }}>
      {(['AVAILABLE', 'DOUBTFUL', 'UNAVAILABLE'] as const).map(state => <option key={state} value={state}>{t(availabilityLabels[state])}</option>)}
    </select></label><label className="wb-field">{t("Private comment (optional)")}<textarea value={comment} maxLength={1000} rows={2} disabled={busy} onChange={event => { setComment(event.target.value); setSuccess(false) }} placeholder={t("e.g. I may arrive late")} /></label></div>
    {error && <Notice kind="error">{t(error)}</Notice>}{success && <Notice kind="success">{t("Availability saved.")}</Notice>}
    <div className="wb-form-actions"><button className="wb-button wb-button-primary" disabled={busy || !changed}>{busy ? t("Saving...") : t("Save availability")}</button></div>
  </form>
}

export function PlayerMatchesPage() {
  useLanguage()
  const { request } = useAuth()
  const [items, setItems] = useState<PlayerMatch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<'upcoming' | 'history'>('upcoming')
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(null)
    async function load() {
      try {
        const all: PlayerMatch[] = []
        let page: PlayerMatch[]
        do {
          page = await request<PlayerMatch[]>(`/players/me/matches?limit=100&offset=${all.length}`, { signal: controller.signal })
          all.push(...page)
        } while (page.length === 100)
        if (!controller.signal.aborted) setItems(all)
      } catch (cause) { if (!controller.signal.aborted) setError(errorText(cause)) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    void load()
    return () => controller.abort()
  }, [request, version])
  const visible = items.filter(item => view === 'upcoming' ? item.can_respond : !item.can_respond)
  if (view === 'history') visible.reverse()
  return <div className="wb-page">
    <PageHeading kicker={t("GAME DAY")} title={t("My match availability")} description={t("Let your coach know whether you can attend. Your comments stay private.")} actions={<Link className="wb-button" to="/matches">{t("Matches & calendar")}</Link>} />
    <div className="lineup-controls"><button className={`wb-button${view === 'upcoming' ? ' wb-button-primary' : ''}`} aria-pressed={view === 'upcoming'} onClick={() => setView('upcoming')}>{t("Upcoming matches")}</button><button className={`wb-button${view === 'history' ? ' wb-button-primary' : ''}`} aria-pressed={view === 'history'} onClick={() => setView('history')}>{t("Response history")}</button><button className="wb-button" disabled={loading} onClick={() => setVersion(v => v + 1)}>{t("Refresh")}</button></div>
    {error && <Notice kind="error">{t(error)}</Notice>}
    {loading ? <EmptyState>{t("Loading...")}</EmptyState> : <div className="player-match-list">{visible.map(item => <section className="wb-card wb-stack" key={item.match.id}>
      <div className="player-match-heading"><h2>{item.match.home_team.name} <span className="wb-muted">{t("vs")}</span> {item.match.away_team.name}</h2><AvailabilityBadge status={item.status} /></div>
      <p className="wb-muted">{formatDateTime(item.match.match_date)} · {item.match.location || t("To be confirmed")} · {t(matchTypeLabel[item.match.match_type])} · {t(matchStatusLabel[item.match.status])}</p>
      {item.can_respond ? <MatchResponseForm item={item} onSaved={updated => setItems(current => current.map(row => row.match.id === updated.match.id ? updated : row))} />
        : <><p className="availability-comment">{item.comment || t("No comment")}</p><p className="wb-muted">{t("Historical response. Changes are no longer available.")}</p></>}
    </section>)}{!visible.length && <EmptyState>{view === 'upcoming' ? t("No upcoming matches for your current team.") : t("No previous responses yet.")}</EmptyState>}</div>}
  </div>
}
