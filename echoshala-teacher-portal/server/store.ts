// Development persistence: one JSON file. Replace this class with a Supabase
// adapter that offers the same `data` / `save` behaviour before a real pilot.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { EchoMap } from '../shared/echomap.ts'
import { DEFAULT_SETTINGS, NOTIFICATION_CATEGORIES, type ActivityKind, type AuditEntry, type DataRequest, type LessonCompletion, type NotificationCategory, type PortalNotification, type Student, type StudentQuestion, type Teacher } from '../shared/portal.ts'
import { mockCompletions, mockSignUps, toRegistration } from './data/registrations.ts'
import { register } from './students.ts'

export interface LessonJob { id: string; mapId: string; version: number; status: 'queued'; at: string }
export interface StoredSession { id: string; tokenHash: string; teacherId: string; expiresAt: number; createdAt: string; lastSeenAt: string; device: string }

export interface Database {
  teachers: (Teacher & { passwordHash: string })[]
  sessions: StoredSession[]
  maps: EchoMap[]
  students: Student[]
  completions: LessonCompletion[]
  questions: StudentQuestion[]
  notifications: PortalNotification[]
  requests: DataRequest[]
  lessonJobs: LessonJob[]
  audit: AuditEntry[]
}

/** Notifications for things already in the data, so the list matches real records. */
export function initialNotifications(db: Database): PortalNotification[] {
  return db.teachers.flatMap((teacher) => {
    const make = (category: NotificationCategory, title: string, link: string, at: string): PortalNotification => ({ id: randomUUID(), teacherId: teacher.id, category, title, link, at, read: false })
    const mine = db.students.filter((s) => s.teacherIds.includes(teacher.id))
    return [
      ...db.questions.flatMap((q) => {
        const student = mine.find((s) => s.id === q.studentId)
        return student && q.status === 'Open' ? [make('questions', `${student.alias} asked a question`, '/questions', q.askedAt)] : []
      }),
      ...db.maps.flatMap((m) => {
        const v = m.versions.at(-1)!
        return v.status === 'Pending' ? [make('echomaps', `${v.reference.topic} is waiting for verification`, `/echomaps/${m.id}`, v.updatedAt)] : []
      }),
    ]
  })
}

type OldNotifications = Partial<Record<NotificationCategory | 'progress' | 'attention', boolean>>
function upgradeNotifications(old: OldNotifications = {}): Record<NotificationCategory, boolean> {
  const { progress, attention, ...rest } = old
  // Sign-up notices took the place of the two about student progress.
  const wanted = progress === undefined && attention === undefined ? true : Boolean(progress || attention)
  return { ...DEFAULT_SETTINGS.notifications, students: wanted, ...rest }
}

/** Brings a data file from an earlier version up to date. Safe to run every time. */
export function upgrade(old: Database & { assignments?: unknown }): Database {
  delete old.assignments
  for (const [i, t] of old.teachers.entries()) {
    old.teachers[i] = {
      ...t, grades: t.grades ?? [], experienceYears: t.experienceYears ?? null, school: t.school ?? '', access: t.access ?? 'teacher',
      status: t.status ?? 'Active', createdAt: t.createdAt ?? null,
      settings: { ...DEFAULT_SETTINGS, ...t.settings, notifications: upgradeNotifications(t.settings.notifications) },
    }
  }
  old.sessions = old.sessions.filter((s) => s.id)
  // Learning statuses and activity gave way to a record of finished lessons.
  const firstTime = !old.completions
  for (const [i, s] of old.students.entries()) {
    const { topics: _topics, activity: _activity, ...kept } = s as Student & { topics?: unknown; activity?: unknown }
    void [_topics, _activity]
    const mock = mockSignUps.find((m) => m.id === s.id && (s.synthetic ?? true))
    // Students saved before profiles existed stay "Not specified". Nothing is guessed.
    const student = {
      ...kept, grade: s.grade ?? null, accessibility: s.accessibility ?? null, synthetic: s.synthetic ?? true, teacherIds: s.teacherIds ?? old.teachers.map((t) => t.id),
      registeredAt: s.registeredAt ?? null, chapterId: s.chapterId ?? null,
    }
    if (firstTime && mock) {
      // A demonstration student gets their full mock name, unless the teacher has renamed them.
      if (mock.name.split(' ')[0] === s.alias) student.alias = mock.name
      Object.assign(student, { registeredAt: toRegistration(mock).registeredAt, chapterId: mock.chapterId })
    }
    old.students[i] = student
  }
  if (firstTime) {
    if (old.students.some((s) => s.synthetic)) for (const m of mockSignUps) register(old, toRegistration(m), m.chapterId)
    old.completions = mockCompletions().filter((c) => old.students.some((s) => s.id === c.studentId && s.synthetic))
  }
  old.requests ??= []
  old.notifications ??= initialNotifications(old)
  old.notifications = old.notifications.filter((n) => n.category === 'security' || NOTIFICATION_CATEGORIES.includes(n.category))
  return old
}

export class Store {
  data: Database
  #file: string | null
  constructor(file: string | null, seed: () => Database) {
    this.#file = file
    this.data = file && existsSync(file) ? upgrade(JSON.parse(readFileSync(file, 'utf8')) as Database) : seed()
    this.save()
  }
  save() {
    if (!this.#file) return
    mkdirSync(dirname(this.#file), { recursive: true })
    const temporary = `${this.#file}.tmp`
    writeFileSync(temporary, JSON.stringify(this.data), { mode: 0o600 })
    renameSync(temporary, this.#file)
  }
  log(teacher: Teacher, kind: ActivityKind, action: string, target: string, detail = '') {
    this.data.audit.push({ id: randomUUID(), at: new Date().toISOString(), by: teacher.name, teacherId: teacher.id, kind, action, target, detail })
  }
  /** Optional categories respect each teacher's settings. Security always gets through. */
  notify(teachers: Teacher[], category: PortalNotification['category'], title: string, link: string) {
    for (const teacher of teachers) {
      if (category !== 'security' && !teacher.settings.notifications[category]) continue
      this.data.notifications.push({ id: randomUUID(), teacherId: teacher.id, category, title, link, at: new Date().toISOString(), read: false })
    }
  }
}
