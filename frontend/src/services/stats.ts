import type { MatchStatsPlayer, StatMetric, StatsDraft, StatsHistoryItem, StatisticsFilters } from '../types/stats'

export const statMetrics: readonly StatMetric[] = ['points', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers', 'fouls', 'minutes']
export const statLabels: Record<StatMetric, string> = {
  points: 'Points', rebounds: 'Rebounds', assists: 'Assists', steals: 'Steals', blocks: 'Blocks', turnovers: 'Turnovers', fouls: 'Personal fouls', minutes: 'Minutes',
}
export const emptyStatsFilters: StatisticsFilters = { season: '', competition: '', team: '', type: '' }
export function statisticsQuery(filters: StatisticsFilters, offset?: number) {
  const params = new URLSearchParams()
  if (filters.season) params.set('season_id', filters.season)
  if (filters.competition) params.set('competition_id', filters.competition)
  if (filters.team) params.set('team_id', filters.team)
  if (filters.type) params.set('match_type', filters.type)
  if (offset !== undefined) { params.set('limit', '20'); params.set('offset', String(offset)) }
  return params.size ? `?${params}` : ''
}
export function statsDraft(player: MatchStatsPlayer): StatsDraft {
  return { player_id: player.player_id, selected: player.stats !== null && player.can_edit,
    values: Object.fromEntries(statMetrics.map(metric => [metric, player.stats ? player.stats[metric]?.toString() ?? '' : '0'])) as Record<StatMetric, string> }
}
export function statsBatch(drafts: StatsDraft[]) {
  const players = drafts.filter(d => d.selected).map(draft => {
    const values = Object.fromEntries(statMetrics.map(metric => {
      const raw = draft.values[metric].trim()
      const number = Number(raw)
      if (!raw || !Number.isInteger(number) || number < 0 || number > (metric === 'minutes' ? 120 : 2147483647)) {
        throw new Error('Enter non-negative whole numbers. Minutes must be between 0 and 120.')
      }
      return [metric, number]
    }))
    return { player_id: draft.player_id, ...values }
  })
  if (!players.length || new Set(players.map(p => p.player_id)).size !== players.length) throw new Error('Select different players to save their statistics.')
  return { players }
}
export function trendPoints(history: StatsHistoryItem[], metric: StatMetric) {
  return [...history].reverse().flatMap(item => item.stats[metric] === null ? [] : [{ match_id: item.match.id, date: item.match.match_date, value: item.stats[metric] }])
}
