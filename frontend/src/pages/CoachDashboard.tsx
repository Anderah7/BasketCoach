import { t, useLanguage } from '../i18n'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { EmptyState, MetricCard, Notice, PageHeading } from '../components/WorkspaceUI'
import { useAuth } from '../contexts/AuthContext'
import { errorText, formatDateTime } from '../services/format'
import type { Exercise, Team, TeamPlayer, TrainingListItem } from '../types/sports'

export function CoachDashboard() {
  useLanguage()
  const { user, request } = useAuth()
  const [teams, setTeams] = useState<Team[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [selectedTeam, setSelectedTeam] = useState<number | null>(null)
  const [roster, setRoster] = useState<TeamPlayer[]>([])
  const [trainings, setTrainings] = useState<TrainingListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      request<Team[]>('/teams/me', { signal: controller.signal }),
      request<Exercise[]>('/exercises', { signal: controller.signal }),
    ]).then(([loadedTeams, loadedExercises]) => {
      setTeams(loadedTeams)
      setExercises(loadedExercises)
      setSelectedTeam(loadedTeams[0]?.id ?? null)
      setLoading(false)
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) { setError(errorText(cause)); setLoading(false) }
    })
    return () => controller.abort()
  }, [request])

  useEffect(() => {
    if (selectedTeam === null) { setRoster([]); setTrainings([]); return }
    const controller = new AbortController()
    Promise.all([
      request<TeamPlayer[]>(`/teams/${selectedTeam}/players`, { signal: controller.signal }),
      request<TrainingListItem[]>(`/trainings?team_id=${selectedTeam}`, { signal: controller.signal }),
    ]).then(([players, sessions]) => { setRoster(players); setTrainings(sessions) })
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(errorText(cause)) })
    return () => controller.abort()
  }, [request, selectedTeam])

  const selected = teams.find((team) => team.id === selectedTeam)
  const latest = [...trainings].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)

  return <main className="wb-page">
    <div className="wb-hero"><div><span className="wb-kicker">{t("COACH DASHBOARD")}</span><h1>{t("Hello, ")}{user?.name.split(' ')[0]}.</h1><p>{t("Your team, your sessions and your next decisions, all in one place.")}</p></div><span className="wb-hero-mark" aria-hidden="true">{t("BC")}</span></div>
    <PageHeading kicker={t("OVERVIEW")} title={t("Your season at a glance")} description={t("Live data from your exercise catalogue and selected team.")} actions={<Link className="wb-button wb-button-primary" to="/coach/teams">{t("Manage teams ↗")}</Link>} />
    {error && <Notice kind="error">{t(error)}</Notice>}
    {loading ? <Notice>{t("Loading your dashboard...")}</Notice> : <>
      {teams.length > 1 && <div className="wb-select-row"><label htmlFor="summary-team">{t("Team")}</label><select id="summary-team" className="wb-input" value={selectedTeam ?? ''} onChange={(event) => setSelectedTeam(Number(event.target.value))}>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></div>}
      <div className="wb-metrics">
        <MetricCard label={t("Teams")} value={teams.length} note={t("Managed by you")} />
        <MetricCard label={t("Players")} value={roster.length} note={selected?.name ?? t("Create a team")} />
        <MetricCard label={t("Exercises")} value={exercises.length} note={t("{0} private exercises of yours", { "0": exercises.filter((item) => item.created_by === user?.id && !item.is_public).length })} />
        <MetricCard label={t("Training sessions")} value={trainings.length} note={selected?.name ?? t("No team selected")} />
      </div>
      <div className="wb-grid">
        <section className="wb-card"><div className="wb-card-heading"><h2>{t("Recent sessions")}</h2><Link className="wb-button wb-button-link" to="/coach/trainings">{t("View all ↗")}</Link></div>
          {latest.length ? <ul className="wb-list">{latest.map((training) => <li className="wb-list-row" key={training.id}><div className="wb-list-main"><strong>{training.title}</strong><span>{formatDateTime(training.date)} · {training.duration}{t(" min")}</span></div><span className="wb-pill">{training.creation_mode === 'AI' ? t("AI") : t("Manual")}</span></li>)}</ul> : <EmptyState>{t("This team has no training sessions yet. Create one from the Training page.")}</EmptyState>}
        </section>
        <section className="wb-card"><div className="wb-card-heading"><h2>{t("Quick access")}</h2></div><div className="wb-stack">
          <Link className="wb-list-row" to="/coach/exercises"><span className="wb-list-main"><strong>{t("Exercise catalogue")}</strong><span>{t("Browse and create private exercises")}</span></span><span>↗</span></Link>
          <Link className="wb-list-row" to="/coach/trainings"><span className="wb-list-main"><strong>{t("Plan a session")}</strong><span>{t("Organise exercises and assignments")}</span></span><span>↗</span></Link>
          <Link className="wb-list-row" to="/coach/ai"><span className="wb-list-main"><strong>{t("AI assistant")}</strong><span>{t("Generate a proposal to review")}</span></span><span>↗</span></Link>
        </div></section>
      </div>
    </>}
  </main>
}
