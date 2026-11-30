import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { t, useLanguage } from '../i18n'
import { useAuth } from '../contexts/AuthContext'
import { LineupCourt, AvailabilityBadge } from '../components/LineupCourt'
import { Avatar } from '../components/ProtectedMedia'
import { EmptyState, Notice, PageHeading } from '../components/WorkspaceUI'
import { useUnsavedChanges } from '../components/useUnsavedChanges'
import { errorText, formatDateTime, positionLabel } from '../services/format'
import { availabilityStates, completeLineup, lineupPayload, selectionKey } from '../services/lineups'
import type { CourtPlayer, MatchLineup, SavedLineup, TeamAvailability } from '../types/lineups'
import type { Match } from '../types/matches'

export function MatchLineupPage() {
  useLanguage()
  const { matchId, teamId } = useParams()
  const { user, request } = useAuth()
  const [match, setMatch] = useState<Match | null>(null)
  const [saved, setSaved] = useState<MatchLineup | null>(null)
  const [players, setPlayers] = useState<CourtPlayer[]>([])
  const [lineups, setLineups] = useState<SavedLineup[]>([])
  const [availability, setAvailability] = useState<TeamAvailability | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const path = `/matches/${matchId}/teams/${teamId}/lineup`
  const team = match && [match.home_team, match.away_team].find(t => t.id === Number(teamId))
  const canEdit = user?.role === 'coach' && team?.coach_id === user.id && match?.status === 'SCHEDULED'
  const dirty = selectionKey(players) !== selectionKey(saved?.players ?? [])
  useUnsavedChanges(dirty)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(null); setSuccess(null); setMatch(null); setSaved(null); setPlayers([]); setAvailability(null); setLineups([])
    async function load() {
      try {
        const [fixture, selection] = await Promise.all([
          request<Match>(`/matches/${matchId}`, { signal: controller.signal }),
          request<MatchLineup>(path, { signal: controller.signal }),
        ])
        if (controller.signal.aborted) return
        if (user?.role === 'coach') {
          const [answers, templates] = await Promise.all([
            request<TeamAvailability[]>(`/matches/${matchId}/availability`, { signal: controller.signal }),
            fixture.status === 'SCHEDULED' ? request<SavedLineup[]>(`/teams/${teamId}/lineups`, { signal: controller.signal }) : Promise.resolve([]),
          ])
          if (controller.signal.aborted) return
          setAvailability(answers.find(a => a.team_id === Number(teamId)) ?? null); setLineups(templates)
        }
        setMatch(fixture); setSaved(selection); setPlayers(selection.players)
      } catch (cause) { if (!controller.signal.aborted) setError(errorText(cause)) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    void load()
    return () => controller.abort()
  }, [request, matchId, teamId, path, user?.role, version])

  async function save() {
    setBusy(true); setError(null); setSuccess(null)
    try {
      const selection = await request<MatchLineup>(path, { method: 'PUT', body: { players: lineupPayload(players) } })
      setSaved(selection); setPlayers(selection.players); setSuccess('Starting five saved.')
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy(false) }
  }
  async function remove() {
    if (!window.confirm(t("Clear the starters for this match?"))) return
    setBusy(true); setError(null); setSuccess(null)
    try {
      await request(path, { method: 'DELETE' })
      setSaved({ match_id: Number(matchId), team_id: Number(teamId), players: [], is_complete: false }); setPlayers([]); setSuccess('Starting five cleared.')
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy(false) }
  }
  return <div className="wb-page">
    <PageHeading kicker={t("MATCH PREPARATION")} title={team?.name ?? t("Starting five")} description={match ? `${match.home_team.name} · ${match.away_team.name} — ${formatDateTime(match.match_date)}` : undefined} actions={<Link className="wb-button" to="/matches">{t("Back to matches")}</Link>} />
    {error && <Notice kind="error">{t(error)}</Notice>}{success && <Notice kind="success">{t(success)}</Notice>}
    <div className="lineup-controls"><button className="wb-button" disabled={loading || busy} onClick={() => { if (!dirty || window.confirm(t("Discard unsaved lineup changes?"))) setVersion(v => v + 1) }}>{t("Refresh")}</button></div>
    {loading ? <EmptyState>{t("Loading...")}</EmptyState> : match && saved && <div className="lineup-workbench">
      <section className="lineup-editor">
        {canEdit && <label className="wb-field">{t("Load a saved lineup")}<select defaultValue="" disabled={busy} onChange={event => {
          const item = lineups.find(l => l.id === Number(event.target.value))
          if (item && (!dirty || window.confirm(t("Replace the current selection with this saved lineup?")))) setPlayers(item.players)
          event.target.value = ''
        }}><option value="">{t("Choose a saved lineup")}</option>{lineups.map(l => <option key={l.id} value={l.id} disabled={!l.is_complete}>{l.name}{!l.is_complete ? ` (${t("Needs review")})` : ''}</option>)}</select></label>}
        <LineupCourt players={players} roster={availability?.players ?? []} onChange={setPlayers} readOnly={!canEdit || busy} />
        {saved.players.length > 0 && !saved.is_complete && <Notice>{t("This lineup is incomplete after a roster change. Choose five current players and save it again.")}</Notice>}
        {canEdit ? <div className="lineup-savebar"><span className="wb-muted" aria-live="polite">{dirty ? t("Unsaved changes") : t("No unsaved changes")}</span><button className="wb-button" disabled={busy || !dirty} onClick={() => { setPlayers(saved.players); setError(null) }}>{t("Cancel")}</button><button className="wb-button wb-button-primary" disabled={busy || !dirty || !completeLineup(players)} onClick={() => void save()}>{busy ? t("Saving...") : t("Save starters")}</button>{saved.players.length > 0 && <button className="wb-button wb-button-danger" disabled={busy} onClick={() => void remove()}>{t("Clear starters")}</button>}</div>
          : <Notice>{t("Read-only selection. Only the team's coach can change starters while the match is scheduled.")}</Notice>}
        {!saved.players.length && !canEdit && <EmptyState>{t("No starters were saved for this team.")}</EmptyState>}
      </section>
      {availability && <aside className="lineup-sidebar wb-card"><h2>{t("Match availability")}</h2><p className="wb-muted">{t("Responses and comments are private to the player and their coach.")}</p>
        <div className="availability-counts">{availabilityStates.map(state => <span key={state}><AvailabilityBadge status={state} /> <strong>{availability.counts[state]}</strong></span>)}</div>
        <ul className="availability-roster">{availability.players.map(player => <li key={player.player_id}><Avatar id={player.avatar_media_id} name={player.name} className="court-picker-avatar" /><span className="court-player-name"><strong>{player.name}</strong><small>{positionLabel(player.position)}</small></span><AvailabilityBadge status={player.status} />{player.comment && <p className="availability-comment">{player.comment}</p>}</li>)}</ul>
        {!availability.players.length && <p className="wb-muted">{t("There are no players on this team yet.")}</p>}
      </aside>}
    </div>}
  </div>
}
