import { t, useLanguage } from '../i18n'
import type { ReactNode } from 'react'
import { useFriends } from '../contexts/FriendsContext'
import { publicRoleLabel, publicUserLabel } from '../services/social'
import type { PublicUser } from '../types/social'
import { Avatar } from './ProtectedMedia'

export function PublicUserCard({ person, children, meta }: { person: PublicUser; children?: ReactNode; meta?: ReactNode }) {
  useLanguage()
  const { openProfile, busy } = useFriends()
  const label = publicUserLabel(person)
  return <article className="social-user-card">
    <button className="social-user-trigger" type="button" disabled={busy !== null} onClick={() => openProfile(person.id)} aria-label={t("Open public profile for {0}", { "0": label })}>
      <Avatar id={person.avatar_media_id} name={person.username ?? "User"} className="social-avatar" />
      <span className="social-user-identity"><strong>{label}</strong><span>{t(publicRoleLabel[person.role])}</span>{!person.username && <small>{t("Username not set")}</small>}</span>
      <span className="wb-card-arrow" aria-hidden="true">↗</span>
    </button>
    {meta && <div className="social-user-meta">{meta}</div>}
    {children && <div className="social-user-actions">{children}</div>}
  </article>
}
