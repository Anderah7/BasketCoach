import { t, useLanguage } from '../i18n'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../contexts/AuthContext'
import { useFriends } from '../contexts/FriendsContext'
import { errorText, positionLabel } from '../services/format'
import { publicRoleLabel, publicUserLabel } from '../services/social'
import type { PublicProfile } from '../types/social'
import { DetailModal } from './DetailModal'
import { FriendshipControls } from './FriendshipControls'
import { Avatar } from './ProtectedMedia'
import { Notice } from './WorkspaceUI'

export function PublicProfileModal({ userId, onClose }: { userId: number; onClose: () => void }) {
  useLanguage()
  const { request, user } = useAuth()
  const { feedback, error: connectionError, loading: connectionsLoading, data, refresh } = useFriends()
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const controller = useRef<AbortController | null>(null)
  const mounted = useRef(true)

  const load = useCallback(async () => {
    if (!mounted.current) return
    controller.current?.abort()
    const current = new AbortController()
    controller.current = current
    setLoading(true); setError(null)
    try {
      const result = await request<PublicProfile>(`/users/${userId}/public`, { signal: current.signal })
      if (!current.signal.aborted && mounted.current) setProfile(result)
    } catch (cause) {
      if (!current.signal.aborted && mounted.current) { setError(errorText(cause)); setProfile(null) }
    } finally {
      if (!current.signal.aborted && mounted.current) setLoading(false)
    }
  }, [request, userId])

  useEffect(() => {
    mounted.current = true
    void load()
    return () => { mounted.current = false; controller.current?.abort() }
  }, [load])

  const hasSportingDetails = profile && (profile.team !== null || profile.position !== null || profile.jersey_number !== null)
  const accountPath = user?.role === 'player' ? '/player/profile' : `/${user?.role}/account`
  return <DetailModal title={profile ? publicUserLabel(profile) : t("Public profile")} onClose={onClose}>
    {feedback && <Notice kind={feedback.kind}>{t(feedback.message)}</Notice>}
    {connectionError && <Notice kind="error">{t("Could not refresh your connection: ")}{t(connectionError)} <button className="wb-button wb-button-link" type="button" disabled={connectionsLoading} onClick={() => void refresh()}>{t("Try again")}</button></Notice>}
    {data === null && connectionsLoading && <Notice>{t("Checking your connection...")}</Notice>}
    {error && <><Notice kind="error">{t(error)}</Notice><div><button className="wb-button" type="button" onClick={() => void load()}>{t("Try again")}</button></div></>}
    {loading && <Notice>{t("Loading public profile...")}</Notice>}
    {profile && !loading && <>
      <div className="wb-player-identity"><Avatar id={profile.avatar_media_id} name={profile.username ?? "User"} className="profile-avatar" /><div><h3>{publicUserLabel(profile)}</h3><span className="wb-pill">{t(publicRoleLabel[profile.role])}</span>{!profile.username && <p>{t("This user has not set a public username yet.")}</p>}</div></div>
      <section className="wb-modal-section"><h3>{t("Connection")}</h3><FriendshipControls person={profile} currentRelationship={{ status: profile.friendship_status, requestId: profile.friend_request_id }} allowRemove onChanged={load} />
        {profile.friendship_status === 'SELF' && <div><Link className="wb-button" to={accountPath} onClick={onClose}>{t("Edit my profile")}</Link></div>}
      </section>
      <section className="wb-modal-section"><h3>{t("Public sporting details")}</h3>
        {hasSportingDetails ? <dl className="wb-profile-grid">
          {profile.team && <div><dt>{t("Team")}</dt><dd>{profile.team.name}{profile.team.category && <small className="social-team-category">{profile.team.category}</small>}</dd></div>}
          {profile.position !== null && <div><dt>{t("Position")}</dt><dd>{positionLabel(profile.position)}</dd></div>}
          {profile.jersey_number !== null && <div><dt>{t("Jersey number")}</dt><dd>{profile.jersey_number}</dd></div>}
        </dl> : <p className="wb-modal-description">{t("No sporting details have been shared publicly.")}</p>}
      </section>
    </>}
  </DetailModal>
}
