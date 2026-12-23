// EchoMap lifecycle rules. Only this file changes a map's status.
import { randomUUID } from 'node:crypto'
import { SCHEMA_VERSION, SECTION_KEYS, SECTION_LABELS, type ContentChange, type EchoMap, type EchoMapContent, type Flag, type MapVersion, type Reference, type SectionKey, type SectionReview } from '../shared/echomap.ts'
import { diffContent, same } from '../shared/diff.ts'
import type { Language } from '../shared/portal.ts'
import { refreshFlags, runRules } from './checker.ts'
import { HttpError } from './errors.ts'

const now = () => new Date().toISOString()
const blank = (): SectionReview => ({ state: 'unreviewed', comment: '', by: null, at: null })
export const freshReviews = () => Object.fromEntries(SECTION_KEYS.map((k) => [k, blank()])) as Record<SectionKey, SectionReview>

export const latest = (map: EchoMap): MapVersion => map.versions.at(-1)!
export const published = (map: EchoMap): MapVersion | null => map.versions.findLast((v) => v.status === 'Approved') ?? null
export const openFlags = (v: MapVersion, section?: SectionKey) => v.flags.filter((f) => !f.dismissed && (!section || f.section === section))
const isClosed = (v: MapVersion) => v.status === 'Approved' || v.status === 'Rejected'

export function createMap(input: { reference: Reference; passage: string; languages: Language[]; content: EchoMapContent; aiFlags: Flag[]; generator: MapVersion['generator'] }): EchoMap {
  const at = now()
  return {
    id: randomUUID(),
    synthetic: input.generator.mode === 'sample',
    versions: [{
      version: 1, schemaVersion: SCHEMA_VERSION, status: 'Pending', reference: input.reference, passage: input.passage, languages: input.languages, content: input.content,
      flags: [...runRules(input.content, input.passage, input.languages), ...input.aiFlags], reviews: freshReviews(), generator: input.generator,
      generatedAt: at, updatedAt: at, submittedBy: null, submittedAt: null, verifiedBy: null, approvedAt: null, rejectionReason: null,
    }],
  }
}

function open(map: EchoMap): MapVersion {
  const v = latest(map)
  if (isClosed(v)) throw new HttpError(409, `This version is ${v.status.toLowerCase()}. Edit it to start a new version.`)
  return v
}

/** A map stays in Needs Revision until every section marked for changes has been dealt with. */
function touch(v: MapVersion) {
  v.updatedAt = now()
  v.status = SECTION_KEYS.some((k) => v.reviews[k].state === 'changes') ? 'Needs Revision' : 'In Review'
}

/** Compares values, not text: the database does not keep the order of fields. */
export function changedSections(a: EchoMapContent, b: EchoMapContent): SectionKey[] {
  return SECTION_KEYS.filter((k) => !same(a[k], b[k]))
}

export function saveContent(map: EchoMap, content: EchoMapContent, baseUpdatedAt: string): { changed: SectionKey[]; changes: ContentChange[]; newVersion: boolean } {
  let v = latest(map)
  if (v.updatedAt !== baseUpdatedAt) throw new HttpError(409, 'This EchoMap changed since you opened it. Reload the page, then make your edits again.')
  const changed = changedSections(v.content, content)
  if (!changed.length) return { changed, changes: [], newVersion: false }
  const changes = diffContent(v.content, content)

  const newVersion = isClosed(v)
  if (newVersion) {
    // The closed version is never modified, so students keep the approved one.
    v = { ...structuredClone(v), version: v.version + 1, schemaVersion: SCHEMA_VERSION, submittedBy: null, submittedAt: null, reviews: v.status === 'Approved' ? structuredClone(v.reviews) : freshReviews(), verifiedBy: null, approvedAt: null, rejectionReason: null }
    map.versions.push(v)
  }
  v.content = content
  for (const key of changed) v.reviews[key] = { ...blank(), comment: v.reviews[key].comment }
  v.flags = refreshFlags(content, v.passage, v.flags, v.languages)
  touch(v)
  if (newVersion) v.status = 'Pending'
  return { changed, changes, newVersion }
}

export function reviewSection(map: EchoMap, section: SectionKey, verified: boolean, by: string) {
  const v = open(map)
  const count = openFlags(v, section).length
  if (verified && count) throw new HttpError(409, `${SECTION_LABELS[section]} still has ${count} open ${count === 1 ? 'flag' : 'flags'}. Fix or dismiss ${count === 1 ? 'it' : 'them'} first.`)
  v.reviews[section] = { state: verified ? 'verified' : 'unreviewed', comment: v.reviews[section].comment, by, at: now() }
  touch(v)
}

export function setFlag(map: EchoMap, flagId: string, dismissed: boolean, by: string): Flag {
  const v = open(map)
  const flag = v.flags.find((f) => f.id === flagId)
  if (!flag) throw new HttpError(404, 'That flag no longer exists.')
  flag.dismissed = dismissed ? { by, at: now() } : null
  if (!dismissed && v.reviews[flag.section].state === 'verified') v.reviews[flag.section].state = 'unreviewed'
  touch(v)
  return flag
}

export function requestChanges(map: EchoMap, requests: { section: SectionKey; comment: string }[], by: string) {
  const v = open(map)
  for (const { section, comment } of requests) v.reviews[section] = { state: 'changes', comment, by, at: now() }
  // The draft goes back to its author, so it has to be submitted again.
  v.submittedBy = v.submittedAt = null
  touch(v)
}

export function applyRedraft(map: EchoMap, baseUpdatedAt: string, content: EchoMapContent, sections: SectionKey[], aiFlags: Flag[] | null): ContentChange[] {
  const v = open(map)
  if (v.updatedAt !== baseUpdatedAt) throw new HttpError(409, 'The EchoMap was edited while the AI was working, so the redraft was not used. Your edits are safe.')
  const changes = diffContent(v.content, content)
  v.content = content
  for (const key of sections) v.reviews[key] = { ...blank(), comment: v.reviews[key].comment }
  const kept = v.flags.filter((f) => !(f.origin === 'ai' && sections.includes(f.section)))
  v.flags = [...refreshFlags(content, v.passage, kept, v.languages), ...(aiFlags ?? []).filter((f) => sections.includes(f.section))]
  touch(v)
  return changes
}

/** Records a new check. `aiFlags` is null if no AI looked at it, and then its earlier findings stay. */
export function applyCheck(map: EchoMap, baseUpdatedAt: string, aiFlags: Flag[] | null) {
  const v = open(map)
  if (v.updatedAt !== baseUpdatedAt) throw new HttpError(409, 'This EchoMap changed while it was being checked. Check it again.')
  const decided = new Map(v.flags.map((f) => [f.id, f.dismissed]))
  const previous = aiFlags ? [...v.flags.filter((f) => f.origin === 'rule'), ...aiFlags.map((f) => ({ ...f, dismissed: decided.get(f.id) ?? null }))] : v.flags
  v.flags = refreshFlags(v.content, v.passage, previous, v.languages)
  // A section with a new open flag has to be looked at again.
  for (const k of SECTION_KEYS) if (v.reviews[k].state === 'verified' && openFlags(v, k).length) v.reviews[k].state = 'unreviewed'
  v.updatedAt = now()
}

/** Tells the other teachers a draft is ready. The same teacher may still review and approve it. */
export function submit(map: EchoMap, by: string) {
  const v = open(map)
  if (v.submittedAt) throw new HttpError(409, 'This version was already submitted for approval.')
  if (SECTION_KEYS.some((k) => v.reviews[k].state === 'changes')) throw new HttpError(409, 'Finish the requested changes before submitting.')
  touch(v)
  v.submittedBy = by
  v.submittedAt = v.updatedAt
}

export function reject(map: EchoMap, reason: string) {
  const v = open(map)
  v.status = 'Rejected'
  v.rejectionReason = reason
  v.updatedAt = now()
}

export function approve(map: EchoMap, by: string) {
  const v = open(map)
  const waiting = SECTION_KEYS.filter((k) => v.reviews[k].state !== 'verified')
  if (waiting.length) throw new HttpError(409, `Verify every section first. Still to do: ${waiting.map((k) => SECTION_LABELS[k]).join(', ')}.`)
  if (openFlags(v).length) throw new HttpError(409, 'Fix or dismiss every open flag first.')
  v.status = 'Approved'
  v.verifiedBy = by
  v.approvedAt = v.updatedAt = now()
}
