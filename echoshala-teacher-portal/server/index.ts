import { mkdirSync } from 'node:fs'
import { createChecker, createProvider } from './ai/provider.ts'
import { buildApp } from './app.ts'
import { env, open, options, path, production } from './config.ts'
import { DEMO_PASSWORD, seed, seedPins } from './data/seed.ts'
import { migrate, pendingMigrations } from './db/migrate.ts'

if (production && !env.PORTAL_URL) throw new Error('Set PORTAL_URL to the address where teachers open the portal.')
mkdirSync(path('.data'), { recursive: true })
const settings = options()
const { db, identity, store, hosted } = await open()
if (hosted) {
  // A hosted database is changed only on purpose, with the db commands.
  const pending = await pendingMigrations(db)
  if (pending.length) throw new Error(`The database is not up to date. Run: npm run db:migrate (waiting: ${pending.join(', ')})`)
} else {
  await migrate(db)
  await seed(db, identity, { password: env.TEACHER_PASSWORD || DEMO_PASSWORD, heartApproved: true })
  await seedPins(db, identity)
}

const app = buildApp({ ...settings, db, identity, store, ai: createProvider(env), checker: createChecker(env), production, showDemoLogin: !hosted && !env.TEACHER_PASSWORD, staticDir: path('../dist'), portalUrl: env.PORTAL_URL })
app.addHook('onClose', () => db.close())
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void app.close().finally(() => process.exit()))
const address = await app.listen({ port: Number(env.PORT) || 8787, host: production ? '0.0.0.0' : '127.0.0.1' })
console.log(`EchoShala server ready at ${address}`)
