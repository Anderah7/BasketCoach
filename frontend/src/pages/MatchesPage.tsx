import { getLocale } from '../i18n/core'
import { t, useLanguage } from '../i18n'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { DetailModal } from '../components/DetailModal'
import { EmptyState, MetricCard, Notice, PageHeading } from '../components/WorkspaceUI'
import { useAuth } from '../contexts/AuthContext'
import { errorText, formatDateTime, toLocalDateTime } from '../services/format'
import { calendarDays, localDayKey, matchesPath, matchStatusLabel, matchTypeLabel } from '../services/matches'
import type { Match, MatchInput, MatchOptions, MatchPage, MatchStatus, MatchType } from '../types/matches'
import type { Competition } from '../types/competitions'
import type { PlayerProfile } from '../types/sports'
import './matches.css'

type Modal = { mode: 'create' } | { mode: 'detail' | 'edit' | 'result' | 'cancel'; match: Match }
interface Draft { home: string; away: string; date: string; location: string; season: string; type: MatchType; competition: string }

function Status({ value }: { value: MatchStatus }) {
  useLanguage()
  return <span className={`match-status match-status-${value.toLowerCase()}`}>{t(matchStatusLabel[value])}</span>
}

function Score({ match }: { match: Match }) {
  useLanguage()
  return <span className="match-score">{match.status === 'FINISHED' ? `${match.home_score} : ${match.away_score}` : t("vs")}</span>
}

export function MatchesPage() {
  useLanguage()
  const { user, request } = useAuth()
  const isCoach = user?.role === 'coach'
  const isAdmin = user?.role === 'admin'
  const isPlayer = user?.role === 'player'
  const [options, setOptions] = useState<MatchOptions | null>(null)
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [teamId, setTeamId] = useState('')
  const [seasonId, setSeasonId] = useState('')
  const [status, setStatus] = useState<MatchStatus | ''>('')
  const [matchType, setMatchType] = useState<MatchType | ''>('')
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [view, setView] = useState<'calendar' | 'agenda'>('calendar')
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [bootVersion, setBootVersion] = useState(0)
  const [modal, setModal] = useState<Modal | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Draft>({ home: '', away: '', date: '', location: '', season: '', type: 'FRIENDLY', competition: '' })
  const [scores, setScores] = useState({ home: '', away: '' })
  const detailRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setOptions(null); setBootError(null)
    Promise.all([
      request<MatchOptions>('/matches/options', { signal: controller.signal }),
      isPlayer ? request<PlayerProfile>('/players/me', { signal: controller.signal }) : Promise.resolve(null),
      isAdmin ? request<Competition[]>('/competitions', { signal: controller.signal }) : Promise.resolve([]),
    ]).then(([data, profile, competitions]) => {
      if (controller.signal.aborted) return
      const firstOwn = data.teams.find(team => team.coach_id === user?.id)
      setTeamId(isPlayer ? String(profile?.team_id ?? '') : isCoach ? String(firstOwn?.id ?? '') : '')
      setOptions(data)
      setCompetitions(competitions)
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setBootError(errorText(cause)) })
    return () => controller.abort()
  }, [request, user?.id, isCoach, isAdmin, isPlayer, bootVersion])

  const hasTeam = !(isCoach || isPlayer) || Boolean(teamId)
  useEffect(() => {
    if (!options || !hasTeam) { setMatches([]); return }
    const controller = new AbortController()
    setLoading(true); setError(null); setMatches([])
    async function load() {
      try {
        const items: Match[] = []
        let page: MatchPage
        do {
          page = await request<MatchPage>(matchesPath(month, teamId, seasonId, status, items.length, matchType), { signal: controller.signal })
          items.push(...page.items)
        } while (page.items.length && items.length < page.total)
        if (!controller.signal.aborted) setMatches(items)
      } catch (cause) { if (!controller.signal.aborted) setError(errorText(cause)) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    void load()
    return () => controller.abort()
  }, [request, options, hasTeam, month, teamId, seasonId, status, matchType, version])

  useEffect(() => () => detailRequest.current?.abort(), [])

  const visibleTeams = options?.teams.filter(team => !isCoach || team.coach_id === user?.id) ?? []
  const days = calendarDays(month)
  const today = localDayKey(new Date())
  const byDay = new Map<string, Match[]>()
  for (const match of matches) {
    const key = localDayKey(new Date(match.match_date))
    byDay.set(key, [...(byDay.get(key) ?? []), match])
  }

  function closeModal() {
    if (busy) return
    detailRequest.current?.abort()
    setDetailLoading(false); setModal(null); setModalError(null)
  }

  async function openMatch(match: Match) {
    detailRequest.current?.abort()
    const controller = new AbortController()
    detailRequest.current = controller
    setModal({ mode: 'detail', match }); setModalError(null); setDetailLoading(true)
    try {
      const current = await request<Match>(`/matches/${match.id}`, { signal: controller.signal })
      if (!controller.signal.aborted) setModal({ mode: 'detail', match: current })
    } catch (cause) { if (!controller.signal.aborted) setModalError(errorText(cause)) }
    finally { if (!controller.signal.aborted) setDetailLoading(false) }
  }

  function create() {
    setDraft({ home: teamId, away: '', date: toLocalDateTime(new Date(month.getFullYear(), month.getMonth(), month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth() ? new Date().getDate() : 1, 18).toISOString()), location: '', season: '', type: 'FRIENDLY', competition: '' })
    setModalError(null); setModal({ mode: 'create' })
  }

  function edit(match: Match) {
    setDraft({ home: String(match.home_team.id), away: String(match.away_team.id),
      date: toLocalDateTime(match.match_date), location: match.location ?? '', season: String(match.season?.id ?? ''), type: match.match_type, competition: String(match.season?.competition_id ?? '') })
    setModalError(null); setModal({ mode: 'edit', match })
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!modal || (modal.mode !== 'create' && modal.mode !== 'edit')) return
    setModalError(null)
    if (draft.home === draft.away) { setModalError('A team cannot play against itself.'); return }
    const input: MatchInput = { home_team_id: Number(draft.home), away_team_id: Number(draft.away),
      match_date: new Date(draft.date).toISOString(), location: draft.location.trim() || null,
      season_id: draft.type === 'OFFICIAL' ? Number(draft.season) : null, match_type: draft.type }
    if (isCoach && !options?.teams.some(team => [input.home_team_id, input.away_team_id].includes(team.id) && team.coach_id === user?.id)) {
      setModalError('Choose at least one team that you coach.'); return
    }
    setBusy(true)
    try {
      const current = await request<Match>(modal.mode === 'create' ? '/matches' : `/matches/${modal.match.id}`, {
        method: modal.mode === 'create' ? 'POST' : 'PATCH',
        body: modal.mode === 'create' ? input : { match_date: input.match_date, location: input.location, season_id: input.season_id },
      })
      setModal({ mode: 'detail', match: current }); setSuccess(modal.mode === 'create' ? 'Match created.' : 'Match updated.')
      const date = new Date(current.match_date)
      setMonth(new Date(date.getFullYear(), date.getMonth(), 1)); setSeasonId(''); setStatus(''); setMatchType('')
      if (isCoach && ![current.home_team.id, current.away_team.id].includes(Number(teamId))) {
        setTeamId(String(current.home_team.coach_id === user?.id ? current.home_team.id : current.away_team.id))
      }
      setVersion(value => value + 1)
    } catch (cause) { setModalError(errorText(cause)); setVersion(value => value + 1) }
    finally { setBusy(false) }
  }

  async function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!modal || modal.mode !== 'result') return
    if (Number(scores.home) === Number(scores.away)) {
      setModalError('Finished basketball matches cannot end in a draw.'); return
    }
    await transition(modal.match, 'result', { home_score: Number(scores.home), away_score: Number(scores.away) })
  }

  async function transition(match: Match, action: 'result' | 'cancel', body?: unknown) {
    setBusy(true); setModalError(null)
    try {
      const current = await request<Match>(`/matches/${match.id}/${action}`, { method: 'PATCH', body })
      setModal({ mode: 'detail', match: current }); setSuccess(action === 'result' ? 'Result recorded.' : 'Match cancelled.')
      setVersion(value => value + 1)
    } catch (cause) { setModalError(errorText(cause)); setVersion(value => value + 1) }
    finally { setBusy(false) }
  }

  const selected = modal && 'match' in modal ? modal.match : null
  const editing = modal?.mode === 'create' || modal?.mode === 'edit'
  const seasonOptions = options?.seasons.filter(season =>
    String(season.competition_id) === draft.competition && season.team_ids.includes(Number(draft.home)) && season.team_ids.includes(Number(draft.away))) ?? []

  return <main className="wb-page matches-page">
    <PageHeading kicker={t("GAME DAY")} title={t("Matches & calendar")} description={isCoach ? t("Plan the next tip-off. Keep every fixture and result in one place.") : isPlayer ? t("Your team’s fixtures, game days and final scores.") : t("Follow the teams, find the next game and catch up on results.")}
      actions={(isCoach || isAdmin) && <button className="wb-button wb-button-primary" onClick={create} disabled={!options || !hasTeam || options.teams.length < 2}>+ {isCoach ? t("New friendly") : t("New match")}</button>} />
    {bootError && <Notice kind="error">{t(bootError)} <button className="wb-button wb-button-link" onClick={() => setBootVersion(value => value + 1)}>{t("Try again")}</button></Notice>}
    {success && <Notice kind="success">{t(success)}</Notice>}
    {error && <Notice kind="error">{t(error)} <button className="wb-button wb-button-link" onClick={() => setVersion(value => value + 1)}>{t("Try again")}</button></Notice>}
    {isPlayer && <Link className="wb-button wb-button-primary" to="/player/matches">{t("Confirm match availability")}</Link>}
    {isCoach && <Link className="wb-button" to="/coach/lineups">{t("Team lineups")}</Link>}
    {!options && !bootError && <Notice>{t("Loading the calendar...")}</Notice>}
    {options && !hasTeam && <section className="wb-card"><EmptyState>{isCoach ? t("Create a team before scheduling your first match.") : t("Join a team to see its calendar.")} <Link className="wb-button" to={isCoach ? "/coach/teams" : "/player/team"}>{isCoach ? t("My teams") : t("My team")}</Link></EmptyState></section>}
    {options && hasTeam && <>
      <div className="matches-metrics">
        <MetricCard label={t("This month")} value={matches.length} note={t("Matches in your selection")} />
        <MetricCard label={t("Coming up")} value={matches.filter(match => match.status === 'SCHEDULED').length} note={t("Scheduled fixtures")} />
        <MetricCard label={t("Full time")} value={matches.filter(match => match.status === 'FINISHED').length} note={t("Results recorded")} />
      </div>
      <section className="wb-card matches-card" aria-busy={loading}>
        <div className="matches-filters">
          <label className="wb-field">{t("Team")}<select value={teamId} disabled={isPlayer} onChange={event => setTeamId(event.target.value)}>
            {!isCoach && !isPlayer && <option value="">{t("All teams")}</option>}
            {visibleTeams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
          </select></label>
          <label className="wb-field">{t("Season")}<select value={seasonId} onChange={event => setSeasonId(event.target.value)}><option value="">{t("All seasons & friendlies")}</option>{options.seasons.map(season => <option key={season.id} value={season.id}>{season.name}</option>)}</select></label>
          <label className="wb-field">{t("Status")}<select value={status} onChange={event => setStatus(event.target.value as MatchStatus | '')}><option value="">{t("All statuses")}</option>{Object.entries(matchStatusLabel).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></label>
          <label className="wb-field">{t("Match type")}<select value={matchType} onChange={event => setMatchType(event.target.value as MatchType | '')}><option value="">{t("All types")}</option><option value="OFFICIAL">{t("Official")}</option><option value="FRIENDLY">{t("Friendly")}</option></select></label>
        </div>
        <div className="matches-toolbar">
          <div className="matches-month"><button className="wb-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label={t("Previous month")}>‹</button><h2>{new Intl.DateTimeFormat(getLocale(), { month: 'long', year: 'numeric' }).format(month)}</h2><button className="wb-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label={t("Next month")}>›</button><button className="wb-button wb-button-link" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>{t("Today")}</button></div>
          <div className="matches-view"><button type="button" aria-pressed={view === 'calendar'} onClick={() => setView('calendar')}>{t("Calendar")}</button><button type="button" aria-pressed={view === 'agenda'} onClick={() => setView('agenda')}>{t("Agenda")}</button><button type="button" onClick={() => setVersion(value => value + 1)} disabled={loading}>{t("Refresh")}</button></div>
        </div>
        {loading ? <Notice>{t("Loading matches...")}</Notice> : view === 'calendar' ? <>
          <div className="matches-calendar-scroll"><div className="matches-calendar" aria-label={t("Monthly match calendar")}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <div className="matches-weekday" key={day}>{t(day)}</div>)}
            {days.map(day => {
              const key = localDayKey(day)
              const active = day.getMonth() === month.getMonth()
              return <div key={key} className={`matches-day${active ? '' : " matches-day-muted"}${key === today ? " matches-day-today" : ''}`}><time dateTime={key}>{day.getDate()}</time>{active && byDay.get(key)?.map(match => <button key={match.id} className={`matches-event matches-event-${match.status.toLowerCase()}`} onClick={() => void openMatch(match)} title={t("{0} vs {1}", { "0": match.home_team.name, "1": match.away_team.name })}><span>{new Intl.DateTimeFormat(getLocale(), { hour: '2-digit', minute: '2-digit' }).format(new Date(match.match_date))} · {t(matchStatusLabel[match.status])}</span><span className={`match-kind match-kind-${match.match_type.toLowerCase()}`}>{t(matchTypeLabel[match.match_type])}</span><strong>{match.home_team.name}</strong><small>{t("vs ")}{match.away_team.name}</small>{match.status === 'FINISHED' && <b>{match.home_score} : {match.away_score}</b>}</button>)}</div>
            })}
          </div></div>
          {!matches.length && <EmptyState>{t("No matches in this selection. Try another month or change your filters.")}</EmptyState>}
        </> : matches.length ? <ul className="matches-agenda">{matches.map(match => <li key={match.id}><button className="matches-agenda-row" onClick={() => void openMatch(match)}><span className="matches-agenda-date"><strong>{new Date(match.match_date).getDate()}</strong><span>{new Intl.DateTimeFormat(getLocale(), { month: 'short' }).format(new Date(match.match_date))}</span></span><span className="matches-agenda-content"><span className="matches-fixture"><strong>{match.home_team.name}</strong><Score match={match} /><strong>{match.away_team.name}</strong></span><span className="wb-muted">{formatDateTime(match.match_date)} · {match.location || t("Venue to be confirmed")}</span><span className="wb-muted">{t(matchTypeLabel[match.match_type])}{match.season ? ` | ${match.season.name}` : ''}</span></span><Status value={match.status} /><span className="wb-card-arrow" aria-hidden="true">↗</span></button></li>)}</ul> : <EmptyState>{t("No matches in this selection. Try another month or change your filters.")}</EmptyState>}
      </section>
      <p className="wb-muted matches-footnote">{t("Times are shown in your local timezone. Select a match to see all details.")}</p>
    </>}
    {modal && <DetailModal title={modal.mode === 'create' ? t("New match") : modal.mode === 'edit' ? t("Edit match") : modal.mode === 'result' ? t("Record result") : modal.mode === 'cancel' ? t("Cancel match") : t("Match details")} onClose={closeModal}>
      {modalError && <Notice kind="error">{t(modalError)}</Notice>}
      {detailLoading && <Notice>{t("Loading match details...")}</Notice>}
      {editing ? <form className="wb-form" onSubmit={save}>
        <label className="wb-field">{t("Match type")}<select value={draft.type} disabled={busy || modal.mode === 'edit'} onChange={event => setDraft({ ...draft, type: event.target.value as MatchType, season: '', competition: '' })}><option value="FRIENDLY">{t("Friendly")}</option>{isAdmin && <option value="OFFICIAL">{t("Official")}</option>}</select></label>
        <div className="wb-form-grid"><label className="wb-field">{t("Home team")}<select value={draft.home} required disabled={busy || modal.mode === 'edit'} onChange={event => setDraft({ ...draft, home: event.target.value, season: '' })}><option value="">{t("Choose a team")}</option>{options?.teams.map(team => <option key={team.id} value={team.id} disabled={String(team.id) === draft.away}>{team.name}</option>)}</select></label><label className="wb-field">{t("Away team")}<select value={draft.away} required disabled={busy || modal.mode === 'edit'} onChange={event => setDraft({ ...draft, away: event.target.value, season: '' })}><option value="">{t("Choose a team")}</option>{options?.teams.map(team => <option key={team.id} value={team.id} disabled={String(team.id) === draft.home}>{team.name}</option>)}</select></label></div>
        <div className="wb-form-grid"><label className="wb-field">{t("Date and time")}<input type="datetime-local" required value={draft.date} disabled={busy} onChange={event => setDraft({ ...draft, date: event.target.value })} /></label><label className="wb-field">{t("Venue (optional)")}<input value={draft.location} maxLength={150} disabled={busy} onChange={event => setDraft({ ...draft, location: event.target.value })} placeholder={t("Sports hall or court")} /></label></div>
        {draft.type === 'OFFICIAL' && <div className="wb-form-grid"><label className="wb-field">{t("Competition")}<select required value={draft.competition} disabled={busy} onChange={event => setDraft({ ...draft, competition: event.target.value, season: '' })}><option value="">{t("Choose a competition")}</option>{competitions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="wb-field">{t("Season")}<select required value={draft.season} disabled={busy || !draft.competition} onChange={event => setDraft({ ...draft, season: event.target.value })}><option value="">{t("Choose a season")}</option>{seasonOptions.map(season => <option key={season.id} value={season.id}>{season.name}</option>)}</select></label></div>}
        {draft.type === 'OFFICIAL' && !seasonOptions.length && <Notice>{t("Select a competition with a season that includes both chosen teams. Enroll teams under Competitions first.")}</Notice>}
        <p className="wb-muted">{isCoach ? t("Choose one of your teams. Only the creator and administrators can manage this friendly.") : t("Official fixtures require an existing competition and a season in which both teams are enrolled. Match type and creator cannot be changed after creation.")}</p>
        <div className="wb-form-actions"><button type="button" className="wb-button" disabled={busy} onClick={closeModal}>{t("Close")}</button><button className="wb-button wb-button-primary" disabled={busy}>{busy ? t("Saving...") : t("Save match")}</button></div>
      </form> : selected && <div className="wb-stack">
        <div className="match-detail-score"><div><span>{t("HOME")}</span><strong>{selected.home_team.name}</strong></div><Score match={selected} /><div><span>{t("AWAY")}</span><strong>{selected.away_team.name}</strong></div></div>
        {selected.season && <Link className="wb-button" to={`/standings?season_id=${selected.season.id}`}>{t("View season standings")}</Link>}
        <div className="wb-inline-actions">{[selected.home_team, selected.away_team].filter(team => isAdmin || (isCoach && team.coach_id === user?.id)).map(team => <Link key={team.id} className="wb-button" to={`/matches/${selected.id}/teams/${team.id}/lineup`}>{team.name} · {isAdmin ? t("View starters") : t("Starters & availability")}</Link>)}</div>
        {selected.status !== 'SCHEDULED' && <div className="wb-inline-actions">{[selected.home_team, selected.away_team].filter(team => isAdmin || (isCoach && team.coach_id === user?.id)).map(team => <Link key={team.id} className="wb-button" to={`/statistics?team_id=${team.id}&match_id=${selected.id}`}>{team.name} · {t("Match statistics")}</Link>)}</div>}
        <div className="match-detail-status"><Status value={selected.status} /><span className={`match-kind match-kind-${selected.match_type.toLowerCase()}`}>{t(matchTypeLabel[selected.match_type])}</span></div>
        <dl className="wb-profile-grid"><div><dt>{t("Date & time")}</dt><dd>{formatDateTime(selected.match_date)}</dd></div><div><dt>{t("Venue")}</dt><dd>{selected.location || t("To be confirmed")}</dd></div><div><dt>{t("Season")}</dt><dd>{selected.season?.name ?? t("Friendly")}</dd></div><div><dt>{t("Match")}</dt><dd>#{selected.id}</dd></div>{selected.status === 'CANCELLED' && selected.home_score !== null && <div><dt>{t("Recorded score (excluded)")}</dt><dd>{selected.home_score} : {selected.away_score}</dd></div>}</dl>
        {modal.mode === 'result' ? <form className="wb-form" onSubmit={finish}><Notice>{t("Recording a result finishes the match. You can correct it later. Official results update the season standings automatically.")}</Notice><div className="wb-form-grid"><label className="wb-field">{t("Home score")}<input type="number" min="0" max="2147483647" step="1" required value={scores.home} disabled={busy} onChange={event => setScores({ ...scores, home: event.target.value })} /></label><label className="wb-field">{t("Away score")}<input type="number" min="0" max="2147483647" step="1" required value={scores.away} disabled={busy} onChange={event => setScores({ ...scores, away: event.target.value })} /></label></div><div className="wb-form-actions"><button className="wb-button" type="button" disabled={busy} onClick={() => { setModalError(null); setModal({ mode: 'detail', match: selected }) }}>{t("Back")}</button><button className="wb-button wb-button-primary" disabled={busy}>{busy ? t("Saving...") : t("Confirm result")}</button></div></form> : modal.mode === 'cancel' ? <><Notice>{t("This match will stay in the calendar as cancelled. Its result will no longer count in the standings. Recorded scores are kept. You cannot undo this action.")}</Notice><div className="wb-inline-actions"><button className="wb-button" disabled={busy} onClick={() => { setModalError(null); setModal({ mode: 'detail', match: selected }) }}>{t("Keep match")}</button><button className="wb-button wb-button-danger" disabled={busy} onClick={() => void transition(selected, 'cancel')}>{busy ? t("Cancelling...") : t("Confirm cancellation")}</button></div></> : selected.can_manage && selected.status !== 'CANCELLED' && <><p className="wb-muted">{t("Administrators manage official fixtures. Coaches manage their own friendlies. Corrected or cancelled official results update the standings automatically.")}</p><div className="wb-inline-actions">{selected.status === 'SCHEDULED' && <button className="wb-button" disabled={detailLoading || Boolean(modalError)} onClick={() => edit(selected)}>{t("Edit match")}</button>}<button className="wb-button wb-button-primary" disabled={detailLoading || Boolean(modalError)} onClick={() => { setScores({ home: String(selected.home_score ?? ''), away: String(selected.away_score ?? '') }); setModalError(null); setModal({ mode: 'result', match: selected }) }}>{selected.status === 'FINISHED' ? t("Correct result") : t("Record result")}</button><button className="wb-button wb-button-danger" disabled={detailLoading || Boolean(modalError)} onClick={() => { setModalError(null); setModal({ mode: 'cancel', match: selected }) }}>{t("Cancel match")}</button></div></>}
      </div>}
    </DetailModal>}
  </main>
}
