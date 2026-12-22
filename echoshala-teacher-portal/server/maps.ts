// EchoMap lifecycle rules. Only this file changes a map's status.
import { randomUUID } from 'node:crypto'
import { SECTION_KEYS, SECTION_LABELS, type EchoMap, type EchoMapContent, type Flag, type MapVersion, type Reference, type SectionKey, type SectionReview } from '../shared/echomap.ts'
import type { MapSummary } from '../shared/portal.ts'
import { refreshFlags, runRules } from './checker.ts'
import { HttpError } from './errors.ts'

const now = () => new Date().toISOString()
const blank = (): SectionReview => ({ state: 'unreviewed', comment: '', by: null, at: null })
export const freshReviews = () => Object.fromEntries(SECTION_KEYS.map((k) => [k, blank()])) as Record<SectionKey, SectionReview>

export const latest = (map: EchoMap): MapVersion => map.versions.at(-1)!
export const published = (map: EchoMap): MapVersion | null => map.versions.findLast((v) => v.status === 'Approved') ?? null
export const openFlags = (v: MapVersion, section?: SectionKey) => v.flags.filter((f) => !f.dismissed && (!section || f.section === section))
const isClosed = (v: MapVersion) => v.status === 'Approved' || v.status === 'Rejected'

export function createMap(input: { reference: Reference; passage: string; content: EchoMapContent; aiFlags: Flag[]; generator: MapVersion['generator'] }): EchoMap {
  const at = now()
  return {
    id: randomUUID().slice(0, 8),
    synthetic: input.generator.mode === 'sample',
    versions: [{
      version: 1, status: 'Pending', reference: input.reference, passage: input.passage, content: input.content,
      flags: [...runRules(input.content, input.passage), ...input.aiFlags], reviews: freshReviews(), generator: input.generator,
      generatedAt: at, updatedAt: at, verifiedBy: null, approvedAt: null, rejectionReason: null,
    }],
  }
}

export function summarise(map: EchoMap): MapSummary {
  const v = latest(map)
  return {
    id: map.id, reference: v.reference, status: v.status, version: v.version, publishedVersion: published(map)?.version ?? null,
    generatedAt: v.generatedAt, updatedAt: v.updatedAt, openFlags: openFlags(v).length, synthetic: map.synthetic, mode: v.generator.mode,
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

export function changedSections(a: EchoMapContent, b: EchoMapContent): SectionKey[] {
  return SECTION_KEYS.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))
}

export function saveContent(map: EchoMap, content: EchoMapContent, baseUpdatedAt: string): { changed: SectionKey[]; newVersion: boolean } {
  let v = latest(map)
  if (v.updatedAt !== baseUpdatedAt) throw new HttpError(409, 'This EchoMap changed since you opened it. Reload the page, then make your edits again.')
  const changed = changedSections(v.content, content)
  if (!changed.length) return { changed, newVersion: false }

  const newVersion = isClosed(v)
  if (newVersion) {
    // The closed version is never modified, so students keep the approved one.
    v = { ...structuredClone(v), version: v.version + 1, reviews: v.status === 'Approved' ? structuredClone(v.reviews) : freshReviews(), verifiedBy: null, approvedAt: null, rejectionReason: null }
    map.versions.push(v)
  }
  v.content = content
  for (const key of changed) v.reviews[key] = { ...blank(), comment: v.reviews[key].comment }
  v.flags = refreshFlags(content, v.passage, v.flags)
  touch(v)
  if (newVersion) v.status = 'Pending'
  return { changed, newVersion }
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
  touch(v)
}

export function applyRedraft(map: EchoMap, baseUpdatedAt: string, content: EchoMapContent, sections: SectionKey[], aiFlags: Flag[]) {
  const v = open(map)
  if (v.updatedAt !== baseUpdatedAt) throw new HttpError(409, 'The EchoMap was edited while the AI was working, so the redraft was not used. Your edits are safe.')
  v.content = content
  for (const key of sections) v.reviews[key] = { ...blank(), comment: v.reviews[key].comment }
  const kept = v.flags.filter((f) => !(f.origin === 'ai' && sections.includes(f.section)))
  v.flags = [...refreshFlags(content, v.passage, kept), ...aiFlags.filter((f) => sections.includes(f.section))]
  touch(v)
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
