import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getLocale, t, useLanguage } from '../i18n'
import { useAuth } from '../contexts/AuthContext'
import { errorText, formatDateTime } from '../services/format'
import { emptyStatsFilters, statLabels, statMetrics, statisticsQuery } from '../services/stats'
import { matchTypeLabel } from '../services/matches'
import type { Competition } from '../types/competitions'
import type { MatchOptions } from '../types/matches'
import type { PlayerStatistics, StatisticsFilters as Filters, StatsHistoryItem } from '../types/stats'
import { DetailModal } from './DetailModal'
import { StatisticsFilters } from './StatisticsFilters'
import { StatsTrendChart } from './StatsTrendChart'
import { EmptyState, MetricCard, Notice } from './WorkspaceUI'
import './statistics.css'

export function PlayerStatsPanel({ playerId, teamId }: { playerId?: number; teamId?: string }) {
  useLanguage()
  const { request } = useAuth()
  const [options, setOptions] = useState<MatchOptions | null>(null)
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [filters, setFilters] = useState<Filters>({ ...emptyStatsFilters, team: teamId ?? '' })
  const [data, setData] = useState<PlayerStatistics | null>(null)
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [detail, setDetail] = useState<StatsHistoryItem | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(null)
    Promise.all([request<MatchOptions>('/matches/options', { signal: controller.signal }), request<Competition[]>('/competitions', { signal: controller.signal })])
      .then(([o, c]) => { if (!controller.signal.aborted) { setOptions(o); setCompetitions(c) } })
      .catch((cause: unknown) => { if (!controller.signal.aborted) { setError(errorText(cause)); setLoading(false) } })
    return () => controller.abort()
  }, [request, version])
  useEffect(() => {
    if (!options) return
    const controller = new AbortController()
    setLoading(true); setError(null); setData(null)
    request<PlayerStatistics>(`${playerId === undefined ? '/players/me/stats' : `/players/${playerId}/stats`}${statisticsQuery(filters, offset)}`, { signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return
        if (offset > 0 && offset >= result.games) { setOffset(Math.max(0, Math.floor((result.games - 1) / 20) * 20)); return }
        setData(result)
      })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(errorText(cause)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [request, playerId, filters, offset, options])
  const number = (value: number | null) => value === null ? '—' : new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 2 }).format(value)
  return <section className="player-statistics wb-stack">
    <div className="wb-card-heading"><h2>{t("Sporting statistics")}{playerId !== undefined && data ? ` · ${data.name}` : ''}</h2><button className="wb-button" disabled={loading} onClick={() => setVersion(v => v + 1)}>{t("Refresh")}</button></div>
    {options && <StatisticsFilters value={filters} onChange={f => { setFilters(f); setOffset(0) }} options={options} competitions={competitions} showTeam />}
    {error && <Notice kind="error">{t(error)}</Notice>}
    {loading ? <EmptyState>{t("Loading statistics...")}</EmptyState> : data && (data.games === 0 ? <EmptyState>{t("No statistics have been recorded for this selection. Your coach records participation after a match finishes.")}</EmptyState> : <>
      <div className="stats-metrics"><MetricCard label={t("Recorded games")} value={data.games} note={t("Only matches with an explicit statistics record count.")} />{(['points', 'rebounds', 'assists', 'steals', 'blocks', 'minutes'] as const).map(metric => <MetricCard key={metric} label={t("{0} per game", { '0': t(statLabels[metric]) })} value={number(data.averages[metric])} note={t("Total: {0}", { '0': number(data.totals[metric]) })} />)}</div>
      <StatsTrendChart history={data.history} />
      <section className="wb-card"><h2>{t("Career totals for this selection")}</h2><p className="wb-muted">{t("Missing historical values are excluded from their average, rather than counted as zero.")}</p><div className="stats-totals-grid">{statMetrics.map(metric => <div key={metric}><span>{t(statLabels[metric])}</span><strong>{number(data.totals[metric])}</strong><small>{t("Average: {0}", { '0': number(data.averages[metric]) })}</small></div>)}</div></section>
      <section className="wb-card"><h2>{t("Recorded match history")}</h2><div className="statistics-table-wrap"><table className="statistics-table"><thead><tr><th>{t("Match")}</th><th>{t("Team")}</th><th>{t("Match type")}</th>{statMetrics.map(metric => <th key={metric}>{t(statLabels[metric])}</th>)}</tr></thead><tbody>{data.history.map(item => <tr key={item.stats.id}><td><button className="wb-button wb-button-link" onClick={() => setDetail(item)}>{formatDateTime(item.match.match_date)}</button><small>{item.match.home_team.name} · {item.match.away_team.name}</small></td><td>{item.team?.name ?? t("Historical team unknown")}</td><td>{t(matchTypeLabel[item.match.match_type])}</td>{statMetrics.map(metric => <td key={metric}>{number(item.stats[metric])}</td>)}</tr>)}</tbody></table></div>
        <div className="stats-pagination"><button className="wb-button" disabled={offset === 0} onClick={() => setOffset(o => Math.max(0, o - 20))}>{t("Previous")}</button><span className="wb-muted">{offset + 1}–{Math.min(offset + 20, data.games)} / {data.games}</span><button className="wb-button" disabled={offset + 20 >= data.games} onClick={() => setOffset(o => o + 20)}>{t("Next")}</button></div>
      </section>
    </>)}
    {detail && <DetailModal title={t("Match statistics")} onClose={() => setDetail(null)}><div className="wb-stack"><h3>{detail.match.home_team.name} · {detail.match.away_team.name}</h3><p>{formatDateTime(detail.match.match_date)} · {detail.match.home_score} : {detail.match.away_score}</p><p>{detail.team?.name ?? t("Historical team unknown")}</p><dl className="wb-profile-grid">{statMetrics.map(metric => <div key={metric}><dt>{t(statLabels[metric])}</dt><dd>{number(detail.stats[metric])}</dd></div>)}</dl><Link className="wb-button" to="/matches">{t("Matches & calendar")}</Link></div></DetailModal>}
  </section>
}
