import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve, join, dirname, basename } from 'node:path'
import { createServer as createViteServer } from 'vite'

const pause = ms => new Promise(done => setTimeout(done, ms))
async function until(check, description) {
  const start = Date.now()
  while (Date.now() - start < 15000) { if (await check()) return; await pause(60) }
  throw new Error(`Timed out: ${description}`)
}

test('court selection, availability, snapshots and responsive slots using mocked HTTP only', {
  skip: !process.env.BASKETCOACH_BROWSER_PATH && 'Set BASKETCOACH_BROWSER_PATH to run isolated Chromium checks', timeout: 60000,
}, async t => {
  const cacheRoot = resolve('node_modules/.tmp')
  await mkdir(cacheRoot, { recursive: true })
  const profile = await mkdtemp(join(cacheRoot, 'lineups-browser-'))
  let vite, chrome, cdp, stopped
  const sockets = new Set()
  const user = { id: 1, name: 'Coach', username: 'coach_test', email: 'coach@example.test', role: 'coach', is_active: true, avatar_media_id: null, created_at: '2026-01-01T12:00:00Z' }
  const roster = ['Jordan Miller', 'Alex Carter', 'Taylor Davis', 'Morgan Anderson', 'Riley James', 'Sam Williams'].map((name, i) => ({
    player_id: 11 + i, name, position: 'Point Guard', avatar_media_id: null,
    status: ['AVAILABLE', 'UNAVAILABLE', 'DOUBTFUL', 'PENDING', 'AVAILABLE', 'AVAILABLE'][i], comment: i === 1 ? 'I cannot attend' : null,
  }))
  const slots = ['PG', 'SG', 'SF', 'PF', 'C']
  const template = { id: 1, team_id: 1, name: 'Defensive five', players: roster.slice(0, 5).map((p, i) => ({ ...p, court_position: slots[i] })), is_complete: true }
  const match = { id: 1, home_team: { id: 1, name: 'Deusto Basket', category: null, coach_id: 1 }, away_team: { id: 2, name: 'Bilbao', category: null, coach_id: 2 },
    match_date: '2030-06-10T18:00:00Z', location: 'Campus court', season: null, status: 'SCHEDULED', match_type: 'FRIENDLY', created_by: 1, can_manage: true, home_score: null, away_score: null }
  let selection = { match_id: 1, team_id: 1, players: [], is_complete: false }
  let writes = 0, privateReads = 0
  const token = `header.${Buffer.from(JSON.stringify({ sub: '1', exp: Math.floor(Date.now() / 1000) + 600 })).toString('base64url')}.isolated`
  const backend = createServer(async (request, response) => {
    response.setHeader('Content-Type', 'application/json')
    const path = request.url.split('?')[0]
    let data
    if (path === '/api/sports/users/me') data = user
    else if (path === '/api/sports/matches/1') data = match
    else if (path === '/api/sports/teams/1/lineups') data = [template]
    else if (path === '/api/sports/matches/1/teams/1/lineup') {
      if (request.method === 'PUT') {
        const chunks = []
        for await (const chunk of request) chunks.push(chunk)
        const input = JSON.parse(Buffer.concat(chunks))
        assert.deepEqual(Object.keys(input), ['players'])
        assert.equal(input.players.length, 5)
        selection = { ...selection, players: input.players.map(slot => ({ ...roster.find(p => p.player_id === slot.player_id), court_position: slot.court_position })), is_complete: true }
        writes++
      }
      data = selection
    } else if (path === '/api/sports/matches/1/availability') {
      privateReads++
      data = [{ team_id: 1, team_name: 'Deusto Basket', players: roster, counts: { AVAILABLE: 3, UNAVAILABLE: 1, DOUBTFUL: 1, PENDING: 1 } }]
    } else if (path === '/api/communication/notifications/unread-count') data = { unread_count: 0 }
    else if (path === '/api/communication/notifications') data = { items: [], has_more: false, next_cursor: null }
    else { response.statusCode = 503; data = { detail: 'Isolated mock: real services are never contacted' } }
    response.end(JSON.stringify(data))
  })
  backend.on('connection', socket => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)) })
  t.after(async () => {
    if (cdp) await cdp.call('Browser.close').catch(() => {})
    if (chrome && chrome.exitCode === null) chrome.kill()
    if (stopped) await stopped
    cdp?.socket.close()
    await vite?.close()
    sockets.forEach(socket => socket.destroy())
    await new Promise(done => backend.close(done))
    if (dirname(resolve(profile)) !== cacheRoot || !basename(profile).startsWith('lineups-browser-')) throw new Error('Unexpected browser test path')
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 })
  })
  await new Promise(done => backend.listen(0, '127.0.0.1', done))
  vite = await createViteServer({ logLevel: 'silent', server: { host: '127.0.0.1', port: 0,
    proxy: { '/api': { target: `http://127.0.0.1:${backend.address().port}`, ws: false } } } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  chrome = spawn(process.env.BASKETCOACH_BROWSER_PATH, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--lang=en-GB', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' })
  stopped = new Promise(done => { chrome.once('exit', done); chrome.once('error', done) })
  let endpoint
  await until(async () => {
    if (chrome.exitCode !== null) throw new Error('Browser did not start')
    try { const lines = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).trim().split('\n'); endpoint = `ws://127.0.0.1:${lines[0]}${lines[1]}`; return true } catch { return false }
  }, 'Chromium debugger')
  const WebSocket = createRequire(new URL('../../communicationService/package.json', import.meta.url))('ws')
  const socket = new WebSocket(endpoint)
  await new Promise((done, reject) => { socket.once('open', done); socket.once('error', reject) })
  let sequence = 0
  const pending = new Map()
  socket.on('message', bytes => {
    const frame = JSON.parse(bytes.toString()), task = pending.get(frame.id)
    if (!task) return
    pending.delete(frame.id); clearTimeout(task.timer)
    frame.error ? task.reject(new Error(JSON.stringify(frame.error))) : task.resolve(frame.result)
  })
  cdp = { socket, call(method, params = {}, sessionId) {
    return new Promise((resolve, reject) => {
      const id = ++sequence
      pending.set(id, { resolve, reject, timer: setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)) }, 10000) })
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
    })
  } }
  const target = await cdp.call('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await cdp.call('Target.attachToTarget', { targetId: target.targetId, flatten: true })
  await cdp.call('Runtime.enable', {}, sessionId)
  await cdp.call('Page.enable', {}, sessionId)
  async function evaluate(expression) {
    const result = await cdp.call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId)
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
    return result.result.value
  }
  await cdp.call('Page.navigate', { url: origin + '/login' }, sessionId)
  await until(() => evaluate(`document.querySelector('#login-email') !== null`), 'login form')
  await evaluate(`sessionStorage.setItem('basketcoach.accessToken', ${JSON.stringify(token)}); localStorage.setItem('basketcoach.language', 'eng')`)
  await cdp.call('Page.navigate', { url: origin + '/matches/1/teams/1/lineup' }, sessionId)
  await until(() => evaluate(`document.querySelector('.lineup-court') !== null`), 'court')
  assert.equal(await evaluate(`document.querySelectorAll('.court-slot').length`), 5)
  await evaluate(`(() => { const select = document.querySelector('.lineup-editor select'); select.value = '1'; select.dispatchEvent(new Event('change', { bubbles: true })); })()`)
  await until(() => evaluate(`document.querySelector('.court-slot-PG strong')?.textContent === 'Jordan Miller'`), 'saved lineup loads all slots')
  assert.ok(await evaluate(`document.querySelector('.court-workspace').textContent.includes('Alex Carter') && document.querySelector('.court-workspace .wb-notice').textContent.includes('unavailable')`))
  await evaluate(`document.querySelector('.court-slot-C').click()`)
  await until(() => evaluate(`document.querySelector('dialog[open]') !== null`), 'player selector')
  assert.equal(await evaluate(`document.querySelectorAll('.court-player-option:disabled').length`), 4)
  await evaluate(`Array.from(document.querySelectorAll('.court-player-option')).find(button => button.textContent.includes('Sam Williams')).click()`)
  await until(() => evaluate(`document.querySelector('.court-slot-C strong')?.textContent === 'Sam Williams'`), 'individual replacement')
  await evaluate(`document.querySelector('.lineup-savebar .wb-button-primary').click()`)
  await until(() => evaluate(`document.querySelector('.lineup-savebar')?.textContent.includes('No unsaved changes')`), 'selection persisted')
  assert.equal(writes, 1)
  assert.equal(selection.players.find(p => p.court_position === 'C').player_id, 16)
  for (const width of [390, 768, 1440]) {
    await cdp.call('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: width < 600 }, sessionId)
    const geometry = await evaluate(`(() => { const court = document.querySelector('.lineup-court').getBoundingClientRect(); return { court: { left: court.left, right: court.right }, width: window.innerWidth, slots: Array.from(document.querySelectorAll('.court-slot')).map(el => { const r=el.getBoundingClientRect(); return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}; }) }; })()`)
    assert.ok(geometry.court.left >= 0 && geometry.court.right <= geometry.width, `Court fits ${width}px viewport`)
    for (let i = 0; i < geometry.slots.length; i++) for (let j = i + 1; j < geometry.slots.length; j++) {
      const a = geometry.slots[i], b = geometry.slots[j]
      assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `Slots ${i}/${j} do not overlap at ${width}px`)
    }
  }
  const screenshot = await cdp.call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }, sessionId)
  await writeFile(join(cacheRoot, 'lineups-preview.png'), Buffer.from(screenshot.data, 'base64'))
  const readsBeforeAdmin = privateReads
  user.role = 'admin'
  await cdp.call('Page.reload', {}, sessionId)
  await until(() => evaluate(`document.querySelector('.lineup-court') !== null`), 'admin snapshot view')
  assert.equal(await evaluate(`document.querySelectorAll('.court-slot:disabled').length`), 5)
  assert.equal(await evaluate(`document.querySelector('.lineup-savebar') === null && document.querySelector('.availability-roster') === null`), true)
  assert.equal(privateReads, readsBeforeAdmin)
  assert.equal(writes, 1)
})
