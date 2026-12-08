import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { build } from 'vite'
import { parseSync } from 'rolldown/utils'

async function importSource(entry) {
  const result = await build({ configFile: false, logLevel: 'silent', build: {
    write: false, minify: false, lib: { entry: resolve(entry), formats: ['es'] },
  } })
  const chunk = (Array.isArray(result) ? result[0] : result).output.find(item => item.type === 'chunk' && item.isEntry)
  return import(`data:text/javascript;base64,${Buffer.from(chunk.code).toString('base64')}`)
}
const core = await importSource('src/i18n/core.ts')

test('requested language codes map to standard HTML/Intl locales', () => {
  for (const [input, expected] of [['es', 'es'], ['es-ES', 'es'], ['eus', 'eus'], ['eu-ES', 'eus'], ['eng', 'eng'], ['en-US', 'eng']]) {
    assert.equal(core.normalizeLanguage(input), expected)
  }
  assert.equal(core.normalizeLanguage('unsupported'), null)
  assert.equal(core.normalizeLanguage(null), null)
  assert.deepEqual(core.locales, { es: 'es-ES', eus: 'eu-ES', eng: 'en-GB' })
})

test('language changes persist only the language preference and notify subscribers without a reload', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const saved = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { setItem: (key, value) => saved.set(key, value) } })
  core.setLanguage('eng', false)
  let changes = 0
  const stop = core.subscribeLanguage(() => changes++)
  try {
    core.setLanguage('es')
    assert.equal(core.t('Log in'), 'Iniciar sesión')
    core.setLanguage('eus')
    assert.equal(core.t('Log in'), 'Hasi saioa')
    assert.equal(saved.get('basketcoach.language'), 'eus')
    assert.deepEqual([...saved.keys()], ['basketcoach.language'])
    core.setLanguage('eus')
    assert.equal(changes, 2)
    core.setLanguage('invalid')
    assert.equal(core.getLanguage(), 'eus')
  } finally {
    stop(); core.setLanguage('eng', false)
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('disabled browser storage does not prevent changing the language', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('Disabled') } })
  try { core.setLanguage('es'); assert.equal(core.getLocale(), 'es-ES') }
  finally {
    core.setLanguage('eng', false)
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  }
})

test('interpolation preserves user names, zero counts, punctuation and unknown values', () => {
  assert.equal(core.translate('Welcome, {0}.', 'es', { 0: 'Training' }), 'Bienvenido, Training.')
  assert.equal(core.translate('Welcome, {0}.', 'eus', { 0: 'Log in' }), 'Ongi etorri, Log in.')
  assert.equal(core.translate('{0} results', 'es', { 0: 0 }), '0 resultados')
  assert.equal(core.translate('+ New session', 'es'), '+ Nueva sesión')
  assert.equal(core.translate('View details ↗', 'eus'), 'Ikusi xehetasunak ↗')
  assert.equal(core.translate('  Log in  ', 'es'), '  Iniciar sesión  ')
  assert.equal(core.translate('  ', 'es'), '  ')
  assert.equal(core.translate('A custom name outside the catalogue', 'eus'), 'A custom name outside the catalogue')
  assert.equal(core.translate('Description', 'eng'), 'Description')
})

test('stored English notices retranslate on demand while embedded user content stays unchanged', () => {
  assert.equal(core.translate('You have joined Training.', 'es'), 'Te has unido a Training.')
  assert.equal(core.translate('You have joined Training.', 'eus'), 'Training taldearekin bat egin duzu.')
  assert.equal(core.translate('1–20 of 40 results', 'es'), '1–20 de 40 resultados')
  assert.equal(core.translate('Training session "Log in" saved with 3 exercises.', 'es'), 'Entrenamiento «Log in» guardado con 3 ejercicios.')
})

test('all catalogue entries have Spanish/Basque text, unique keys and matching placeholders', async () => {
  const source = await readFile('src/i18n/messages.ts', 'utf8')
  const rows = source.match(/const rows = `([\s\S]*?)`/)[1].trim().split('\n')
  const seen = new Set()
  const placeholders = text => [...text.matchAll(/\{\d+\}/g)].map(match => match[0]).sort()
  for (const row of rows) {
    const [key, es, eus, extra] = row.split('|')
    assert.ok(key && es && eus && extra === undefined, key)
    assert.ok(!seen.has(key), `Duplicate translation: ${key}`)
    seen.add(key)
    assert.deepEqual(placeholders(es), placeholders(key), `Spanish placeholders: ${key}`)
    assert.deepEqual(placeholders(eus), placeholders(key), `Basque placeholders: ${key}`)
  }
})

test('translation text preserves Unicode accents and Spanish question punctuation', async () => {
  const source = await readFile('src/i18n/messages.ts', 'utf8')
  const rows = source.match(/const rows = `([\s\S]*?)`/)[1].trim().split('\n')
  for (const row of rows) {
    const [key, es, eus] = row.split('|')
    for (const text of [key, es, eus]) {
      assert.doesNotMatch(text, /\p{L}\?\p{L}/u, `Question mark replaced a letter: ${key}`)
      assert.doesNotMatch(text, /\uFFFD|\u00c3[\u0080-\u00bf]|\u00c2[\u0080-\u00bf]|\u00e2\u20ac/u, `Damaged Unicode: ${key}`)
    }
    assert.ok(!es.startsWith('?'), `Missing inverted question mark: ${key}`)
    // This existing suffix joins a question whose opening is supplied separately.
    if (key !== 'from your friends?') {
      assert.equal((es.match(/¿/g) ?? []).length, (es.match(/\?/g) ?? []).length, `Unbalanced Spanish question marks: ${key}`)
    }
  }
  assert.equal(core.translate('Turnovers', 'es'), 'Pérdidas de balón')
  assert.equal(core.translate('Team statistics', 'es'), 'Estadísticas del equipo')
  assert.equal(core.translate('MATCH PREPARATION', 'es'), 'PREPARACIÓN DEL PARTIDO')
  assert.equal(core.translate('Upcoming matches', 'es'), 'Próximos partidos')
  assert.equal(core.translate('Discard unsaved lineup changes?', 'es'), '¿Descartar los cambios del quinteto sin guardar?')
})

test('every explicitly localized source string has both translations and wire attributes stay untranslated', async () => {
  const missing = new Set()
  const wireErrors = []
  const wireAttributes = new Set(['className', 'value', 'key', 'to', 'href', 'type', 'name', 'id', 'role', 'aria-current', 'method'])
  const displayAttributes = new Set(['title', 'description', 'eyebrow', 'kicker', 'label', 'note', 'placeholder', 'aria-label', 'alt', 'message', 'retryLabel'])
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = join(directory, entry.name)
      if (entry.isDirectory()) { await visit(file); continue }
      if (!/\.tsx?$/.test(file)) continue
      const { program, errors } = parseSync(file, await readFile(file, 'utf8'))
      assert.equal(errors.length, 0)
      function literalKeys(node) {
        if (node?.type === 'Literal' && typeof node.value === 'string' && !core.hasTranslation(node.value)) missing.add(node.value.trim())
        if (node?.type === 'ConditionalExpression') { literalKeys(node.consequent); literalKeys(node.alternate) }
      }
      function walk(node) {
        if (!node || typeof node !== 'object') return
        if (node.type === 'CallExpression' && node.callee.name === 't') literalKeys(node.arguments[0])
        if (node.type === 'JSXAttribute' && !displayAttributes.has(node.name.name) && node.value?.expression?.callee?.name === 't') wireErrors.push(`${file}: ${node.name.name}`)
        if (node.type === 'JSXAttribute' && wireAttributes.has(node.name.name)) {
          const inspectWire = value => {
            if (!value || typeof value !== 'object' || value.type === 'JSXElement' || value.type === 'JSXFragment') return
            if (value.type === 'CallExpression' && value.callee.name === 't') wireErrors.push(`${file}: nested translation in ${node.name.name}`)
            for (const [key, child] of Object.entries(value)) {
              if (['start', 'end', 'loc'].includes(key)) continue
              if (Array.isArray(child)) child.forEach(inspectWire)
              else if (child && typeof child === 'object' && child.type) inspectWire(child)
            }
          }
          inspectWire(node.value)
        }
        for (const [key, value] of Object.entries(node)) {
          if (['start', 'end', 'loc'].includes(key)) continue
          if (Array.isArray(value)) value.forEach(walk)
          else if (value && typeof value === 'object' && value.type) walk(value)
        }
      }
      walk(program)
    }
  }
  await visit('src')
  assert.deepEqual([...missing], [])
  assert.deepEqual(wireErrors, [])
})
