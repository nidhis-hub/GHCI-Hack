import { STATUSES, type EchoMap, type EchoMapContent, type Flag, type MapStatus, type MapVersion, type Reference, type SectionKey, type SectionReview } from '../../shared/echomap.ts'
import type { Dashboard, Language, MapFilters, MapPage, MapSummary } from '../../shared/portal.ts'
import { iso, isoOrNull, type Sql } from '../db/database.ts'

interface VersionRow {
  version: number; schema_version: number; status: MapStatus
  subject: string; chapter_number: number; chapter_name: string; topic: string; textbook: string; page: string
  passage: string; languages: Language[]; content: EchoMapContent; flags: Flag[]; reviews: Record<SectionKey, SectionReview>; generator: MapVersion['generator']
  generated_at: Date; updated_at: Date; submitted_by: string | null; submitted_at: Date | null; verified_by: string | null; approved_at: Date | null; rejection_reason: string | null
}
type ReferenceRow = Pick<VersionRow, 'subject' | 'chapter_number' | 'chapter_name' | 'topic' | 'textbook' | 'page'>
const toReference = (r: ReferenceRow): Reference => ({ subject: r.subject, chapterNumber: r.chapter_number, chapterName: r.chapter_name, topic: r.topic, textbook: r.textbook, page: r.page })

const toVersion = (r: VersionRow): MapVersion => ({
  version: r.version, schemaVersion: r.schema_version, status: r.status, reference: toReference(r), passage: r.passage, languages: r.languages,
  content: r.content, flags: r.flags, reviews: r.reviews, generator: r.generator, generatedAt: iso(r.generated_at), updatedAt: iso(r.updated_at),
  submittedBy: r.submitted_by, submittedAt: isoOrNull(r.submitted_at), verifiedBy: r.verified_by, approvedAt: isoOrNull(r.approved_at), rejectionReason: r.rejection_reason,
})

/** With `lock`, a second change to the same EchoMap waits until this one is saved. */
export async function loadMap(sql: Sql, id: string, lock = false): Promise<EchoMap | null> {
  const [map] = await sql.query<{ synthetic: boolean }>(`select synthetic from echomaps where id = $1${lock ? ' for update' : ''}`, [id])
  if (!map) return null
  const versions = await sql.query<VersionRow>('select * from echomap_versions where map_id = $1 order by version', [id])
  return { id, synthetic: map.synthetic, versions: versions.map(toVersion) }
}

const COLUMNS = ['map_id', 'version', 'schema_version', 'status', 'subject', 'chapter_number', 'chapter_name', 'topic', 'textbook', 'page', 'passage', 'languages', 'content', 'flags', 'reviews', 'generator',
  'generated_at', 'updated_at', 'submitted_by', 'submitted_at', 'verified_by', 'approved_at', 'rejection_reason']
const UPSERT = `insert into echomap_versions (${COLUMNS.join(', ')}) values (${COLUMNS.map((_, i) => `$${i + 1}`).join(', ')})
  on conflict (map_id, version) do update set ${COLUMNS.slice(2).map((c) => `${c} = excluded.${c}`).join(', ')}`

/** Saves the latest version. Earlier versions are closed, and the database refuses to change them. */
export async function saveLatest(sql: Sql, map: EchoMap): Promise<void> {
  const v = map.versions.at(-1)!
  const r = v.reference
  await sql.query(UPSERT, [map.id, v.version, v.schemaVersion, v.status, r.subject, r.chapterNumber, r.chapterName, r.topic, r.textbook, r.page, v.passage, v.languages,
    JSON.stringify(v.content), JSON.stringify(v.flags), JSON.stringify(v.reviews), JSON.stringify(v.generator), v.generatedAt, v.updatedAt, v.submittedBy, v.submittedAt, v.verifiedBy, v.approvedAt, v.rejectionReason])
}

/** Links the map to the catalogue topic with the same name, if there is exactly one. */
export async function addMap(sql: Sql, map: EchoMap, createdBy: string, topicId?: string | null): Promise<void> {
  const { subject, topic } = map.versions[0].reference
  await sql.query(
    `insert into echomaps (id, synthetic, created_by, topic_id, created_at) values ($1, $2, $3, coalesce($4::uuid,
       (select min(l.id::text)::uuid from topics l join chapters c on c.id = l.chapter_id where lower(l.title) = lower($5) and lower(c.subject) = lower($6) having count(*) = 1)), $7)`,
    [map.id, map.synthetic, createdBy, topicId ?? null, topic, subject, map.versions[0].generatedAt])
  await saveLatest(sql, map)
}

/**
 * Students reach a lesson through its topic, so an approved map needs one. If the catalogue has none
 * by that name, the chapter and topic the teacher typed are added. The chapter number stays empty
 * until someone has checked it against the textbook.
 */
export async function ensureTopic(sql: Sql, map: EchoMap): Promise<void> {
  const { subject, chapterName, topic } = map.versions.at(-1)!.reference
  const [{ topic_id }] = await sql.query<{ topic_id: string | null }>('select topic_id from echomaps where id = $1', [map.id])
  if (topic_id) return
  // Two approvals at once must not add the same chapter twice.
  await sql.query("select pg_advisory_xact_lock(hashtext('catalogue'))")
  const [known] = await sql.query<{ id: string }>('select id from chapters where lower(subject) = lower($1) and lower(name) = lower($2)', [subject, chapterName])
  const chapter = known ?? (await sql.query<{ id: string }>('insert into chapters (id, subject, name, position) select gen_random_uuid(), $1, $2, coalesce(max(position), 0) + 1 from chapters returning id', [subject, chapterName]))[0]
  const [same] = await sql.query<{ id: string }>('select id from topics where chapter_id = $1 and lower(title) = lower($2)', [chapter.id, topic])
  const found = same ?? (await sql.query<{ id: string }>('insert into topics (id, chapter_id, position, title) select gen_random_uuid(), $1, coalesce(max(position), 0) + 1, $2 from topics where chapter_id = $1 returning id', [chapter.id, topic]))[0]
  await sql.query('update echomaps set topic_id = $2 where id = $1', [map.id, found.id])
}

interface SummaryRow extends ReferenceRow {
  id: string; status: MapStatus; version: number; published_version: number | null; generated_at: Date; updated_at: Date; open_flags: number; synthetic: boolean; mode: MapSummary['mode']
}
const toSummary = (r: SummaryRow): MapSummary => ({
  id: r.id, reference: toReference(r), status: r.status, version: r.version, publishedVersion: r.published_version,
  generatedAt: iso(r.generated_at), updatedAt: iso(r.updated_at), openFlags: r.open_flags, synthetic: r.synthetic, mode: r.mode,
})

export const SORTS = {
  date: 'updated_at desc, id',
  chapter: 'chapter_number, updated_at desc, id',
  status: `array_position(array[${STATUSES.map((s) => `'${s}'`).join(', ')}], status), updated_at desc, id`,
} as const

export interface MapQuery { q: string; subject: string; textbook: string; status: string; sort: keyof typeof SORTS; page: number; size: number }

export async function findMaps(sql: Sql, { q, subject, textbook, status, sort, page, size }: MapQuery): Promise<MapPage> {
  // A number finds that chapter. Anything else is looked for in the chapter name and topic.
  const chapter = /^\d{1,4}$/.test(q) ? Number(q) : null
  const where = `($1 = '' or case when $2::int is null then position(lower($1) in lower(chapter_name || ' ' || topic)) > 0 else chapter_number = $2 end)
    and ($3 = '' or subject = $3) and ($4 = '' or textbook = $4) and ($5 = '' or status = $5)`
  const params = [q, chapter, subject, textbook, status]
  const [{ total }] = await sql.query<{ total: number }>(`select count(*)::int as total from echomap_library where ${where}`, params)
  const pages = Math.max(1, Math.ceil(total / size))
  const current = Math.min(page, pages)
  const rows = await sql.query<SummaryRow>(`select * from echomap_library where ${where} order by ${SORTS[sort]} limit $6 offset $7`, [...params, size, (current - 1) * size])
  return { items: rows.map(toSummary), total, page: current, pages }
}

export async function mapFilters(sql: Sql): Promise<MapFilters> {
  const [row] = await sql.query<MapFilters>(
    `select coalesce(array_agg(distinct subject order by subject), '{}') as subjects, coalesce(array_agg(distinct textbook order by textbook), '{}') as textbooks, coalesce(bool_or(synthetic), false) as demo from echomap_library`)
  return row
}

export async function countMaps(sql: Sql): Promise<Dashboard['counts']> {
  const rows = await sql.query<{ status: MapStatus; n: number }>('select status, count(*)::int as n from echomap_library group by status')
  const count = (status: MapStatus) => rows.find((r) => r.status === status)?.n ?? 0
  return {
    total: rows.reduce((sum, r) => sum + r.n, 0), Pending: count('Pending'), 'In Review': count('In Review'), 'Needs Revision': count('Needs Revision'),
    Approved: count('Approved'), Rejected: count('Rejected'),
  }
}

/** Ordered lists for the dashboard. `approved` counts a map even when a newer version is being edited. */
export async function latestMaps(sql: Sql, by: 'changed' | 'generated' | 'approved', limit: number): Promise<MapSummary[]> {
  const order = { changed: 'updated_at desc, id', generated: 'generated_at desc, id', approved: 'published_at desc, id' }[by]
  return (await sql.query<SummaryRow>(`select * from echomap_library ${by === 'approved' ? 'where published_version is not null' : ''} order by ${order} limit $1`, [limit])).map(toSummary)
}

export interface Published { id: string; topicId: string | null; version: MapVersion }

/** The only content students may receive: the last approved version of each map. */
export async function publishedMaps(sql: Sql): Promise<Published[]> {
  const rows = await sql.query<VersionRow & { map_id: string; topic_id: string | null }>(
    `select distinct on (v.map_id) v.*, m.topic_id from echomap_versions v join echomaps m on m.id = v.map_id where v.status = 'Approved' order by v.map_id, v.version desc`)
  return rows.map((r) => ({ id: r.map_id, topicId: r.topic_id, version: toVersion(r) }))
}
