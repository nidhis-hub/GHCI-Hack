import { readdirSync, readFileSync } from 'node:fs'
import type { Database } from './database.ts'

const folder = new URL('../../supabase/migrations/', import.meta.url)
const files = () => readdirSync(folder).filter((f) => f.endsWith('.sql')).sort()

export async function pendingMigrations(db: Database): Promise<string[]> {
  const [{ found }] = await db.query<{ found: boolean }>("select to_regclass('portal_meta.migrations') is not null as found")
  const done = found ? (await db.query<{ name: string }>('select name from portal_meta.migrations')).map((r) => r.name) : []
  return files().filter((f) => !done.includes(f))
}

/** Applies new files in order. Each one succeeds completely or leaves no trace. */
export async function migrate(db: Database): Promise<string[]> {
  await db.script('create schema if not exists portal_meta; create table if not exists portal_meta.migrations (name text primary key, applied_at timestamptz not null default now())')
  const pending = await pendingMigrations(db)
  for (const name of pending) {
    await db.script(`begin;\n${readFileSync(new URL(name, folder), 'utf8')}\ninsert into portal_meta.migrations (name) values ('${name}');\ncommit;`)
  }
  return pending
}
