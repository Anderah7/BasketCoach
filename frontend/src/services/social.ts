import type { PublicUser } from '../types/social'
import type { UserRole } from '../types/auth'
import { t } from '../i18n/core'

export function publicUserLabel(user: Pick<PublicUser, 'id' | 'username'>): string {
  return user.username ? `@${user.username}` : t('User #{0}', { 0: user.id })
}

export const publicRoleLabel: Record<UserRole, string> = {
  admin: 'Admin',
  coach: 'Coach', player: 'Player', fan: 'Fan',
}
