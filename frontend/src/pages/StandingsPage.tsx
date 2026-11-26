import { t, useLanguage } from '../i18n'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { DetailModal } from '../components/DetailModal'
import { EmptyState, MetricCard, Notice, PageHeading } from '../components/WorkspaceUI'
import { useAuth } from '../contexts/AuthContext'
import { errorText, formatDateTime } from '../services/format'
import { matchStatusLabel } from '../services/matches'
import { pointDifference, seasonFixturesPath } from '../services/standings'
import type { Competition, Season } from '../types/competitions'
import type { Match, MatchPage, MatchTeam } from '../types/matches'
import type { SeasonStandings } from '../types/standings'
import './standings.css'
import './matches.css'

export function StandingsPage() {
  useLanguage()
  const { user, request } = useAuth()
  const [search] = useSearchParams()
  const requestedSeason = search.get('season_id')
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [seasons, setSeasons] = useState<Season[]>([])
  const [competitionId, setCompetitionId] = useState('')
  const [seasonId, setSeasonId] = useState('')
  const [data, setData] = useState<SeasonStandings | null>(null)
  const [booting, setBooting] = useState(true)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bootError, setBootError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [bootVersion, setBootVersion] = useState(0)
  const [selectedTeam, setSelectedTeam] = useState<MatchTeam | null>(null)
  const [fixtures, setFixtures] = useState<Match[]>([])
  const [fixturesLoading, setFixturesLoading] = useState(false)
  const [fixturesError, setFixturesError] = useState<string | null>(null)
  const [fixturesVersion, setFixturesVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setBooting(true); setBootError(null)
    Promise.all([
      request<Competition[]>('/competitions', { signal: controller.signal }),
      request<Season[]>('/seasons', { signal: controller.signal }),
    ]).then(([competitions, seasons]) => {
      if (controller.signal.aborted) return
      setCompetitions(competitions); setSeasons(seasons)
      const first = seasons.find(item => String(item.id) === requestedSeason) ?? seasons[0]
      setCompetitionId(String(first?.competition_id ?? competitions[0]?.id ?? ''))
      setSeasonId(String(first?.id ?? ''))
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setBootError(errorText(cause)) })
      .finally(() => { if (!controller.signal.aborted) setBooting(false) })
    return () => controller.abort()
  }, [request, requestedSeason, bootVersion])

  useEffect(() => {
    if (!seasonId || booting || bootError) { setData(null); return }
    const controller = new AbortController()
    setLoading(true); setError(null); setData(null)
    request<SeasonStandings>(`/seasons/${seasonId}/standings`, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result) })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(errorText(cause)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [request, seasonId, booting, bootError, version])

  useEffect(() => {
    if (!selectedTeam || !seasonId) return
    const controller = new AbortController()
    setFixturesLoading(true); setFixturesError(null); setFixtures([])
    async function load() {
      try {
        const items: Match[] = []
        let page: MatchPage
        do {
          page = await request<MatchPage>(seasonFixturesPath(Number(seasonId), selectedTeam!.id, items.length), { signal: controller.signal })
          items.push(...page.items)
        } while (page.items.length && items.length < page.total)
        if (!controller.signal.aborted) setFixtures(items)
      } catch (cause) { if (!controller.signal.aborted) setFixturesError(errorText(cause)) }
      finally { if (!controller.signal.aborted) setFixturesLoading(false) }
    }
    void load()
    return () => controller.abort()
  }, [request, seasonId, selectedTeam, fixturesVersion])

  async function recalculate() {
    if (!seasonId || busy) return
    setBusy(true); setError(null); setSuccess(null)
    try {
      await request<SeasonStandings>(`/seasons/${seasonId}/standings/recalculate`, { method: 'POST' })
      setSuccess('Standings rebuilt from official results.'); setVersion(value => value + 1)
    } catch (cause) { setError(errorText(cause)) } finally { setBusy(false) }
  }

  const visibleSeasons = seasons.filter(item => String(item.competition_id) === competitionId)
  const selectedSeason = seasons.find(item => String(item.id) === seasonId)

  return <main className="wb-page standings-page">
    <PageHeading kicker={t("THE SEASON SO FAR")} title={t("Standings")} description={t("Every official result. Every point. Follow the season as it unfolds.")}
      actions={user?.role === 'admin' && <button className="wb-button" disabled={busy || loading || booting || !seasonId} onClick={() => void recalculate()}>{busy ? t("Recalculating...") : t("Recalculate standings")}</button>} />
    {bootError && <Notice kind="error">{t(bootError)} <button className="wb-button wb-button-link" onClick={() => setBootVersion(value => value + 1)}>{t("Try again")}</button></Notice>}
    {error && <Notice kind="error">{t(error)} <button className="wb-button wb-button-link" onClick={() => setVersion(value => value + 1)}>{t("Try again")}</button></Notice>}
    {success && <Notice kind="success">{t(success)}</Notice>}
    {booting ? <Notice>{t("Loading competitions and seasons...")}</Notice> : !bootError && <>
      <section className="wb-card standings-filters">
        <label className="wb-field">{t("Competition")}<select value={competitionId} disabled={busy} onChange={event => {
          setCompetitionId(event.target.value)
          setSeasonId(String(seasons.find(item => String(item.competition_id) === event.target.value)?.id ?? ''))
          setSuccess(null)
        }}><option value="" disabled>{t("Choose a competition")}</option>{competitions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="wb-field">{t("Season")}<select value={seasonId} disabled={busy || !visibleSeasons.length} onChange={event => { setSeasonId(event.target.value); setSuccess(null) }}><option value="" disabled>{visibleSeasons.length ? t("Choose a season") : t("No seasons available")}</option>{visibleSeasons.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <button className="wb-button" disabled={loading || busy || !seasonId} onClick={() => setVersion(value => value + 1)}>{t("Refresh")}</button>
      </section>
      {!seasonId && <EmptyState>{competitions.length ? t("This competition has no seasons yet.") : t("No competitions are available yet.")}</EmptyState>}
      {loading && <Notice>{t("Loading standings...")}</Notice>}
      {data && !loading && <>
        <div className="standings-metrics"><MetricCard label={t("Teams")} value={data.items.length} note={t("Enrolled this season")} /><MetricCard label={t("Games played")} value={data.items.reduce((sum, item) => sum + item.played, 0) / 2} note={t("Valid official results")} /><MetricCard label={t("Season")} value={data.season_name} note={selectedSeason ? `${selectedSeason.start_date} — ${selectedSeason.end_date}` : undefined} /></div>
        {data.excluded_matches.length > 0 && <Notice kind="error"><strong>{data.excluded_matches.length}{t(" historical result(s) excluded.")}</strong>{t(" These standings are incomplete until an administrator corrects or cancels the invalid matches.")}<ul>{data.excluded_matches.map(item => <li key={item.match_id}>{t("Match #")}{item.match_id}: {t(item.reason)}</li>)}</ul></Notice>}
        <section className="wb-card standings-card"><div className="wb-card-heading"><h2>{data.season_name}</h2><span className="wb-pill">{t("Official matches only")}</span></div>
          {data.items.length ? <div className="standings-scroll"><table className="standings-table"><caption>{t("Season standings. Select a team to view its official fixtures and results.")}</caption><thead><tr><th scope="col">{t("Pos")}</th><th scope="col">{t("Team")}</th><th scope="col" title={t("Games played")}>{t("GP")}</th><th scope="col" title={t("Wins")}>{t("W")}</th><th scope="col" title={t("Losses")}>{t("L")}</th><th scope="col" title={t("Points for")}>{t("PF")}</th><th scope="col" title={t("Points against")}>{t("PA")}</th><th scope="col" title={t("Point difference")}>+/-</th></tr></thead><tbody>{data.items.map(item => <tr key={item.season_team_id} className={item.position === 1 ? "standings-leader" : undefined}><td><span className="standings-position">{item.position}</span></td><th scope="row"><button type="button" className="standings-team" title={t("View {0} fixtures", { "0": item.team.name })} onClick={() => setSelectedTeam(item.team)}>{item.team.name}<span aria-hidden="true">↗</span></button></th><td>{item.played}</td><td className="standings-wins">{item.wins}</td><td>{item.losses}</td><td>{item.points_for}</td><td>{item.points_against}</td><td className={item.point_difference > 0 ? "standings-positive" : undefined}>{pointDifference(item.point_difference)}</td></tr>)}</tbody></table></div> : <EmptyState>{t("No teams have been enrolled in this season.")}</EmptyState>}
          <p className="wb-muted standings-order">{t("Provisional order: ")}{t(data.ordering)}{t(" Competition-specific tie-break rules will be added later.")}</p>
        </section>
      </>}
    </>}
    {selectedTeam && <DetailModal title={t("{0} — official fixtures", { "0": selectedTeam.name })} onClose={() => setSelectedTeam(null)}>
      <p className="wb-muted">{selectedSeason?.name}{t(" · All dates in the season")}</p>
      {fixturesError && <Notice kind="error">{t(fixturesError)} <button className="wb-button wb-button-link" onClick={() => setFixturesVersion(value => value + 1)}>{t("Try again")}</button></Notice>}
      {fixturesLoading ? <Notice>{t("Loading fixtures...")}</Notice> : !fixturesError && (fixtures.length ? <ul className="wb-list">{fixtures.map(match => <li className="standings-fixture" key={match.id}><div><strong>{match.home_team.name}{t(" vs ")}{match.away_team.name}</strong><span>{formatDateTime(match.match_date)} · {match.location || t("Venue to be confirmed")}</span></div><span className={`match-status match-status-${match.status.toLowerCase()}`}>{t(matchStatusLabel[match.status])}</span><strong>{match.status === 'FINISHED' ? `${match.home_score} : ${match.away_score}` : match.status === 'CANCELLED' && match.home_score !== null ? t("{0} : {1} (excluded)", { "0": match.home_score, "1": match.away_score }) : '—'}</strong></li>)}</ul> : <EmptyState>{t("No official fixtures yet.")}</EmptyState>)}
    </DetailModal>}
  </main>
}
