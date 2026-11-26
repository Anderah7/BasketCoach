export function seasonFixturesPath(seasonId: number, teamId: number, offset = 0): string {
  const query = new URLSearchParams({ season_id: String(seasonId), team_id: String(teamId),
    match_type: 'OFFICIAL', limit: '200', offset: String(offset) })
  return `/matches?${query}`
}

export function pointDifference(value: number): string {
  return value > 0 ? `+${value}` : String(value)
}
