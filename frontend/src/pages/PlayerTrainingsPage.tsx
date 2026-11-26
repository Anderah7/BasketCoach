import { t, useLanguage } from '../i18n'
import { useEffect, useState } from 'react'
import { DetailModal } from '../components/DetailModal'
import { MediaGallery } from '../components/ProtectedMedia'
import { EmptyState, Notice, PageHeading, StatusPill } from '../components/WorkspaceUI'
import { useAuth } from '../contexts/AuthContext'
import { categoryLabel, errorText, formatDateTime } from '../services/format'
import type { PlayerTraining, PlayerTrainingDetail } from '../types/sports'

export function PlayerTrainingsPage() {
  useLanguage()
  const { request } = useAuth()
  const [trainings, setTrainings] = useState<PlayerTraining[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<PlayerTrainingDetail | null>(null)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [busyExercise, setBusyExercise] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    request<PlayerTraining[]>('/players/me/trainings', { signal: controller.signal }).then(setTrainings)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(errorText(cause)) })
    return () => controller.abort()
  }, [request])

  useEffect(() => {
    if (selectedId === null) { setDetail(null); return }
    setDetailError(null)
    const controller = new AbortController()
    request<PlayerTrainingDetail>(`/players/me/trainings/${selectedId}`, { signal: controller.signal }).then(setDetail)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setDetailError(errorText(cause)) })
    return () => controller.abort()
  }, [request, selectedId])

  async function updateProgress(exerciseId: number, completed: boolean) {
    if (!detail) return
    setBusyExercise(exerciseId); setError(null); setSuccess(null)
    try {
      await request(`/players/me/trainings/${detail.assignment_id}/exercises/${exerciseId}`, { method: 'PATCH', body: { completed } })
      const [updatedDetail, updatedTrainings] = await Promise.all([
        request<PlayerTrainingDetail>(`/players/me/trainings/${detail.assignment_id}`),
        request<PlayerTraining[]>('/players/me/trainings'),
      ])
      setDetail(updatedDetail); setTrainings(updatedTrainings)
      setSuccess(completed ? 'Exercise marked as completed.' : 'Exercise marked as incomplete.')
    } catch (cause) { setError(errorText(cause)) } finally { setBusyExercise(null) }
  }

  const done = detail?.exercises.filter((item) => item.completed).length ?? 0
  const total = detail?.exercises.length ?? 0

  return <main className="wb-page">
    <PageHeading kicker={t("MY SESSIONS")} title={t("Training")} description={t("Review your assignments and mark the exercises you have completed.")} />
    {error && <Notice kind="error">{t(error)}</Notice>}{success && <Notice kind="success">{t(success)}</Notice>}
    <section className="wb-card"><div className="wb-card-heading"><h2>{t("All my sessions")}</h2><span className="wb-pill">{trainings.length}</span></div>
      {trainings.length ? <ul className="wb-list">{trainings.map((item) => <li className="wb-list-row" key={item.assignment_id}>
        <div className="wb-list-main"><strong>{item.title}</strong><span>{item.team_name} · {formatDateTime(item.date)}</span><StatusPill status={item.status} /></div>
        <button className="wb-button" onClick={() => { setDetail(null); setDetailError(null); setSelectedId(item.assignment_id) }}>{t("View details")}</button>
      </li>)}</ul> : <EmptyState>{t("You have no assigned training sessions yet. They will appear here when your coach assigns one.")}</EmptyState>}
    </section>

    {selectedId !== null && <DetailModal title={detail?.title ?? t("Loading training session...")} onClose={() => setSelectedId(null)}>
      {detailError && <Notice kind="error">{t(detailError)}</Notice>}
      {error && <Notice kind="error">{t(error)}</Notice>}
      {success && <Notice kind="success">{t(success)}</Notice>}
      {!detail && !detailError && <Notice>{t("Loading session details...")}</Notice>}
      {detail && <>
        <div className="wb-modal-summary"><StatusPill status={detail.status} /><span className="wb-pill">{formatDateTime(detail.date)}</span><span className="wb-pill">{detail.duration}{t(" min")}</span></div>
        <p className="wb-modal-description">{detail.description || t("No description.")}</p>
        <MediaGallery assets={detail.media_assets} label={t("Session photos and videos")} />
        <div className="wb-modal-section"><div className="wb-split-action"><h3>{t("Your progress")}</h3><strong>{total ? Math.round(done / total * 100) : 0}%</strong></div>
          <span className="wb-muted">{done}{t(" of ")}{total}{t(" exercises completed")}</span><div className="wb-progress"><span style={{ width: `${total ? done / total * 100 : 0}%` }} /></div>
          {detail.status === 'CANCELLED' && <Notice>{t("This assignment is cancelled. Your earlier progress is kept, but can no longer be changed.")}</Notice>}
        </div>
        <section className="wb-modal-section"><h3>{t("Exercises in order")}</h3>
          {detail.exercises.map((item) => <div className="wb-modal-exercise" key={item.training_exercise_id}>
            <div className="wb-modal-exercise-head"><strong>{item.exercise_order}. {item.exercise.name}</strong><span className="wb-pill">{categoryLabel(item.exercise.category)}</span></div>
            <div className="wb-modal-metadata"><span className="wb-pill">{item.duration ?? '—'}{t(" min")}</span><span className="wb-pill">{item.sets ?? '—'}{t(" sets")}</span><span className="wb-pill">{item.repetitions ?? '—'}{t(" reps")}</span></div>
            <p>{item.exercise.description || t("No description.")}</p>
            <div className="wb-modal-metadata"><span className="wb-muted">{t("Difficulty: ")}{item.exercise.difficulty || t("Not set")}</span><span className="wb-muted">{t("Equipment: ")}{item.exercise.equipment || t("Not set")}</span></div>
            <MediaGallery assets={item.exercise.media_assets} label={t("Exercise photos and videos")} />
            <div className="wb-split-action"><span className="wb-muted">{item.completed_at ? t("Completed: {0}", { "0": formatDateTime(item.completed_at) }) : t("Pending")}</span>
              <label className="wb-checkbox"><input type="checkbox" checked={item.completed} disabled={detail.status === 'CANCELLED' || busyExercise !== null} onChange={(event) => void updateProgress(item.training_exercise_id, event.target.checked)} />{t("Completed")}</label>
            </div>
          </div>)}
        </section>
      </>}
    </DetailModal>}
  </main>
}
