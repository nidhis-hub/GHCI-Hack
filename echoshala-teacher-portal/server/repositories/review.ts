// The records kept about an EchoMap besides its content: verification reports, edits,
// decisions and calls to the AI. All of them only grow.
import type { ContentChange, Decision, EchoMap, Edit, SectionKey, VerificationReport } from '../../shared/echomap.ts'
import type { Teacher } from '../../shared/portal.ts'
import type { Attempt } from '../ai/pipeline.ts'
import { iso, type Sql } from '../db/database.ts'
import { openFlags } from '../maps.ts'
import { runChecks } from '../report.ts'

export async function addReport(sql: Sql, map: EchoMap, by: string, aiStatus: VerificationReport['aiStatus'], checker: string | null): Promise<void> {
  const v = map.versions.at(-1)!
  const open = openFlags(v)
  await sql.query('insert into verification_reports (map_id, version, requested_by, ai_status, checker, checks, flags) values ($1, $2, $3, $4, $5, $6, $7)',
    [map.id, v.version, by, aiStatus, aiStatus === 'checked' ? checker : null, JSON.stringify(runChecks(v, aiStatus)), JSON.stringify(open)])
}

interface ReportRow { id: string; version: number; created_at: Date; edited_since: boolean; requested_by: string; ai_status: VerificationReport['aiStatus']; checker: string | null; checks: VerificationReport['checks']; flags: unknown[] }
export async function reportsOf(sql: Sql, map: EchoMap): Promise<VerificationReport[]> {
  const latest = map.versions.at(-1)!
  const rows = await sql.query<ReportRow>(`select r.*, exists (select 1 from echomap_edit_history e where e.map_id = r.map_id and e.version = r.version and e.created_at > r.created_at) as edited_since
     from verification_reports r where map_id = $1 order by seq desc`, [map.id])
  return rows.map((r) => ({
    id: r.id, version: r.version, at: iso(r.created_at), by: r.requested_by, aiStatus: r.ai_status, checker: r.checker, checks: r.checks, flags: r.flags.length,
    current: r.version === latest.version && !r.edited_since,
  }))
}

export async function addEdits(sql: Sql, map: EchoMap, changes: ContentChange[], editor: Teacher, origin: Edit['origin']): Promise<void> {
  const { version } = map.versions.at(-1)!
  await sql.query(
    `insert into echomap_edit_history (map_id, version, section, item_id, item_name, change, field, before, after, editor_id, editor_name, origin)
     select $1, $2, c ->> 'section', c ->> 'itemId', c ->> 'itemName', c ->> 'change', c ->> 'field', c -> 'before', c -> 'after', $4, $5, $6
     from jsonb_array_elements($3::jsonb) with ordinality as x (c, n) order by n`,
    [map.id, version, JSON.stringify(changes), editor.id, editor.name, origin])
}

interface EditRow { id: string; version: number; section: SectionKey; item_id: string; item_name: string; change: Edit['change']; field: string; before: unknown; after: unknown; editor_name: string; origin: Edit['origin']; created_at: Date }
export async function editsOf(sql: Sql, mapId: string, page: number, size: number): Promise<{ items: Edit[]; total: number }> {
  const [{ total }] = await sql.query<{ total: number }>('select count(*)::int as total from echomap_edit_history where map_id = $1', [mapId])
  const rows = await sql.query<EditRow>('select * from echomap_edit_history where map_id = $1 order by seq desc limit $2 offset $3', [mapId, size, (page - 1) * size])
  return {
    total,
    items: rows.map((r) => ({ id: r.id, version: r.version, section: r.section, itemId: r.item_id, itemName: r.item_name, change: r.change, field: r.field, before: r.before, after: r.after, by: r.editor_name, origin: r.origin, at: iso(r.created_at) })),
  }
}

export async function addDecision(sql: Sql, map: EchoMap, teacher: Teacher, decision: Decision['decision'], reason = '', sections: Decision['sections'] = []): Promise<void> {
  await sql.query('insert into approval_logs (map_id, version, decision, sections, reason, teacher_id, by_name) values ($1, $2, $3, $4, $5, $6, $7)',
    [map.id, map.versions.at(-1)!.version, decision, JSON.stringify(sections), reason, teacher.id, teacher.name])
}

interface DecisionRow { id: string; version: number; decision: Decision['decision']; sections: Decision['sections']; reason: string; by_name: string; created_at: Date }
export const decisionsOf = async (sql: Sql, mapId: string): Promise<Decision[]> =>
  (await sql.query<DecisionRow>('select * from approval_logs where map_id = $1 order by seq desc', [mapId]))
    .map((r) => ({ id: r.id, version: r.version, decision: r.decision, sections: r.sections, reason: r.reason, by: r.by_name, at: iso(r.created_at) }))

export async function addAttempts(sql: Sql, attempts: Attempt[], about: { jobId?: string; mapId?: string }): Promise<void> {
  for (const a of attempts) {
    await sql.query('insert into ai_attempts (job_id, map_id, purpose, provider, model, attempt, outcome, detail, milliseconds) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
      [about.jobId ?? null, about.mapId ?? null, a.purpose, a.provider, a.model, a.attempt, a.outcome, a.detail, a.milliseconds])
  }
}
