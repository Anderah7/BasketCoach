import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mockBrowser, until } from './helpers/mockBrowser.mjs'

test('coach records explicit participation, private profile shows trends and ADMIN cannot edit (mocked HTTP)', {
  skip: !process.env.BASKETCOACH_BROWSER_PATH && 'Set BASKETCOACH_BROWSER_PATH for isolated Chromium checks', timeout: 60000,
}, async t => {
  const user = { id: 1, name: 'Coach', username: 'coach_test', email: 'coach@example.test', role: 'coach', is_active: true, avatar_media_id: null, created_at: '2026-01-01T12:00:00Z' }
  const team = { id: 1, name: 'Deusto Basket', category: null, coach_id: 1 }
  const match = { id: 1, home_team: team, away_team: { id: 2, name: 'Bilbao', category: null, coach_id: 2 },
    match_date: '2030-06-10T18:00:00Z', location: 'Campus', season: null, status: 'FINISHED', match_type: 'FRIENDLY', created_by: 1, can_manage: true, home_score: 80, away_score: 70 }
  const roster = [{ player_id: 11, name: 'Jordan Miller', position: 'Point Guard', avatar_media_id: null, is_starter: true, is_current_member: true },
    { player_id: 12, name: 'Alex Carter', position: 'Center', avatar_media_id: null, is_starter: false, is_current_member: true }]
  const metrics = ['points', 'rebounds', 'assists', 'steals', 'blocks', 'turnovers', 'fouls', 'minutes']
  const saved = new Map()
  const writes = []
  let personalReads = 0
  function matchStats() {
    const points = [...saved.values()].reduce((total, row) => total + row.points, 0)
    return { match, unattributed_players: [], teams: [{ team, players: roster.map(p => ({ ...p, can_edit: user.role === 'coach', stats: saved.get(p.player_id) ?? null })), recorded_points: points, official_score: 80, score_warning: saved.size > 0 && points !== 80 }] }
  }
  function summary(id, query) {
    const row = !query.get('season_id') && !query.get('competition_id') && query.get('match_type') !== 'OFFICIAL' ? saved.get(id) : null
    const values = Object.fromEntries(metrics.map(m => [m, row?.[m] ?? null]))
    return { player_id: id, name: roster.find(p => p.player_id === id).name, avatar_media_id: null, is_current_member: true,
      games: row ? 1 : 0, totals: values, averages: values, recorded: Object.fromEntries(metrics.map(m => [m, row ? 1 : 0])),
      history: row ? [{ match, team, stats: row }] : [], limit: 20, offset: 0 }
  }
  const browser = await mockBrowser(t, async (request, response) => {
    response.setHeader('Content-Type', 'application/json')
    const url = new URL(request.url, 'http://mock.test'), path = url.pathname
    let data
    if (path === '/api/sports/users/me') data = user
    else if (path === '/api/sports/players/me') data = { user_id: 11, team_id: 1, jersey_number: 7, position: 'Point Guard', height_cm: 185, weight_kg: 80, birth_date: null, strengths: null, weaknesses: null }
    else if (path === '/api/sports/matches/options') data = { teams: [team], seasons: [] }
    else if (path === '/api/sports/competitions') data = []
    else if (path === '/api/sports/matches') data = { items: [match], total: 1, limit: 200, offset: 0 }
    else if (path === '/api/sports/matches/1/stats') data = matchStats()
    else if (path === '/api/sports/matches/1/teams/1/stats' && request.method === 'PUT') {
      const chunks = []; for await (const chunk of request) chunks.push(chunk)
      const payload = JSON.parse(Buffer.concat(chunks)); writes.push(payload)
      for (const p of payload.players) saved.set(p.player_id, { id: p.player_id, team_id: 1, ...p })
      data = matchStats()
    } else if (path === '/api/sports/teams/1/stats') data = { team, players: roster.map(p => summary(p.player_id, url.searchParams)) }
    else if (path === '/api/sports/players/me/stats' || path === '/api/sports/players/11/stats') { personalReads++; data = summary(11, url.searchParams) }
    else if (path === '/api/communication/notifications/unread-count') data = { unread_count: 0 }
    else if (path === '/api/communication/notifications') data = { items: [], has_more: false, next_cursor: null }
    else { response.statusCode = 503; data = { detail: 'Isolated mock: real services are never contacted' } }
    response.end(JSON.stringify(data))
  }, 'stats-browser-')
  const { evaluate, navigate } = browser
  await navigate('/login')
  await until(() => evaluate(`document.querySelector('#login-email') !== null`), 'login form')
  const token = `header.${Buffer.from(JSON.stringify({ sub: '1', exp: Math.floor(Date.now() / 1000) + 600 })).toString('base64url')}.isolated`
  await evaluate(`sessionStorage.setItem('basketcoach.accessToken', ${JSON.stringify(token)}); localStorage.setItem('basketcoach.language','eng')`)
  await navigate('/statistics?team_id=1&match_id=1')
  await until(() => evaluate(`document.querySelector('dialog[open] input[type=checkbox]') !== null`), 'match statistics editor')
  assert.equal(await evaluate(`document.querySelectorAll('dialog input[type=checkbox]:checked').length`), 0)
  assert.ok(await evaluate(`document.querySelector('dialog').textContent.includes('Selected starter')`))
  assert.equal(writes.length, 0)
  await evaluate(`document.querySelector('dialog input[type=checkbox]').click()`)
  await evaluate(`(() => { const input=document.querySelector('dialog input[aria-label="Jordan Miller: Points"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'20'); input.dispatchEvent(new Event('input',{bubbles:true})); })()`)
  await evaluate(`document.querySelector('dialog form button.wb-button-primary').click()`)
  await until(() => evaluate(`document.querySelector('dialog').textContent.includes('Statistics saved.')`), 'batch save')
  assert.deepEqual(writes, [{ players: [{ player_id: 11, points: 20, rebounds: 0, assists: 0, steals: 0, blocks: 0, turnovers: 0, fouls: 0, minutes: 0 }] }])
  assert.equal(match.home_score, 80)
  assert.ok(await evaluate(`document.querySelector('dialog').textContent.includes('Player points differ')`))
  await evaluate(`document.querySelector('.wb-modal-close').click()`)
  await navigate('/statistics/players/11?team_id=1')
  await until(() => evaluate(`document.querySelector('.stats-trend-svg') !== null`), 'private player trends')
  assert.ok(await evaluate(`document.querySelector('.stats-metrics').textContent.includes('20')`))
  const readsBeforeRefresh = personalReads
  await evaluate(`document.querySelector('.player-statistics > .wb-card-heading button').click()`)
  await until(() => personalReads > readsBeforeRefresh, 'refresh requests current statistics')
  await until(() => evaluate(`document.querySelector('.stats-trend-svg') !== null`), 'refresh restores the current trends')
  await evaluate(`(() => { const select=document.querySelector('.player-statistics .statistics-filters label:last-child select'); select.value='OFFICIAL'; select.dispatchEvent(new Event('change',{bubbles:true})); })()`)
  await until(() => evaluate(`document.querySelector('.player-statistics').textContent.includes('No statistics have been recorded')`), 'empty official statistics, no fictional averages')
  assert.equal(await evaluate(`document.querySelector('.stats-trend-svg') === null`), true)
  user.role = 'player'; user.id = 11
  await navigate('/player/profile')
  await until(() => evaluate(`document.querySelector('.stats-trend-svg') !== null`), 'sporting profile includes statistics')
  assert.ok(await evaluate(`document.querySelector('.player-statistics').textContent.includes('Recorded match history')`))
  await browser.viewport(390)
  assert.ok(await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`))
  await browser.viewport(1440)
  await browser.screenshot('stats-preview.png')
  user.role = 'admin'; user.id = 1
  await navigate('/statistics?team_id=1&match_id=1')
  await until(() => evaluate(`document.querySelector('dialog[open] .statistics-table') !== null`), 'admin consultation')
  assert.equal(await evaluate(`document.querySelectorAll('dialog input[type=number], dialog input[type=checkbox]').length`), 0)
  assert.equal(await evaluate(`document.querySelector('dialog form button.wb-button-primary') === null`), true)
  assert.equal(writes.length, 1)
})
