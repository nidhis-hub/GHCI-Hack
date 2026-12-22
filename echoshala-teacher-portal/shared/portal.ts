// Records shared between the server and the portal, other than EchoMaps.
import type { MapStatus, Reference } from './echomap.ts'

export const LANGUAGES = ['en', 'mr', 'hi'] as const
export type Language = (typeof LANGUAGES)[number]
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', mr: 'मराठी', hi: 'हिन्दी' }

export const GRADES = ['Class 8', 'Class 9', 'Class 10'] as const
export type Grade = (typeof GRADES)[number]

/** Optional notifications a teacher can turn off. Security notifications are always sent. */
export const NOTIFICATION_CATEGORIES = ['students', 'questions', 'echomaps', 'ai'] as const
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number]

export interface Settings {
  language: Language
  explanationLanguage: Language
  defaultSubject: string
  defaultGrade: Grade | ''
  dashboardFirst: 'echomaps' | 'students'
  density: 'comfortable' | 'compact'
  theme: 'system' | 'light' | 'dark'
  textSize: 'normal' | 'large' | 'largest'
  readable: boolean
  reduceMotion: boolean
  describeVisuals: boolean
  keepMessages: boolean
  notifications: Record<NotificationCategory, boolean>
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'en', explanationLanguage: 'mr', defaultSubject: '', defaultGrade: '', dashboardFirst: 'echomaps', density: 'comfortable',
  theme: 'system', textSize: 'normal', readable: false, reduceMotion: false, describeVisuals: false, keepMessages: false,
  notifications: { students: true, questions: true, echomaps: true, ai: true },
}

export interface Teacher {
  id: string
  email: string
  name: string
  role: string
  subjects: string
  grades: Grade[]
  experienceYears: number | null
  school: string
  /** Decides whose records the account can open. Never editable from the portal. */
  access: 'teacher' | 'admin'
  status: 'Active' | 'Suspended'
  createdAt: string | null
  settings: Settings
}

/** How a student uses EchoShala. It says nothing about ability and never affects progress. */
export const ACCESSIBILITY_PROFILES = ['Blind', 'Non-blind'] as const
export type AccessibilityProfile = (typeof ACCESSIBILITY_PROFILES)[number]

export interface Lesson {
  id: string
  title: string
  /** The EchoMap this lesson is made from, if there is one. */
  mapId: string | null
}

export interface Chapter {
  id: string
  name: string
  lessons: Lesson[]
}

/** What the Student Portal sends when a student signs up. */
export interface Registration {
  id: string
  name: string
  language: Language
  grade: Grade | null
  accessibility: AccessibilityProfile | null
  teacherIds: string[]
  registeredAt: string
  synthetic: boolean
}

/** One finished lesson. A student can finish each lesson only once. */
export interface LessonCompletion {
  studentId: string
  lessonId: string
  at: string
}

export interface ChapterProgress {
  /** null until the student opens their first chapter. */
  chapter: string | null
  done: number
  total: number
  percent: number
}

export interface Student {
  id: string
  /** The name the student signed up with. */
  alias: string
  avatarUrl: string | null
  language: Language
  grade: Grade | null
  /** null means nobody has recorded it yet, shown as "Not specified". */
  accessibility: AccessibilityProfile | null
  teacherIds: string[]
  synthetic: boolean
  registeredAt: string | null
  /** The chapter the student is working on now. */
  chapterId: string | null
}

export type StudentRecord = Student & { progress: ChapterProgress }

/** Whether one approved lesson can be used without sight. */
export interface TopicMaterials {
  topic: string
  mapId: string
  version: number
  items: { name: string; gaps: string[] }[]
  explanationsInLanguage: boolean
}

export interface StudentDetail {
  student: StudentRecord
  completed: { lesson: string; chapter: string; at: string }[]
  /** Only filled for students whose profile is Blind. */
  materials: TopicMaterials[]
}

export interface StudentQuestion {
  id: string
  studentId: string
  question: string
  topic: string | null
  mapId: string | null
  askedAt: string
  routing: 'borderline' | 'uncertain'
  status: 'Open' | 'Answered'
  response: { text: string; by: string; at: string } | null
}

export type ActivityKind = 'security' | 'profile' | 'settings' | 'privacy' | 'students' | 'echomaps' | 'questions'

export interface AuditEntry {
  id: string
  at: string
  by: string
  teacherId?: string
  kind?: ActivityKind
  action: string
  target: string
  detail: string
}

export interface PortalNotification {
  id: string
  teacherId: string
  category: NotificationCategory | 'security'
  title: string
  link: string
  at: string
  read: boolean
}

export interface SessionInfo {
  id: string
  device: string
  createdAt: string
  lastSeenAt: string
  current: boolean
}

export interface DataRequest {
  id: string
  teacherId: string
  kind: 'correction' | 'deletion'
  detail: string
  status: 'Waiting for an administrator' | 'Withdrawn'
  at: string
}

export interface MapSummary {
  id: string
  reference: Reference
  status: MapStatus
  version: number
  publishedVersion: number | null
  generatedAt: string
  updatedAt: string
  openFlags: number
  synthetic: boolean
  mode: 'live' | 'sample'
}

export interface Dashboard {
  counts: Record<MapStatus, number> & { total: number }
  recent: MapSummary[]
  students: StudentRecord[]
  openQuestions: number
}
