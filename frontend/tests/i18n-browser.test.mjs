import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises'
import { resolve, join, dirname, basename } from 'node:path'
import { createServer as createViteServer } from 'vite'

const pause = milliseconds => new Promise(done => setTimeout(done, milliseconds))
async function until(check, description) {
  const started = Date.now()
  while (Date.now() - started < 15000) { if (await check()) return; await pause(60) }
  throw new Error(`Timed out: ${description}`)
}

test('switching all three languages keeps form data, session, user content and open dialogs', {
  skip: !process.env.BASKETCOACH_BROWSER_PATH && 'Set BASKETCOACH_BROWSER_PATH to run isolated Chromium checks', timeout: 60000,
}, async t => {
  const cacheRoot = resolve('node_modules/.tmp')
  await mkdir(cacheRoot, { recursive: true })
  const profile = await mkdtemp(join(cacheRoot, 'i18n-browser-'))
  let vite, chrome, cdp, stopped
  const sockets = new Set()
  const user = { id: 1, name: 'Training', username: 'coach_test', email: 'coach@example.com',
    role: 'coach', is_active: true, avatar_media_id: null, created_at: '2026-01-01T12:00:00Z' }
  const exercise = { id: 1, name: 'Training', description: 'Log in', category: 'Shooting',
    difficulty: 'Intermediate', equipment: 'Custom equipment', created_by: 1, is_public: false, media_assets: [] }
  const token = `header.${Buffer.from(JSON.stringify({ sub: '1', exp: Math.floor(Date.now() / 1000) + 600 })).toString('base64url')}.isolated`
  const backend = createServer((request, response) => {
    response.setHeader('Content-Type', 'application/json')
    const path = request.url.split('?')[0]
    let data
    if (path === '/api/sports/users/me') data = user
    else if (path === '/api/sports/exercises') data = [exercise]
    else if (path === '/api/communication/notifications/unread-count') data = { unread_count: 0 }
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
    // Delete only the unique browser profile created by this test.
    if (dirname(resolve(profile)) !== cacheRoot || !basename(profile).startsWith('i18n-browser-')) throw new Error('Unexpected browser test path')
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 })
  })
  await new Promise(done => backend.listen(0, '127.0.0.1', done))
  vite = await createViteServer({ logLevel: 'silent', server: { host: '127.0.0.1', port: 0,
    proxy: { '/api': { target: `http://127.0.0.1:${backend.address().port}`, ws: false } } } })
  await vite.listen()
  const origin = `http://127.0.0.1:${vite.httpServer.address().port}`
  chrome = spawn(process.env.BASKETCOACH_BROWSER_PATH, ['--headless=new', '--disable-gpu', '--no-first-run',
    '--no-default-browser-check', '--lang=en-GB', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'],
  { windowsHide: true, stdio: 'ignore' })
  stopped = new Promise(done => { chrome.once('exit', done); chrome.once('error', done) })
  let endpoint
  await until(async () => {
    if (chrome.exitCode !== null) throw new Error('Browser did not start')
    try { const lines = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).trim().split('\n'); endpoint = `ws://127.0.0.1:${lines[0]}${lines[1]}`; return true } catch { return false }
  }, 'Chromium debugging endpoint')
  const requireCommunication = createRequire(new URL('../../communicationService/package.json', import.meta.url))
  const WebSocket = requireCommunication('ws')
  const socket = new WebSocket(endpoint)
  await new Promise((done, reject) => { socket.once('open', done); socket.once('error', reject) })
  let sequence = 0
  const pending = new Map()
  socket.on('message', bytes => {
    const frame = JSON.parse(bytes.toString())
    const task = pending.get(frame.id)
    if (!task) return
    pending.delete(frame.id); clearTimeout(task.timer)
    if (frame.error) task.reject(new Error(JSON.stringify(frame.error)))
    else task.resolve(frame.result)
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
  const selectLanguage = async language => {
    await evaluate(`(() => { const select = document.querySelector('.language-selector select'); select.value = ${JSON.stringify(language)}; select.dispatchEvent(new Event('change', { bubbles: true })); })()`)
    await until(() => evaluate(`document.documentElement.lang === ${JSON.stringify({ es: 'es', eus: 'eu', eng: 'en' }[language])}`), 'document language updates')
  }
  await cdp.call('Page.navigate', { url: origin + '/login' }, sessionId)
  await until(() => evaluate(`document.querySelector('#login-email') !== null`), 'login form')
  await evaluate(`(() => { const input = document.querySelector('#login-email'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'saved@example.com'); input.dispatchEvent(new Event('input', { bubbles: true })); })()`)
  await selectLanguage('es')
  await until(() => evaluate(`document.querySelector('label[for="login-password"]').textContent === 'Contraseña'`), 'Spanish login')
  await selectLanguage('eus')
  await until(() => evaluate(`document.querySelector('label[for="login-password"]').textContent === 'Pasahitza'`), 'Basque login')
  assert.equal(await evaluate(`document.querySelector('#login-email').value`), 'saved@example.com')
  await selectLanguage('eng')
  await until(() => evaluate(`document.querySelector('label[for="login-password"]').textContent === 'Password'`), 'English login')
  await selectLanguage('eus')
  await cdp.call('Page.reload', {}, sessionId)
  await until(() => evaluate(`document.querySelector('label[for="login-password"]')?.textContent === 'Pasahitza'`), 'language survives reload')
  await evaluate(`sessionStorage.setItem('basketcoach.accessToken', ${JSON.stringify(token)})`)
  await cdp.call('Page.navigate', { url: origin + '/coach/exercises' }, sessionId)
  await until(() => evaluate(`document.querySelector('.wb-list-row strong')?.textContent === 'Training'`), 'authorized user exercises')
  assert.ok(await evaluate(`document.querySelector('.workbench').textContent.includes('Ariketak')`))
  await evaluate(`document.querySelector('.wb-list-row button').click()`)
  await until(() => evaluate(`document.querySelector('dialog[open]') !== null`), 'exercise detail dialog')
  assert.equal(await evaluate(`document.querySelector('.wb-modal-header h2').textContent`), 'Training')
  assert.ok(await evaluate(`document.querySelector('.wb-modal-body').textContent.includes('Log in')`))
  await selectLanguage('es')
  assert.ok(await evaluate(`document.querySelector('dialog')?.open === true`))
  assert.equal(await evaluate(`document.querySelector('.wb-modal-header h2').textContent`), 'Training')
  assert.ok(await evaluate(`document.querySelector('.wb-modal-body').textContent.includes('Log in')`))
  assert.equal(await evaluate(`sessionStorage.getItem('basketcoach.accessToken')`), token)
  assert.ok(await evaluate(`document.querySelector('.wb-modal-body').textContent.includes('Hacer público')`))
  assert.ok(await evaluate(`document.querySelector('.brand').textContent.includes('BasketCoach')`))
  await cdp.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, sessionId)
  await evaluate(`document.querySelector('.wb-modal-close').click()`)
  await until(() => evaluate(`document.querySelector('dialog[open]') === null`), 'dialog closes normally')
  assert.ok(await evaluate(`document.querySelector('.language-selector').getBoundingClientRect().right <= window.innerWidth`))
})
