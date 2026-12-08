import type { Match } from './matches'

export type CourtPosition = 'PG' | 'SG' | 'SF' | 'PF' | 'C'
export type AvailabilityStatus = 'PENDING' | 'AVAILABLE' | 'UNAVAILABLE' | 'DOUBTFUL'
export interface CourtPlayer {
  player_id: number
  name: string
  position: string | null
  avatar_media_id: number | null
  court_position: CourtPosition | null
}
export interface SavedLineup {
  id: number
  team_id: number
  name: string
  players: CourtPlayer[]
  is_complete: boolean
}
export interface MatchLineup {
  match_id: number
  team_id: number
  players: CourtPlayer[]
  is_complete: boolean
}
export interface AvailabilityPlayer {
  player_id: number
  name: string
  position: string | null
  avatar_media_id: number | null
  status: AvailabilityStatus
  comment: string | null
}
export interface TeamAvailability {
  team_id: number
  team_name: string
  counts: Record<AvailabilityStatus, number>
  players: AvailabilityPlayer[]
}
export interface PlayerMatch {
  match: Match
  team_id: number | null
  status: AvailabilityStatus
  comment: string | null
  can_respond: boolean
}
