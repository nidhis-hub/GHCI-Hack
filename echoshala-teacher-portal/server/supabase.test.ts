// Checks the Supabase Auth adapter against a stand-in for its API. It shows that the
// right requests are sent and answers understood, not that a real project is set up.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test, type TestContext } from 'node:test'
import { supabaseIdentity } from './identity.ts'

const ID = '11111111-1111-4111-8111-111111111111'
const user = { id: ID, aud: 'authenticated', email: 'a@b.c', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }

async function stand(t: TestContext) {
  const seen: { route: string; key: unknown; body: Record<string, unknown> }[] = []
  const answers: Record<string, [number, object]> = {}
  const server = createServer((request, response) => {
    let body = ''
    request.on('data', (chunk) => { body += chunk }).on('end', () => {
      const route = `${request.method} ${request.url}`
      seen.push({ route, key: request.headers.apikey, body: body ? JSON.parse(body) : {} })
      const [status, value] = Object.entries(answers).find(([start]) => route.startsWith(start))?.[1] ?? [404, {}]
      response.writeHead(status, { 'Content-Type': 'application/json', 'X-Supabase-Api-Version': '2024-01-01' }).end(status === 204 ? undefined : JSON.stringify(value))
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => { server.closeAllConnections(); server.close() })
  const { port } = server.address() as { port: number }
  return { seen, answers, identity: supabaseIdentity(`http://127.0.0.1:${port}`, 'publishable', 'secret') }
}

test('sign-in returns the account and closes the Supabase session', async (t) => {
  const { seen, answers, identity } = await stand(t)
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const access_token = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: ID, exp: Math.floor(Date.now() / 1000) + 3600 })}.${part({})}`
  answers['POST /auth/v1/token?grant_type=password'] = [200, { access_token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, user }]
  answers['POST /auth/v1/logout'] = [204, {}]
  assert.equal(await identity.check('a@b.c', 'pw'), ID)
  assert.deepEqual(seen.map((s) => [s.route, s.key]), [['POST /auth/v1/token?grant_type=password', 'publishable'], ['POST /auth/v1/logout?scope=local', 'publishable']])
})

test('a wrong password is not an error; a failing service is', async (t) => {
  t.mock.method(console, 'error', () => {})
  const { answers, identity } = await stand(t)
  answers['POST /auth/v1/token'] = [400, { code: 'invalid_credentials', message: 'Invalid login credentials' }]
  assert.equal(await identity.check('a@b.c', 'pw'), null)
  answers['POST /auth/v1/token'] = [429, { code: 'over_request_rate_limit', message: 'Slow down' }]
  await assert.rejects(identity.check('a@b.c', 'pw'), { status: 429 })
  answers['POST /auth/v1/token'] = [500, { code: 'unexpected_failure', message: 'Broken' }]
  await assert.rejects(identity.check('a@b.c', 'pw'), { status: 502 })
})

test('reset: link requested, token checked and closed, password changed with the secret key', async (t) => {
  const { seen, answers, identity } = await stand(t)
  answers['POST /auth/v1/recover'] = [200, {}]
  answers['GET /auth/v1/user'] = [200, user]
  answers['POST /auth/v1/logout'] = [204, {}]
  answers[`PUT /auth/v1/admin/users/${ID}`] = [200, user]
  await identity.sendReset('a@b.c', 'https://portal.example/reset-password')
  assert.match(decodeURIComponent(seen[0].route), /redirect_to=https:\/\/portal\.example\/reset-password/)
  assert.equal(await identity.redeemReset('link-token'), ID)
  assert.equal(seen.at(-1)!.route, 'POST /auth/v1/logout?scope=global')
  await identity.setPassword(ID, 'a-new-long-password')
  assert.equal(seen.at(-1)!.key, 'secret')
  assert.deepEqual(seen.at(-1)!.body, { password: 'a-new-long-password' })
  answers['GET /auth/v1/user'] = [403, { code: 'session_not_found', message: 'Session not found' }]
  assert.equal(await identity.redeemReset('link-token'), null)
})
