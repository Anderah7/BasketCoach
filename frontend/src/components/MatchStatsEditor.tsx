import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { t, useLanguage } from '../i18n'
import { useAuth } from '../contexts/AuthContext'
import { errorText, formatDateTime } from '../services/format'
import { statLabels, statMetrics, statsBatch, statsDraft } from '../services/stats'
import type { MatchStatistics, MatchTeamStatistics, StatsDraft } from '../types/stats'
import { Avatar } from './ProtectedMedia'
import { EmptyState, Notice } from './WorkspaceUI'
import { useUnsavedChanges } from './useUnsavedChanges'
import './statistics.css'

function TeamStatsForm({ data, matchId, onSaved }: { data: MatchTeamStatistics; matchId: number; onSaved: (data: MatchStatistics) => void }) {
  useLanguage()
  const { user, request } = useAuth()
  const [drafts, setDrafts] = useState<StatsDraft[]>(() => data.players.map(statsDraft))
  const [baseline, setBaseline] = useState(() => JSON.stringify(data.players.map(statsDraft)))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const editable = user?.role === 'coach' && data.players.some(p => p.can_edit)
  const dirty = JSON.stringify(drafts) !== baseline
  useUnsavedChanges(dirty)
  useEffect(() => {
    const initial = data.players.map(statsDraft)
    setDrafts(initial); setBaseline(JSON.stringify(initial))
  }, [data])
  function change(id: number, change: Partial<StatsDraft>) { setDrafts(rows => rows.map(row => row.player_id === id ? { ...row, ...change } : row)); setSuccess(false) }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(null); setSuccess(false)
    try {
      const payload = statsBatch(drafts.filter(d => data.players.find(p => p.player_id === d.player_id)?.can_edit))
      const result = await request<MatchStatistics>(`/matches/${matchId}/teams/${data.team.id}/stats`, { method: 'PUT', body: payload })
      onSaved(result); setSuccess(true)
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy(false) }
  }
  return <section className="stats-team-roster wb-modal-section">
    <h3>{data.team.name}</h3>
    <p className="wb-muted">{t("Recorded player points: {0}. Official team score: {1}.", { '0': data.recorded_points, '1': data.official_score ?? '—' })}</p>
    {data.score_warning && <Notice>{t("Player points differ from the team score. Statistics may be incomplete; saving is still allowed.")}</Notice>}
    {editable && <Notice>{t("Select only players who actually participated. Starters and availability do not create records. Unselected existing records are kept.")}</Notice>}
    {error && <Notice kind="error">{t(error)}</Notice>}{success && <Notice kind="success">{t("Statistics saved.")}</Notice>}
    <form onSubmit={save} className="wb-form">
      <div className="statistics-table-wrap"><table className="statistics-table"><thead><tr>{editable && <th>{t("Save row")}</th>}<th>{t("Player")}</th>{statMetrics.map(metric => <th key={metric}>{t(statLabels[metric])}</th>)}</tr></thead>
        <tbody>{data.players.map(player => {
          const draft = drafts.find(d => d.player_id === player.player_id)
          if (!draft) return null
          return <tr key={player.player_id}>{editable && <td><input type="checkbox" checked={draft.selected} disabled={busy || !player.can_edit} onChange={e => change(player.player_id, { selected: e.target.checked })} aria-label={t("Save statistics for {0}", { '0': player.name })} /></td>}
            <td><div className="stats-match-identity"><Avatar id={player.avatar_media_id} name={player.name} className="court-picker-avatar" /><span><Link to={`/statistics/players/${player.player_id}?team_id=${data.team.id}`}>{player.name}</Link><small>{player.is_starter ? t("Selected starter") : t("Other player")}{!player.is_current_member ? ` · ${t("Former player")}` : ''}</small></span></div></td>
            {statMetrics.map(metric => <td key={metric}>{player.can_edit && editable ? <input type="number" min="0" max={metric === 'minutes' ? 120 : 2147483647} step="1" required={draft.selected} disabled={busy || !draft.selected} value={draft.values[metric]} aria-label={t("{0}: {1}", { '0': player.name, '1': t(statLabels[metric]) })} onChange={e => change(player.player_id, { values: { ...draft.values, [metric]: e.target.value } })} /> : player.stats?.[metric] ?? '—'}</td>)}
          </tr>
        })}</tbody></table></div>
      {!data.players.length && <EmptyState>{t("No players or recorded statistics for this team.")}</EmptyState>}
      {editable && <><p className="wb-muted">{t("Whole minutes from 0 to 120. All fields are required for selected rows.")}</p><div className="wb-inline-actions"><span className="wb-muted">{dirty ? t("Unsaved changes") : t("No unsaved changes")}</span><button type="button" className="wb-button" disabled={busy || !dirty} onClick={() => { const initial = data.players.map(statsDraft); setDrafts(initial); setError(null) }}>{t("Cancel")}</button><button className="wb-button wb-button-primary" disabled={busy || !drafts.some(d => d.selected)}>{busy ? t("Saving...") : t("Save selected statistics")}</button></div></>}
    </form>
  </section>
}

export function MatchStatsEditor({ matchId, onSaved }: { matchId: number; onSaved: () => void }) {
  useLanguage()
  const { request } = useAuth()
  const [data, setData] = useState<MatchStatistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(null)
    request<MatchStatistics>(`/matches/${matchId}/stats`, { signal: controller.signal }).then(result => { if (!controller.signal.aborted) setData(result) })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(errorText(cause)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [request, matchId, version])
  return <div className="wb-stack">
    {error && <Notice kind="error">{t(error)} <button className="wb-button" onClick={() => setVersion(v => v + 1)}>{t("Try again")}</button></Notice>}
    {loading ? <EmptyState>{t("Loading statistics...")}</EmptyState> : data && <>
      <h3>{data.match.home_team.name} · {data.match.away_team.name}</h3><p className="wb-muted">{formatDateTime(data.match.match_date)} · {data.match.home_score} : {data.match.away_score}</p>
      {data.match.status !== 'FINISHED' && <Notice>{t("Statistics are read-only until the match is finished, and after cancellation.")}</Notice>}
      {data.teams.map(team => <TeamStatsForm key={team.team.id} data={team} matchId={data.match.id} onSaved={result => { setData(result); onSaved() }} />)}
      {data.unattributed_players.length > 0 && <section className="wb-modal-section"><h3>{t("Historical team unknown")}</h3><p className="wb-muted">{t("These legacy records are preserved without guessing their historical team.")}</p><div className="statistics-table-wrap"><table className="statistics-table"><thead><tr><th>{t("Player")}</th>{statMetrics.map(metric => <th key={metric}>{t(statLabels[metric])}</th>)}</tr></thead><tbody>{data.unattributed_players.map(player => <tr key={player.player_id}><td><Link to={`/statistics/players/${player.player_id}`}>{player.name}</Link></td>{statMetrics.map(metric => <td key={metric}>{player.stats?.[metric] ?? '—'}</td>)}</tr>)}</tbody></table></div></section>}
    </>}
  </div>
}
