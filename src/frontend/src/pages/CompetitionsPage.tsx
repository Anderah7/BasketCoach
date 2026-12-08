import { t, useLanguage } from '../i18n'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { DetailModal } from '../components/DetailModal'
import { EmptyState, Notice, PageHeading } from '../components/WorkspaceUI'
import { useAuth } from '../contexts/AuthContext'
import { errorText } from '../services/format'
import type { Competition, Season } from '../types/competitions'
import type { MatchOptions, MatchTeam } from '../types/matches'
import './competitions.css'

type Modal = { mode: 'competition'; item?: Competition } | { mode: 'season'; item?: Season } | { mode: 'enrollment'; item: Season }

export function CompetitionsPage() {
  useLanguage()
  const { user, request } = useAuth()
  const admin = user?.role === 'admin'
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [seasons, setSeasons] = useState<Season[]>([])
  const [teams, setTeams] = useState<MatchTeam[]>([])
  const [competitionId, setCompetitionId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)
  const [modal, setModal] = useState<Modal | null>(null)
  const [competitionDraft, setCompetitionDraft] = useState({ name: '', category: '', description: '' })
  const [seasonDraft, setSeasonDraft] = useState({ name: '', competition: '', start: '', end: '' })
  const [teamIds, setTeamIds] = useState<number[]>([])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(null)
    Promise.all([
      request<Competition[]>('/competitions', { signal: controller.signal }),
      request<Season[]>('/seasons', { signal: controller.signal }),
      admin ? request<MatchOptions>('/matches/options', { signal: controller.signal }) : Promise.resolve(null),
    ]).then(([competitions, seasons, options]) => {
      if (controller.signal.aborted) return
      setCompetitions(competitions); setSeasons(seasons); setTeams(options?.teams ?? [])
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setError(errorText(cause)) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [request, admin, version])

  function close() { if (!busy) { setModal(null); setModalError(null) } }

  function editCompetition(item?: Competition) {
    setCompetitionDraft({ name: item?.name ?? '', category: item?.category ?? '', description: item?.description ?? '' })
    setModalError(null); setModal({ mode: 'competition', item })
  }

  function editSeason(item?: Season) {
    setSeasonDraft({ name: item?.name ?? '', competition: String(item?.competition_id ?? competitionId),
      start: item?.start_date ?? '', end: item?.end_date ?? '' })
    setModalError(null); setModal({ mode: 'season', item })
  }

  async function saveCompetition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (modal?.mode !== 'competition') return
    setBusy(true); setModalError(null)
    try {
      await request<Competition>(modal.item ? `/competitions/${modal.item.id}` : '/competitions', {
        method: modal.item ? 'PATCH' : 'POST', body: {
          name: competitionDraft.name.trim(), category: competitionDraft.category.trim() || null,
          description: competitionDraft.description.trim() || null,
        },
      })
      setModal(null); setSuccess('Competition saved.'); setVersion(value => value + 1)
    } catch (cause) { setModalError(errorText(cause)) } finally { setBusy(false) }
  }

  async function saveSeason(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (modal?.mode !== 'season') return
    if (seasonDraft.start > seasonDraft.end) { setModalError('The start date must not follow the end date.'); return }
    setBusy(true); setModalError(null)
    try {
      const fields = { name: seasonDraft.name.trim(), start_date: seasonDraft.start, end_date: seasonDraft.end }
      await request<Season>(modal.item ? `/seasons/${modal.item.id}` : '/seasons', {
        method: modal.item ? 'PATCH' : 'POST', body: modal.item ? fields : { ...fields, competition_id: Number(seasonDraft.competition) },
      })
      setModal(null); setSuccess('Season saved.'); setVersion(value => value + 1)
    } catch (cause) { setModalError(errorText(cause)) } finally { setBusy(false) }
  }

  async function removeCompetition(item: Competition) {
    if (!window.confirm(t("Delete {0}? Competitions that contain seasons cannot be deleted.", { "0": item.name }))) return
    setBusy(true); setError(null)
    try {
      await request<void>(`/competitions/${item.id}`, { method: 'DELETE' })
      if (competitionId === String(item.id)) setCompetitionId('')
      setSuccess('Competition deleted.'); setVersion(value => value + 1)
    } catch (cause) { setError(errorText(cause)) } finally { setBusy(false) }
  }

  async function openSeason(item: Season) {
    setModal({ mode: 'enrollment', item }); setTeamIds([]); setModalError(null); setBusy(true)
    try {
      const current = await request<Season>(`/seasons/${item.id}`)
      setModal({ mode: 'enrollment', item: current })
    } catch (cause) { setModalError(errorText(cause)) } finally { setBusy(false) }
  }

  async function enroll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (modal?.mode !== 'enrollment' || !teamIds.length) return
    setBusy(true); setModalError(null)
    try {
      const current = await request<Season>(`/seasons/${modal.item.id}/teams`, { method: 'POST', body: { team_ids: teamIds } })
      setModal({ mode: 'enrollment', item: current }); setTeamIds([]); setVersion(value => value + 1)
    } catch (cause) { setModalError(errorText(cause)) } finally { setBusy(false) }
  }

  async function removeTeam(team: MatchTeam) {
    if (modal?.mode !== 'enrollment' || !window.confirm(t("Remove {0} from this season? Enrollment with matches or standings must be kept.", { "0": team.name }))) return
    setBusy(true); setModalError(null)
    try {
      await request<void>(`/seasons/${modal.item.id}/teams/${team.id}`, { method: 'DELETE' })
      setModal({ mode: 'enrollment', item: { ...modal.item, teams: modal.item.teams.filter(item => item.id !== team.id) } })
      setVersion(value => value + 1)
    } catch (cause) { setModalError(errorText(cause)) } finally { setBusy(false) }
  }

  const visibleSeasons = seasons.filter(item => !competitionId || String(item.competition_id) === competitionId)
  const availableTeams = modal?.mode === 'enrollment' ? teams.filter(team => !modal.item.teams.some(item => item.id === team.id)) : []

  return <main className="wb-page competitions-page">
    <PageHeading kicker={admin ? t("ADMINISTRATION") : t("THE LEAGUE")} title={t("Competitions & seasons")} description={admin ? t("Keep competitions, season dates and team enrollment organised.") : t("Explore competitions, their seasons and participating teams.")}
      actions={admin && <><button className="wb-button" disabled={busy || loading} onClick={() => editCompetition()}>{t("+ Competition")}</button><button className="wb-button wb-button-primary" disabled={busy || loading || !competitions.length} onClick={() => editSeason()}>{t("+ Season")}</button></>} />
    {error && <Notice kind="error">{t(error)}</Notice>}{success && <Notice kind="success">{t(success)}</Notice>}
    <div className="wb-card-heading"><label className="wb-field">{t("Competition")}<select value={competitionId} onChange={event => setCompetitionId(event.target.value)}><option value="">{t("All competitions")}</option>{competitions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><button className="wb-button" disabled={loading || busy} onClick={() => setVersion(value => value + 1)}>{t("Refresh")}</button></div>
    {loading ? <Notice>{t("Loading competitions...")}</Notice> : <div className="wb-grid competitions-grid">
      <section className="wb-card"><div className="wb-card-heading"><h2>{t("Competitions")}</h2></div>{competitions.length ? <div className="competitions-stack">{competitions.filter(item => !competitionId || String(item.id) === competitionId).map(item => <article className="competition-card" key={item.id}><h3>{item.name}</h3><span className="wb-pill">{item.category || t("Open category")}</span>{item.description && <p className="competition-description">{item.description}</p>}<div className="wb-inline-actions"><button className="wb-button" onClick={() => setCompetitionId(String(item.id))}>{t("View seasons")}</button>{admin && <><button className="wb-button" disabled={busy} onClick={() => editCompetition(item)}>{t("Edit")}</button><button className="wb-button wb-button-danger" disabled={busy} onClick={() => void removeCompetition(item)}>{t("Delete")}</button></>}</div></article>)}</div> : <EmptyState>{t("No competitions yet.")}</EmptyState>}</section>
      <section className="wb-card"><div className="wb-card-heading"><h2>{t("Seasons")}</h2><span className="wb-pill">{visibleSeasons.length}</span></div>{visibleSeasons.length ? <div className="competitions-stack">{visibleSeasons.map(item => <article className="competition-card" key={item.id}><p className="wb-kicker">{item.competition.name}</p><h3>{item.name}</h3><p className="wb-muted">{item.start_date} — {item.end_date}</p><p className="wb-muted">{item.teams.length}{t(" teams enrolled")}</p><div className="wb-inline-actions"><Link className="wb-button" to={`/standings?season_id=${item.id}`}>{t("Standings")}</Link><button className="wb-button" disabled={busy} onClick={() => void openSeason(item)}>{admin ? t("Manage teams") : t("View teams")}</button>{admin && <button className="wb-button" disabled={busy} onClick={() => editSeason(item)}>{t("Edit season")}</button>}</div></article>)}</div> : <EmptyState>{t("No seasons in this selection.")}</EmptyState>}</section>
    </div>}
    {modal && <DetailModal title={modal.mode === 'competition' ? modal.item ? t("Edit competition") : t("New competition") : modal.mode === 'season' ? modal.item ? t("Edit season") : t("New season") : modal.item.name} onClose={close}>
      {modalError && <Notice kind="error">{t(modalError)}</Notice>}
      {modal.mode === 'competition' ? <form className="wb-form" onSubmit={saveCompetition}><label className="wb-field">{t("Name")}<input required value={competitionDraft.name} maxLength={150} disabled={busy} onChange={event => setCompetitionDraft({ ...competitionDraft, name: event.target.value })} /></label><label className="wb-field">{t("Category")}<input value={competitionDraft.category} maxLength={60} disabled={busy} onChange={event => setCompetitionDraft({ ...competitionDraft, category: event.target.value })} /></label><label className="wb-field">{t("Description")}<textarea value={competitionDraft.description} disabled={busy} onChange={event => setCompetitionDraft({ ...competitionDraft, description: event.target.value })} /></label><button className="wb-button wb-button-primary" disabled={busy}>{busy ? t("Saving...") : t("Save competition")}</button></form> : modal.mode === 'season' ? <form className="wb-form" onSubmit={saveSeason}><label className="wb-field">{t("Competition")}<select required value={seasonDraft.competition} disabled={busy || Boolean(modal.item)} onChange={event => setSeasonDraft({ ...seasonDraft, competition: event.target.value })}><option value="">{t("Choose a competition")}</option>{competitions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="wb-field">{t("Season name")}<input required value={seasonDraft.name} maxLength={60} disabled={busy} onChange={event => setSeasonDraft({ ...seasonDraft, name: event.target.value })} /></label><div className="wb-form-grid"><label className="wb-field">{t("Start date")}<input type="date" required value={seasonDraft.start} disabled={busy} max={seasonDraft.end || undefined} onChange={event => setSeasonDraft({ ...seasonDraft, start: event.target.value })} /></label><label className="wb-field">{t("End date")}<input type="date" required value={seasonDraft.end} disabled={busy} min={seasonDraft.start || undefined} onChange={event => setSeasonDraft({ ...seasonDraft, end: event.target.value })} /></label></div><p className="wb-muted">{t("Existing matches must stay within the season dates. The competition cannot be changed after creation.")}</p><button className="wb-button wb-button-primary" disabled={busy}>{busy ? t("Saving...") : t("Save season")}</button></form> : <div className="wb-stack"><p className="wb-muted">{modal.item.competition.name} · {modal.item.start_date} — {modal.item.end_date}</p><h3>{t("Enrolled teams")}</h3>{modal.item.teams.length ? <ul className="wb-list">{modal.item.teams.map(team => <li className="wb-list-row" key={team.id}><span className="wb-list-main"><strong>{team.name}</strong><span>{team.category || t("Open category")}</span></span>{admin && <button className="wb-button wb-button-danger" disabled={busy} onClick={() => void removeTeam(team)}>{t("Remove")}</button>}</li>)}</ul> : <EmptyState>{t("No teams enrolled yet.")}</EmptyState>}
            {admin && <form className="wb-form" onSubmit={enroll}><h3>{t("Enroll existing teams")}</h3>{availableTeams.length ? <fieldset className="competition-team-picker" disabled={busy}><legend>{t("Select teams")}</legend>{availableTeams.map(team => <label key={team.id}><input type="checkbox" checked={teamIds.includes(team.id)} onChange={event => setTeamIds(ids => event.target.checked ? [...ids, team.id] : ids.filter(id => id !== team.id))} /><span>{team.name}</span></label>)}</fieldset> : <Notice>{t("All available teams are already enrolled.")}</Notice>}<button className="wb-button wb-button-primary" disabled={busy || !teamIds.length}>{busy ? t("Saving...") : t("Enroll selected{0}", { "0": teamIds.length ? ` (${teamIds.length})` : '' })}</button><p className="wb-muted">{t("Teams linked to matches or standings cannot be removed. Existing history is kept.")}</p></form>}
          </div>}
    </DetailModal>}
  </main>
}
