import type { MatchSeason, MatchTeam } from './matches'

export interface Competition {
  id: number
  name: string
  category: string | null
  description: string | null
}

export interface Season extends MatchSeason {
  competition: Competition
  teams: MatchTeam[]
}
