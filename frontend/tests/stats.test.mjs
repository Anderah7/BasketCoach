import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { build } from 'vite'

const result = await build({ configFile: false, logLevel: 'silent', build: {
  write: false, minify: false, lib: { entry: resolve('src/services/stats.ts'), formats: ['es'] },
} })
const output = (Array.isArray(result) ? result[0] : result).output.find(item => item.type === 'chunk' && item.isEntry)
const { statsDraft, statsBatch, statisticsQuery, trendPoints } = await import(`data:text/javascript;base64,${Buffer.from(output.code).toString('base64')}`)
const values = { points: 20, rebounds: 8, assists: 4, steals: 2, blocks: 1, turnovers: 3, fouls: 2, minutes: 30 }
const player = { player_id: 1, name: 'Private name', can_edit: true, is_starter: true, stats: null }

test('being a starter never creates a statistics record or selects a row for saving', () => {
  const draft = statsDraft(player)
  assert.equal(draft.selected, false)
  assert.throws(() => statsBatch([draft]), /Select different players/)
  draft.selected = true
  const payload = statsBatch([draft])
  assert.equal(payload.players[0].points, 0)
  assert.equal(payload.players[0].player_id, 1)
  assert.equal('is_starter' in payload.players[0], false)
  assert.equal('name' in payload.players[0], false)
})

test('batch sends explicit participants and all values, while preserving unchecked existing records', () => {
  const draft = statsDraft({ ...player, stats: values })
  assert.deepEqual(statsBatch([draft, statsDraft({ ...player, player_id: 2 })]), { players: [{ player_id: 1, ...values }] })
  const legacy = statsDraft({ ...player, stats: { ...values, minutes: null, fouls: null } })
  assert.equal(legacy.values.minutes, '')
  assert.throws(() => statsBatch([legacy]), /whole numbers/)
  legacy.values.minutes = '0'; legacy.values.fouls = '0'
  assert.equal(statsBatch([legacy]).players[0].minutes, 0)
})

test('frontend rejects negative, fractional, excessive and duplicate data before an HTTP write', () => {
  for (const [metric, value] of [['points', '-1'], ['points', '1.5'], ['minutes', '121'], ['assists', ''], ['rebounds', 'NaN'], ['blocks', '2147483648']]) {
    const draft = statsDraft({ ...player, stats: values })
    draft.values[metric] = value
    assert.throws(() => statsBatch([draft]), /whole numbers/)
  }
  const draft = statsDraft({ ...player, stats: values })
  assert.throws(() => statsBatch([draft, draft]), /different players/)
})

test('filters preserve backend IDs and enums and paginate history without affecting aggregate scope', () => {
  assert.equal(statisticsQuery({ season: '', competition: '', team: '', type: '' }), '')
  const query = statisticsQuery({ season: '3', competition: '2', team: '1', type: 'OFFICIAL' }, 20)
  const params = new URLSearchParams(query.slice(1))
  assert.deepEqual(Object.fromEntries(params), { season_id: '3', competition_id: '2', team_id: '1', match_type: 'OFFICIAL', limit: '20', offset: '20' })
})

test('trends retain actual recorded zeroes, exclude missing values and never invent intervening games', () => {
  const history = [
    { match: { id: 3, match_date: '2030-03-01T12:00:00Z' }, stats: { points: 20 } },
    { match: { id: 2, match_date: '2030-02-01T12:00:00Z' }, stats: { points: null } },
    { match: { id: 1, match_date: '2030-01-01T12:00:00Z' }, stats: { points: 0 } },
  ]
  assert.deepEqual(trendPoints(history, 'points'), [
    { match_id: 1, date: '2030-01-01T12:00:00Z', value: 0 }, { match_id: 3, date: '2030-03-01T12:00:00Z', value: 20 },
  ])
  assert.equal(history[0].match.id, 3)
})
