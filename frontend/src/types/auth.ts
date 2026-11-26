export type UserRole = 'coach' | 'player' | 'fan' | 'admin'
export type PublicUserRole = Exclude<UserRole, 'admin'>

export interface AuthUser {
  id: number
  name: string
  username: string | null
  email: string
  role: UserRole
  is_active: boolean
  created_at: string
  avatar_media_id: number | null
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData extends LoginCredentials {
  name: string
  role: PublicUserRole
  username?: string | null
}

export interface TokenResponse {
  access_token: string
  token_type: 'bearer'
}

export const dashboardPath: Record<UserRole, string> = {
  admin: '/admin/dashboard',
  coach: '/coach/dashboard',
  player: '/player/dashboard',
  fan: '/fan/dashboard',
}
