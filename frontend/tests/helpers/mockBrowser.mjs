import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve, join, dirname, basename } from 'node:path'
import { createServer as createViteServer } from 'vite'

export async function until(check, description) {
  const start = Date.now()
  while (Date.now() - start < 15000) { if (await check()) return; await new Promise(done => setTimeout(done, 60)) }
  throw new Error(`Timed out: ${description}`)
}

export async function mockBrowser(t, handler, prefix) {
  const cacheRoot = resolve('node_modules/.tmp')
  await mkdir(cacheRoot, { recursive: true })
  const profile = await mkdtemp(join(cacheRoot, prefix))
  let vite, chrome, cdp, stopped
  const sockets = new Set()
  const backend = createServer(handler)
  backend.on('connection', socket => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)) })
  t.after(async () => {
    if (cdp) await cdp.call('Browser.close').catch(() => {})
    if (chrome && chrome.exitCode === null) chrome.kill()
    if (stopped) await stopped
    cdp?.socket.close()
    await vite?.close()
    sockets.forEach(socket => socket.destroy())
    await new Promise(done => backend.close(done))
    if (dirname(resolve(profile)) !== cacheRoot || !basename(profile).startsWith(prefix)) throw new Error('Unexpected browser test path')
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
  const WebSocket = createRequire(new URL('../../../communicationService/package.json', import.meta.url))('ws')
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
  return {
    navigate: path => cdp.call('Page.navigate', { url: origin + path }, sessionId),
    viewport: width => cdp.call('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: width < 600 }, sessionId),
    async screenshot(name) {
      const result = await cdp.call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }, sessionId)
      await writeFile(join(cacheRoot, name), Buffer.from(result.data, 'base64'))
    },
    async evaluate(expression) {
      const result = await cdp.call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId)
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
      return result.result.value
    },
  }
}
