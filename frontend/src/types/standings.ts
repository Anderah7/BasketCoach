import type { MatchTeam } from './matches'

export interface Standing {
  season_team_id: number
  team: MatchTeam
  position: number
  played: number
  wins: number
  losses: number
  points_for: number
  points_against: number
  point_difference: number
}

export interface SeasonStandings {
  season_id: number
  season_name: string
  competition_id: number
  ordering: string
  items: Standing[]
  excluded_matches: { match_id: number; reason: string }[]
}
