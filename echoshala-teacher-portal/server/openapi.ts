// npm run docs:api: writes docs/openapi.json from the routes themselves.
import { writeFileSync } from 'node:fs'
import { PREFIX, buildApp } from './app.ts'
import { path } from './config.ts'
import { embedded } from './db/database.ts'
import { migrate } from './db/migrate.ts'
import { localIdentity } from './identity.ts'

const db = await embedded()
await migrate(db)
const app = buildApp({ db, identity: await localIdentity(db, () => {}), ai: null, studentAppKey: 'x'.repeat(32) })
const response = await app.inject({ url: `${PREFIX}/docs/json` })
if (response.statusCode !== 200) throw new Error(`The description could not be made: ${response.statusCode}`)
const spec = response.json() as { paths: Record<string, object> }
writeFileSync(path('../docs/openapi.json'), JSON.stringify(spec, null, 2) + '\n')
console.log(`docs/openapi.json: ${Object.values(spec.paths).reduce((n, p) => n + Object.keys(p).length, 0)} operations`)
await app.close()
await db.close()
