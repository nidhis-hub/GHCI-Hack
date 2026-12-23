import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { en, type Key } from '../src/i18n/en.ts'
import { hi } from '../src/i18n/hi.ts'
import { mr } from '../src/i18n/mr.ts'
import { findTranslation, type Scope } from '../src/i18n/serverText.ts'
import { SECTION_LABELS } from '../shared/echomap.ts'
import { AI_FAILED } from './jobs.ts'
import { describeDevice } from './auth.ts'
import { samples } from './data/samples.ts'
import { ES, latest, map, start } from './testing.ts'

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
  const files = readdirSync(new URL('.', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && f !== 'testing.ts')
  const code = files.map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n')
  const errors = [...code.matchAll(/HttpError\(\d+, '([^']+)'\)/g), ...code.matchAll(/error: '([^']+)'/g)].map((m) => m[1]).filter((e) => !e.startsWith('Every demonstration student'))
  assert.ok(errors.length > 15)
  errors.forEach((e) => covered('error', e))
  for (const [, message] of code.matchAll(/add\('\w+', .*?, '(?:unsupported|missing|inconsistent|doubtful)', '([^']+)'\)/g)) covered('flag', message)
  for (const [, action] of code.matchAll(/log\(sql, \w+(?:\.\w+)?, '\w+', '([^']+)'/g)) covered('action', action)
  for (const [, note] of code.matchAll(/'(?:echomaps|ai|students|questions|security)', `([^`]+)`, /g)) covered('note', note.replace('${status}', 'Approved'))
  covered('error', AI_FAILED)
})

test('messages produced while the portal is used have a translation', async (t) => {
  const { db, call: send } = await start(t, { showDemoLogin: true })
  const call = async (url: string, payload: object = {}, method: 'POST' | 'PATCH' = 'POST') => {
    const { status, body } = await send(method, url, payload)
    if (status >= 400) covered('error', body.error)
    return body
  }
  await call('/demo/signup')
  await call('/echomaps/nothing/approve')
  await call('/teacher/questions/nothing/reply', { text: 'x' })
  await call('/teacher/students/nothing', { alias: 'X', grade: null, language: 'en', accessibility: null }, 'PATCH')
  await call('/echomaps/generate', { reference: {}, passage: 'short' })
  await call('/me/password', { current: 'x', next: 'short' })
  await call('/me', { school: 'Test', name: 'Test', settings: { theme: 'dark', textSize: 'large' } }, 'PATCH')
  await call(`/teacher/students/${ES(2)}`, { alias: 'New', grade: null, language: 'mr', accessibility: 'Blind' }, 'PATCH')
  await call(`/echomaps/${map.heart}/approve`)
  const flagged = await call(`/echomaps/${map.heart}/review`, { section: 'concepts', verified: true })
  assert.match(flagged.error, /open flag/)
  const [flag] = latest((await send('GET', `/echomaps/${map.heart}`)).body).flags
  await call(`/echomaps/${map.heart}/flag`, { flagId: flag.id, dismissed: true })
  await call(`/echomaps/${map.heart}/flag`, { flagId: flag.id, dismissed: false })
  await call(`/echomaps/${map.heart}/review`, { section: 'graphs', verified: true })
  await call(`/echomaps/${map.heart}/review`, { section: 'graphs', verified: false })
  const bus = latest((await send('GET', `/echomaps/${map.bus}`)).body)
  await call(`/echomaps/${map.bus}/approve`)
  const content = structuredClone(bus.content)
  content.graphs.items[0].title = 'Changed'
  content.concepts.items[0].name = ''
  await call(`/echomaps/${map.bus}`, { content, baseUpdatedAt: bus.updatedAt }, 'PATCH')
  await call(`/echomaps/${map.bus}`, { content, baseUpdatedAt: bus.updatedAt }, 'PATCH')
  await call(`/echomaps/${map.pressure}/redraft`)
  await call(`/echomaps/${map.pressure}/submit`)
  await call(`/echomaps/${map.well}/submit`)
  await call(`/echomaps/${map.well}/submit`)
  await call('/auth/password/reset', { token: 'x', next: 'a-new-long-password' })
  await call('/echomaps/generate', { reference: samples[0].reference, passage: samples[0].passage })
  await call('/me/sessions/end-others')

  const audit = await db.query<{ action: string; detail: string }>('select action, detail from audit_log')
  const notifications = await db.query<{ title: string }>('select title from notifications')
  const flags = await db.query<{ message: string }>("select f ->> 'message' as message from echomap_versions, jsonb_array_elements(flags) f")
  const sessions = await db.query<{ device: string }>('select device from portal_sessions')
  assert.ok(audit.length > 8)
  for (const a of audit) {
    covered('action', a.action)
    if (a.detail) covered(a.action.startsWith('Signed ') && a.action !== 'Signed out other sessions' ? 'device' : 'detail', a.detail)
  }
  for (const n of notifications) covered('note', n.title)
  for (const f of flags) covered('flag', f.message)
  for (const s of sessions) covered('device', s.device)
  covered('device', describeDevice('Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537'))
})
