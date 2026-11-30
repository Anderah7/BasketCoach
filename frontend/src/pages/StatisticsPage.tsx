import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { getLocale, t, useLanguage } from '../i18n'
import { useAuth } from '../contexts/AuthContext'
import { DetailModal } from '../components/DetailModal'
import { MatchStatsEditor } from '../components/MatchStatsEditor'
import { StatisticsFilters } from '../components/StatisticsFilters'
import { EmptyState, Notice, PageHeading } from '../components/WorkspaceUI'
import { errorText, formatDateTime } from '../services/format'
import { emptyStatsFilters, statLabels, statMetrics, statisticsQuery } from '../services/stats'
import type { Competition } from '../types/competitions'
import type { Match, MatchOptions, MatchPage } from '../types/matches'
import type { StatisticsFilters as Filters, TeamStatistics } from '../types/stats'
import { dashboardPath } from '../types/auth'
import '../components/statistics.css'

export function StatisticsPage() {
  useLanguage()
  const { request, user } = useAuth()
  const [params] = useSearchParams()
  const allowed = user?.role === 'coach' || user?.role === 'admin'
  const [options, setOptions] = useState<MatchOptions | null>(null)
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [teamId, setTeamId] = useState('')
  const [filters, setFilters] = useState<Filters>(emptyStatsFilters)
  const [comparison, setComparison] = useState<TeamStatistics | null>(null)
  const [matches, setMatches] = useState<Match[]>([])
  const [showTotals, setShowTotals] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState<number | null>(() => Number(params.get('match_id')) || null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [bootVersion, setBootVersion] = useState(0)
  useEffect(() => {
    if (!allowed) return
    const controller = new AbortController()
    setLoading(true); setError(null)
    Promise.all([request<MatchOptions>('/matches/options', { signal: controller.signal }), request<Competition[]>('/competitions', { signal: controller.signal })])
      .then(([o, c]) => {
        if (controller.signal.aborted) return
        const teams = o.teams.filter(team => user?.role === 'admin' || team.coach_id === user?.id)
        setOptions(o); setCompetitions(c); setTeamId(String(teams.find(t => t.id === Number(params.get('team_id')))?.id ?? teams[0]?.id ?? ''))
        if (!teams.length) setLoading(false)
      }).catch((cause: unknown) => { if (!controller.signal.aborted) { setError(errorText(cause)); setLoading(false) } })
    return () => controller.abort()
  }, [request, allowed, user?.id, user?.role, params, bootVersion])
  useEffect(() => {
    if (!teamId || !allowed) return
    const controller = new AbortController()
    setLoading(true); setError(null); setComparison(null); setMatches([])
    async function load() {
      try {
        const summary = await request<TeamStatistics>(`/teams/${teamId}/stats${statisticsQuery(filters)}`, { signal: controller.signal })
        const all: Match[] = []
        let page: MatchPage
        do {
          page = await request<MatchPage>(`/matches?team_id=${teamId}&status=FINISHED&limit=200&offset=${all.length}`, { signal: controller.signal })
          all.push(...page.items)
        } while (page.items.length && all.length < page.total)
        if (!controller.signal.aborted) { setComparison(summary); setMatches(all) }
      } catch (cause) { if (!controller.signal.aborted) setError(errorText(cause)) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    void load()
    return () => controller.abort()
  }, [request, teamId, filters, version, allowed])
  if (!allowed) return <Navigate to={user ? dashboardPath[user.role] : '/login'} replace />
  const visibleMatches = matches.filter(m => (!filters.type || m.match_type === filters.type) && (!filters.season || m.season?.id === Number(filters.season)) && (!filters.competition || m.season?.competition_id === Number(filters.competition)))
  const teams = options?.teams.filter(team => user?.role === 'admin' || team.coach_id === user?.id) ?? []
  const format = (n: number | null) => n === null ? '—' : new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 2 }).format(n)
  return <main className="wb-page statistics-page">
    <PageHeading kicker={t("PLAYER PERFORMANCE")} title={t("Team statistics")} description={user?.role === 'coach' ? t("Record real participation after each match and compare your players' performance.") : t("Consult team and match statistics. Sporting records remain managed by each team's coach.")} />
    {error && <Notice kind="error">{t(error)} <button className="wb-button" onClick={() => options ? setVersion(v => v + 1) : setBootVersion(v => v + 1)}>{t("Try again")}</button></Notice>}
    <div className="statistics-filters"><label className="wb-field">{t("Team")}<select value={teamId} onChange={e => setTeamId(e.target.value)}>{teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label></div>
    {options && <StatisticsFilters value={filters} onChange={setFilters} options={options} competitions={competitions} />}
    {loading ? <EmptyState>{t("Loading statistics...")}</EmptyState> : !teamId ? <EmptyState>{t("No teams available.")}</EmptyState> : <div className="wb-stack">
      <section className="wb-card"><div className="wb-card-heading"><h2>{t("Player comparison")}</h2><label className="wb-field">{t("Display")}<select value={showTotals ? 'totals' : 'averages'} onChange={e => setShowTotals(e.target.value === 'totals')}><option value="averages">{t("Averages")}</option><option value="totals">{t("Totals")}</option></select></label></div>
        {comparison?.players.length ? <div className="statistics-table-wrap"><table className="statistics-table"><thead><tr><th>{t("Player")}</th><th>{t("Recorded games")}</th>{statMetrics.map(metric => <th key={metric}>{t(statLabels[metric])}</th>)}</tr></thead><tbody>{comparison.players.map(player => <tr key={player.player_id}><td><Link to={`/statistics/players/${player.player_id}?team_id=${teamId}`}>{player.name}</Link>{!player.is_current_member && <small>{t("Former player")}</small>}</td><td>{player.games}</td>{statMetrics.map(metric => <td key={metric}>{format((showTotals ? player.totals : player.averages)[metric])}</td>)}</tr>)}</tbody></table></div> : <EmptyState>{t("No players or recorded statistics for this team.")}</EmptyState>}
      </section>
      <section className="wb-card"><h2>{t("Finished matches")}</h2><p className="wb-muted">{t("Open a match to consult its records or enter statistics for actual participants.")}</p><div className="wb-stack">{[...visibleMatches].reverse().map(match => <button key={match.id} className="wb-roster-card" onClick={() => setSelectedMatch(match.id)}><span className="wb-team-card-text"><strong>{match.home_team.name} · {match.away_team.name}</strong><span>{formatDateTime(match.match_date)} · {match.home_score} : {match.away_score}</span></span><span aria-hidden="true">→</span></button>)}</div>{!visibleMatches.length && <EmptyState>{t("No finished matches for these filters.")}</EmptyState>}</section>
    </div>}
    {selectedMatch !== null && <DetailModal title={t("Match statistics")} onClose={() => setSelectedMatch(null)}><MatchStatsEditor matchId={selectedMatch} onSaved={() => setVersion(v => v + 1)} /></DetailModal>}
  </main>
}
