import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { build } from 'vite'

const result = await build({ configFile: false, logLevel: 'silent', build: {
  write: false, minify: false, lib: { entry: resolve('src/services/lineups.ts'), formats: ['es'] },
} })
const output = (Array.isArray(result) ? result[0] : result).output.find(item => item.type === 'chunk' && item.isEntry)
const { choosePlayer, completeLineup, lineupPayload, selectionKey, selectionWarnings, courtPositions, availabilityLabels } =
  await import(`data:text/javascript;base64,${Buffer.from(output.code).toString('base64')}`)
const five = courtPositions.map((court_position, index) => ({ court_position, player_id: index + 1, name: `Player ${index}`, position: 'Center', avatar_media_id: null }))

test('five tactical slots allow the same natural position but never duplicate players or slots', () => {
  assert.equal(completeLineup(five), true)
  assert.equal(completeLineup(five.slice(0, 4)), false)
  assert.equal(completeLineup([...five, five[0]]), false)
  assert.equal(completeLineup(five.map(p => ({ ...p, player_id: 1 }))), false)
  assert.equal(completeLineup(five.map(p => ({ ...p, court_position: 'PG' }))), false)
  assert.equal(choosePlayer(five, 'C', five[0]), five)
  const changed = choosePlayer(five, 'C', { ...five[4], player_id: 6, name: 'New player' })
  assert.equal(completeLineup(changed), true)
  assert.equal(changed.find(p => p.court_position === 'C').player_id, 6)
  assert.equal(five.find(p => p.court_position === 'C').player_id, 5)
})

test('lineup requests send ordered IDs and slots, without trusting display data', () => {
  assert.deepEqual(lineupPayload([...five].reverse()), five.map(p => ({ player_id: p.player_id, court_position: p.court_position })))
  assert.equal(selectionKey(five, ' Defenders '), selectionKey([...five].reverse(), 'Defenders'))
  assert.notEqual(selectionKey(five), selectionKey(five.slice(0, 4)))
  assert.notEqual(selectionKey(five, 'A'), selectionKey(five, 'B'))
})

test('availability warnings distinguish unavailable/doubtful and never remove players or block pending ones', () => {
  const roster = five.map((p, i) => ({ ...p, status: ['AVAILABLE', 'UNAVAILABLE', 'DOUBTFUL', 'PENDING', 'AVAILABLE'][i] }))
  assert.deepEqual(selectionWarnings(five, roster).unavailable.map(p => p.player_id), [2])
  assert.deepEqual(selectionWarnings(five, roster).doubtful.map(p => p.player_id), [3])
  assert.equal(completeLineup(five), true)
  assert.deepEqual(selectionWarnings(five, []), { unavailable: [], doubtful: [] })
})

test('each attendance state has a distinct textual and color indicator', async () => {
  assert.deepEqual(availabilityLabels, { PENDING: 'No response', AVAILABLE: 'Available', UNAVAILABLE: 'Unavailable', DOUBTFUL: 'Doubtful' })
  const css = await readFile('src/components/lineups.css', 'utf8')
  const colors = Object.keys(availabilityLabels).map(status => css.match(new RegExp(`\\.availability-${status.toLowerCase()} \\{ color: (#[a-f0-9]+); \\}`))[1])
  assert.equal(new Set(colors).size, 4)
})
