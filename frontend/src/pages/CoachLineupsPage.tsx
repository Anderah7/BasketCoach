import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { t, useLanguage } from '../i18n'
import { useAuth } from '../contexts/AuthContext'
import { LineupCourt } from '../components/LineupCourt'
import { EmptyState, Notice, PageHeading } from '../components/WorkspaceUI'
import { useUnsavedChanges } from '../components/useUnsavedChanges'
import { errorText } from '../services/format'
import { completeLineup, lineupPayload, selectionKey } from '../services/lineups'
import type { AvailabilityPlayer, CourtPlayer, SavedLineup } from '../types/lineups'
import type { Team, TeamPlayer } from '../types/sports'

export function CoachLineupsPage() {
  useLanguage()
  const { request } = useAuth()
  const [params] = useSearchParams()
  const [teams, setTeams] = useState<Team[]>([])
  const [teamId, setTeamId] = useState('')
  const [lineups, setLineups] = useState<SavedLineup[]>([])
  const [roster, setRoster] = useState<AvailabilityPlayer[]>([])
  const [selected, setSelected] = useState<SavedLineup | null>(null)
  const [players, setPlayers] = useState<CourtPlayer[]>([])
  const [name, setName] = useState('')
  const [baseline, setBaseline] = useState(selectionKey([]))
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const dirty = selectionKey(players, name) !== baseline
  useUnsavedChanges(dirty)

  useEffect(() => {
    const controller = new AbortController()
    request<Team[]>('/teams/me', { signal: controller.signal }).then(items => {
      if (controller.signal.aborted) return
      setTeams(items)
      setTeamId(String(items.find(team => team.id === Number(params.get('team_id')))?.id ?? items[0]?.id ?? ''))
      if (!items.length) setLoading(false)
    }).catch((cause: unknown) => { if (!controller.signal.aborted) { setError(errorText(cause)); setLoading(false) } })
    return () => controller.abort()
  }, [request, params])

  useEffect(() => {
    if (!teamId) return
    const controller = new AbortController()
    setLoading(true); setReady(false); setError(null); setSuccess(null)
    Promise.all([
      request<SavedLineup[]>(`/teams/${teamId}/lineups`, { signal: controller.signal }),
      request<TeamPlayer[]>(`/teams/${teamId}/players`, { signal: controller.signal }),
    ]).then(([items, profiles]) => {
      if (controller.signal.aborted) return
      setLineups(items)
      setRoster(profiles.map(player => ({ player_id: player.user_id, name: player.name, position: player.position, avatar_media_id: player.avatar_media_id, status: 'PENDING', comment: null })))
      setSelected(null); setPlayers([]); setName(''); setBaseline(selectionKey([])); setReady(true)
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setError(errorText(cause)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [request, teamId, version])

  function discardAllowed() { return !dirty || window.confirm(t("Discard unsaved lineup changes?")) }
  function edit(lineup: SavedLineup | null) {
    if (!discardAllowed()) return
    setSelected(lineup); setPlayers(lineup?.players ?? []); setName(lineup?.name ?? '')
    setBaseline(selectionKey(lineup?.players ?? [], lineup?.name ?? '')); setError(null); setSuccess(null)
  }
  function cancel() {
    setPlayers(selected?.players ?? []); setName(selected?.name ?? '')
    setBaseline(selectionKey(selected?.players ?? [], selected?.name ?? '')); setError(null)
  }
  async function save() {
    setBusy(true); setError(null); setSuccess(null)
    try {
      const item = await request<SavedLineup>(`/teams/${teamId}/lineups${selected ? `/${selected.id}` : ''}`, {
        method: selected ? 'PUT' : 'POST', body: { name: name.trim(), players: lineupPayload(players) },
      })
      setLineups(items => [...items.filter(p => p.id !== item.id), item])
      setSelected(item); setName(item.name); setPlayers(item.players); setBaseline(selectionKey(item.players, item.name)); setSuccess('Lineup saved.')
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy(false) }
  }
  async function remove() {
    if (!selected || !window.confirm(t("Delete this reusable lineup? Match selections will be kept."))) return
    setBusy(true); setError(null); setSuccess(null)
    try {
      await request(`/teams/${teamId}/lineups/${selected.id}`, { method: 'DELETE' })
      setLineups(items => items.filter(p => p.id !== selected.id)); setSelected(null); setPlayers([]); setName(''); setBaseline(selectionKey([])); setSuccess('Lineup deleted.')
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy(false) }
  }
  return <div className="wb-page">
    <PageHeading kicker={t("GAME PLAN")} title={t("Team lineups")} description={t("Build reusable starting fives, then adapt them for each match.")} actions={<Link className="wb-button" to="/matches">{t("Matches & calendar")}</Link>} />
    {error && <Notice kind="error">{t(error)}</Notice>}{success && <Notice kind="success">{t(success)}</Notice>}
    <div className="lineup-controls"><label className="wb-field">{t("Team")}<select value={teamId} disabled={busy || loading} onChange={event => { if (discardAllowed()) setTeamId(event.target.value) }}>{teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label>
      <button className="wb-button" disabled={busy || !teamId} onClick={() => { if (discardAllowed()) setVersion(v => v + 1) }}>{t("Refresh")}</button>
    </div>
    {loading ? <EmptyState>{t("Loading...")}</EmptyState> : !teamId ? <EmptyState>{t("Create a team to start building lineups.")}</EmptyState> : ready && <div className="lineup-workbench">
      <section className="lineup-editor"><label className="wb-field">{t("Lineup name")}<input value={name} maxLength={120} disabled={busy} onChange={event => setName(event.target.value)} placeholder={t("e.g. Defensive five")} /></label>
        <LineupCourt players={players} roster={roster} onChange={setPlayers} readOnly={busy} />
        {selected && !selected.is_complete && <Notice>{t("This lineup is incomplete after a roster change. Choose five current players and save it again.")}</Notice>}
        <div className="lineup-savebar"><span className="wb-muted" aria-live="polite">{dirty ? t("Unsaved changes") : t("No unsaved changes")}</span><button className="wb-button" onClick={cancel} disabled={busy || !dirty}>{t("Cancel")}</button><button className="wb-button wb-button-primary" onClick={() => void save()} disabled={busy || !dirty || !name.trim() || !completeLineup(players)}>{busy ? t("Saving...") : t("Save lineup")}</button></div>
      </section>
      <aside className="lineup-sidebar wb-card"><div className="lineup-controls"><h2>{t("Saved lineups")}</h2><button className="wb-button" onClick={() => edit(null)} disabled={busy}>{t("New lineup")}</button></div>
        <div className="lineup-list">{lineups.map(lineup => <button key={lineup.id} type="button" disabled={busy} className={`lineup-list-item${selected?.id === lineup.id ? ' selected' : ''}`} onClick={() => edit(lineup)}><strong>{lineup.name}</strong><small>{lineup.players.length}/5 · {lineup.is_complete ? t("Ready") : t("Needs review")}</small></button>)}</div>
        {!lineups.length && <p className="wb-muted">{t("No saved lineups yet.")}</p>}
        {selected && <button className="wb-button wb-button-danger" disabled={busy} onClick={() => void remove()}>{t("Delete lineup")}</button>}
        <p className="wb-muted">{t("Availability is shown when preparing a specific match.")}</p>
      </aside>
    </div>}
  </div>
}
