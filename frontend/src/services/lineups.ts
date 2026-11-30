import type { AvailabilityPlayer, AvailabilityStatus, CourtPlayer, CourtPosition } from '../types/lineups'

export const courtPositions: readonly CourtPosition[] = ['PG', 'SG', 'SF', 'PF', 'C']
export const courtPositionNames: Record<CourtPosition, string> = {
  PG: 'Point guard', SG: 'Shooting guard', SF: 'Small forward', PF: 'Power forward', C: 'Centre',
}
export const availabilityLabels: Record<AvailabilityStatus, string> = {
  PENDING: 'No response', AVAILABLE: 'Available', UNAVAILABLE: 'Unavailable', DOUBTFUL: 'Doubtful',
}
export const availabilityStates: readonly AvailabilityStatus[] = ['AVAILABLE', 'DOUBTFUL', 'UNAVAILABLE', 'PENDING']

export function lineupPayload(players: CourtPlayer[]) {
  return courtPositions.flatMap(court_position => {
    const player = players.find(p => p.court_position === court_position)
    return player ? [{ player_id: player.player_id, court_position }] : []
  })
}
export function completeLineup(players: CourtPlayer[]) {
  return players.length === 5 && new Set(players.map(p => p.player_id)).size === 5
    && courtPositions.every(slot => players.some(p => p.court_position === slot))
}
export function selectionKey(players: CourtPlayer[], name = '') {
  return JSON.stringify([name.trim(), lineupPayload(players)])
}
export function choosePlayer(players: CourtPlayer[], slot: CourtPosition, player: CourtPlayer): CourtPlayer[] {
  if (players.some(p => p.player_id === player.player_id && p.court_position !== slot)) return players
  return [...players.filter(p => p.court_position !== slot), { ...player, court_position: slot }]
}

export function selectionWarnings(players: CourtPlayer[], roster: AvailabilityPlayer[]) {
  const states = new Map(roster.map(p => [p.player_id, p.status]))
  return {
    unavailable: players.filter(p => states.get(p.player_id) === 'UNAVAILABLE'),
    doubtful: players.filter(p => states.get(p.player_id) === 'DOUBTFUL'),
  }
}
