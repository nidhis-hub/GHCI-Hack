import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { en, type Key } from '../src/i18n/en.ts'
import { hi } from '../src/i18n/hi.ts'
import { mr } from '../src/i18n/mr.ts'
import { findTranslation, type Scope } from '../src/i18n/serverText.ts'
import { SECTION_LABELS } from '../shared/echomap.ts'
import { buildApp } from './app.ts'
import { DEMO_EMAIL, DEMO_PASSWORD, seed } from './data/seed.ts'
import { describeDevice } from './auth.ts'
import { Store } from './store.ts'

const keys = Object.keys(en) as Key[]
const slots = (text: string) => [...new Set(text.match(/\{\w+\}|<\/?a>/g))].sort()

test('Hindi and Marathi have the same keys, slots and singular or plural forms as English', () => {
  for (const words of [hi, mr]) {
    assert.deepEqual(Object.keys(words).sort(), [...keys].sort())
    for (const key of keys) {
      assert.deepEqual(slots(words[key]), slots(en[key]), key)
      assert.equal(words[key].split('||').length, en[key].split('||').length, key)
    }
  }
})

test('no English is left in the Hindi and Marathi text, except the product name', () => {
  const allowed = /\{\w+\}|<\/?a>|EchoMaps?|EchoShala|ES-01|name@school\.in/g
  for (const words of [hi, mr]) for (const key of keys) assert.doesNotMatch(words[key].replace(allowed, ''), /[A-Za-z]/, key)
})

test('the section names the server uses match the dictionary', () => {
  for (const [key, label] of Object.entries(SECTION_LABELS)) assert.equal(en[`section.${key}` as Key], label)
})

/** Fails if a message the server wrote has no Hindi or Marathi version. */
const covered = (scope: Scope, text: string) => {
  for (const language of ['hi', 'mr'] as const) assert.ok(findTranslation(language, scope, text), `${scope}: ${text}`)
}

test('every error written in the server code has a translation', () => {
  const files = readdirSync(new URL('.', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
  const code = files.map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n')
  const errors = [...code.matchAll(/HttpError\(\d+, '([^']+)'\)/g), ...code.matchAll(/error: '([^']+)'/g)].map((m) => m[1]).filter((e) => !e.startsWith('Every demonstration student'))
  assert.ok(errors.length > 15)
  errors.forEach((e) => covered('error', e))
  for (const [, message] of code.matchAll(/add\('\w+', .*?, '(?:unsupported|missing|inconsistent|doubtful)', '([^']+)'\)/g)) covered('flag', message)
  for (const [, action] of code.matchAll(/store\.log\(teacher, '\w+', '([^']+)'/g)) covered('action', action)
})

test('messages produced while the portal is used have a translation', async () => {
  const store = new Store(null, () => seed(DEMO_PASSWORD))
  const app = buildApp({ store, ai: null, showDemoLogin: true })
  const login = await app.inject({ method: 'POST', url: '/api/login', payload: { email: DEMO_EMAIL, password: DEMO_PASSWORD, language: 'hi' } })
  const cookies = { echoshala_session: login.cookies[0].value }
  const call = async (url: string, payload: object = {}, method: 'POST' | 'PATCH' = 'POST') => {
    const res = await app.inject({ method, url: `/api${url}`, cookies, payload })
    if (res.statusCode >= 400) covered('error', res.json().error)
    return res.json()
  }
  await call('/demo/signup')
  await call('/maps/nothing/approve')
  await call('/questions/nothing/answer', { text: 'x' })
  await call('/students/nothing', { alias: 'X', grade: null, language: 'en', accessibility: null }, 'PATCH')
  await call('/maps', { reference: {}, passage: 'short' })
  await call('/me/password', { current: 'x', next: 'short' })
  await call('/me', { school: 'Test', name: 'Test', settings: { theme: 'dark', textSize: 'large' } }, 'PATCH')
  await call('/students/ES-02', { alias: 'New', grade: null, language: 'mr', accessibility: 'Blind' }, 'PATCH')
  await call('/maps/heart/approve')
  const flagged = await call('/maps/heart/review', { section: 'concepts', verified: true })
  assert.match(flagged.error, /open flag/)
  const flag = store.data.maps.find((m) => m.id === 'heart')!.versions[0].flags[0]
  await call('/maps/heart/flag', { flagId: flag.id, dismissed: true })
  await call('/maps/heart/flag', { flagId: flag.id, dismissed: false })
  await call('/maps/heart/review', { section: 'graphs', verified: true })
  await call('/maps/heart/review', { section: 'graphs', verified: false })
  const bus = store.data.maps.find((m) => m.id === 'bus')!.versions[0]
  await call('/maps/bus/approve')
  const content = structuredClone(bus.content)
  content.graphs.items[0].title = 'Changed'
  content.concepts.items[0].name = ''
  await call('/maps/bus/content', { content, baseUpdatedAt: bus.updatedAt })
  await call('/maps/bus/content', { content, baseUpdatedAt: bus.updatedAt })
  await call('/maps/pressure/redraft')
  await call('/me/sessions/end-others')

  const { audit, notifications, maps, sessions } = store.data
  assert.ok(audit.length > 8)
  for (const a of audit) {
    covered('action', a.action)
    if (a.detail) covered(a.action.startsWith('Signed ') && a.action !== 'Signed out other sessions' ? 'device' : 'detail', a.detail)
  }
  for (const n of notifications) covered('note', n.title)
  for (const f of maps.flatMap((m) => m.versions.at(-1)!.flags)) covered('flag', f.message)
  for (const s of sessions) covered('device', s.device)
  covered('device', describeDevice('Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537'))
})
