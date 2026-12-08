import type { Match, MatchTeam, MatchType } from './matches'

export type StatMetric = 'points' | 'rebounds' | 'assists' | 'steals' | 'blocks' | 'turnovers' | 'fouls' | 'minutes'
export type StatValues = Record<StatMetric, number | null>
export interface StatsSummary {
  player_id: number
  name: string
  avatar_media_id: number | null
  is_current_member: boolean | null
  games: number
  totals: StatValues
  averages: StatValues
  recorded: Record<StatMetric, number>
}
export interface StatsRecord extends StatValues { id: number; player_id: number; team_id: number | null }
export interface StatsHistoryItem { match: Match; team: MatchTeam | null; stats: StatsRecord }
export interface PlayerStatistics extends StatsSummary { history: StatsHistoryItem[]; limit: number; offset: number }
export interface TeamStatistics { team: MatchTeam; players: StatsSummary[] }
export interface MatchStatsPlayer {
  player_id: number; name: string; position: string | null; avatar_media_id: number | null
  is_current_member: boolean; is_starter: boolean; can_edit: boolean; stats: StatsRecord | null
}
export interface MatchTeamStatistics {
  team: MatchTeam; players: MatchStatsPlayer[]; recorded_points: number; official_score: number | null; score_warning: boolean
}
export interface MatchStatistics { match: Match; teams: MatchTeamStatistics[]; unattributed_players: MatchStatsPlayer[] }
export interface StatisticsFilters { season: string; competition: string; team: string; type: MatchType | '' }
export interface StatsDraft { player_id: number; selected: boolean; values: Record<StatMetric, string> }
