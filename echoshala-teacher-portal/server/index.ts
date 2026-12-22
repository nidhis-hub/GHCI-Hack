import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createProvider } from './ai/provider.ts'
import { buildApp } from './app.ts'
import { DEMO_PASSWORD, seed } from './data/seed.ts'
import { Store } from './store.ts'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
if (existsSync(path('../.env'))) process.loadEnvFile(path('../.env'))

const production = process.env.NODE_ENV === 'production'
const password = process.env.TEACHER_PASSWORD
if (production && !password) throw new Error('Set TEACHER_PASSWORD before running in production.')

const store = new Store(process.env.DATA_FILE || path('.data/db.json'), () => seed(password || DEMO_PASSWORD))
const app = buildApp({ store, ai: createProvider(process.env), production, showDemoLogin: !production && !password, staticDir: path('../dist') })
const address = await app.listen({ port: Number(process.env.PORT) || 8787, host: production ? '0.0.0.0' : '127.0.0.1' })
console.log(`EchoShala server ready at ${address}`)
