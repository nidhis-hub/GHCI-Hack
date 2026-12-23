// One small interface over PostgreSQL. Hosted: Supabase, through DATABASE_URL.
// Development and tests: PGlite, which is PostgreSQL running inside Node.
import { readFileSync } from 'node:fs'
import pg from 'pg'

export interface Sql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>
}
export interface Database extends Sql {
  /** Everything inside succeeds together, or nothing is saved. Use only the `sql` it is given. */
  tx<T>(run: (sql: Sql) => Promise<T>): Promise<T>
  /** Runs a file of several statements. */
  script(text: string): Promise<void>
  close(): Promise<void>
}

export function connect(url: string, caFile?: string): Database {
  const address = new URL(url)
  const local = ['localhost', '127.0.0.1'].includes(address.hostname)
  // sslmode in the address would override the settings below.
  address.searchParams.delete('sslmode')
  if (!local && !caFile) console.warn('DATABASE_CA_FILE is not set: the database connection is encrypted, but the server’s identity is not checked.')
  const pool = new pg.Pool({
    connectionString: address.href, max: 10, connectionTimeoutMillis: 10_000,
    ssl: local ? false : caFile ? { ca: readFileSync(caFile, 'utf8') } : { rejectUnauthorized: false },
  })
  pool.on('error', (error) => console.error('Idle database connection failed:', error.message))
  return {
    query: async <T>(text: string, params?: unknown[]) => (await pool.query(text, params)).rows as T[],
    async tx(run) {
      const client = await pool.connect()
      let broken: Error | undefined
      try {
        await client.query('begin')
        const result = await run({ query: async <T>(text: string, params?: unknown[]) => (await client.query(text, params)).rows as T[] })
        await client.query('commit')
        return result
      } catch (error) {
        await client.query('rollback').catch((e: Error) => { broken = e })
        throw error
      } finally {
        client.release(broken)
      }
    },
    script: async (text) => void (await pool.query(text)),
    close: () => pool.end(),
  }
}

/** `folder` keeps the data between runs. Without it the database lives in memory. */
export async function embedded(folder?: string, snapshot?: Blob): Promise<Database & { snapshot(): Promise<Blob> }> {
  const { PGlite } = await import('@electric-sql/pglite')
  const db = await PGlite.create({ dataDir: folder, loadDataDir: snapshot })
  return {
    query: async <T>(text: string, params?: unknown[]) => (await db.query<T>(text, params)).rows,
    tx: (run) => db.transaction((t) => run({ query: async <T>(text: string, params?: unknown[]) => (await t.query<T>(text, params)).rows })),
    script: async (text) => void (await db.exec(text)),
    close: () => db.close(),
    snapshot: () => db.dumpDataDir('none'),
  }
}

/**
 * Runs queries as the restricted database role, so Row Level Security decides which
 * students are visible. Call it inside `tx`.
 */
export async function asTeacher<T>(sql: Sql, teacherId: string, run: () => Promise<T>): Promise<T> {
  await sql.query("select set_config('app.teacher_id', $1, true)", [teacherId])
  await sql.query('set local role portal_teacher')
  const result = await run()
  await sql.query('reset role')
  return result
}

/** The same for a student: their own records, and approved lessons. Call it inside `tx`. */
export async function asStudent<T>(sql: Sql, studentId: string, run: () => Promise<T>): Promise<T> {
  await sql.query("select set_config('app.student_id', $1, true)", [studentId])
  await sql.query('set local role portal_student')
  const result = await run()
  await sql.query('reset role')
  return result
}

export const iso = (value: Date) => value.toISOString()
export const isoOrNull = (value: Date | null) => value && value.toISOString()
