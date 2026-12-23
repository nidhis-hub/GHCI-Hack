// Records shared between the server and the portal, other than EchoMaps. Each one is
// a schema: the server checks what it sends against it, and the API documentation is
// made from it.
import { z } from 'zod'

export const LANGUAGES = ['en', 'mr', 'hi'] as const
export type Language = (typeof LANGUAGES)[number]
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', mr: 'मराठी', hi: 'हिन्दी' }
const language = z.enum(LANGUAGES)
const when = z.string().describe('ISO 8601 date and time')
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const GRADES = ['Class 8', 'Class 9', 'Class 10'] as const
export type Grade = (typeof GRADES)[number]

/** Optional notifications a teacher can turn off. Security notifications are always sent. */
export const NOTIFICATION_CATEGORIES = ['students', 'questions', 'echomaps', 'ai'] as const
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number]

export const settingsSchema = z.object({
  language, explanationLanguage: language, defaultSubject: z.string().trim().max(80), defaultGrade: z.enum(['', ...GRADES]),
  dashboardFirst: z.enum(['echomaps', 'students']), density: z.enum(['comfortable', 'compact']), theme: z.enum(['system', 'light', 'dark']),
  textSize: z.enum(['normal', 'large', 'largest']), readable: z.boolean(), reduceMotion: z.boolean(), describeVisuals: z.boolean(), keepMessages: z.boolean(),
  notifications: z.record(z.enum(NOTIFICATION_CATEGORIES), z.boolean()),
})
export type Settings = z.infer<typeof settingsSchema>

export const DEFAULT_SETTINGS: Settings = {
  language: 'en', explanationLanguage: 'mr', defaultSubject: '', defaultGrade: '', dashboardFirst: 'echomaps', density: 'comfortable',
  theme: 'system', textSize: 'normal', readable: false, reduceMotion: false, describeVisuals: false, keepMessages: false,
  notifications: { students: true, questions: true, echomaps: true, ai: true },
}

export const teacherSchema = z.object({
  id: z.string(), email: z.string(), name: z.string(), role: z.string(), subjects: z.string(), grades: z.array(z.enum(GRADES)),
  experienceYears: z.number().int().nullable(), school: z.string(),
  access: z.enum(['teacher', 'admin']).describe('Decides whose records the account can open. Never editable from the portal'),
  status: z.enum(['Active', 'Suspended']), createdAt: when.nullable(), settings: settingsSchema,
})
export type Teacher = z.infer<typeof teacherSchema>

/** How a student uses EchoShala. It says nothing about ability and never affects progress. */
export const ACCESSIBILITY_PROFILES = ['Blind', 'Non-blind'] as const
export type AccessibilityProfile = (typeof ACCESSIBILITY_PROFILES)[number]

export interface Lesson { id: string; title: string }
export interface Chapter { id: string; name: string; lessons: Lesson[] }

/** What the Student Portal sends when a student signs up. `code` is its ID for the student. */
export interface Registration {
  code: string
  name: string
  language: Language
  grade: Grade | null
  accessibility: AccessibilityProfile | null
  teacherIds: string[]
  registeredAt: string
  synthetic: boolean
}

/** One finished topic. A student can finish each topic only once. */
export interface LessonCompletion { studentId: string; lessonId: string; at: string }

export const progressSchema = z.object({
  chapter: z.string().nullable().describe('Null until the student opens their first chapter'),
  done: z.number().int(), total: z.number().int(), percent: z.number().int(),
})
export type ChapterProgress = z.infer<typeof progressSchema>

export const studentSchema = z.object({
  id: z.string(),
  code: z.string().describe('The ID the student has in the Student Portal, such as ES-01'),
  alias: z.string().describe('The name the student signed up with'),
  avatarUrl: z.string().nullable(), language, grade: z.enum(GRADES).nullable(),
  accessibility: z.enum(ACCESSIBILITY_PROFILES).nullable().describe('Null means nobody has recorded it yet'),
  teacherIds: z.array(z.string()), synthetic: z.boolean(), registeredAt: when.nullable(), chapterId: z.string().nullable(),
})
export type Student = z.infer<typeof studentSchema>
export const studentRecordSchema = studentSchema.extend({
  progress: progressSchema,
  needsBasics: z.array(z.string()).describe('Topics whose learning status is Needs basics'),
})
export type StudentRecord = z.infer<typeof studentRecordSchema>

/** Whether one approved lesson can be used without sight. */
export const materialsSchema = z.object({
  topic: z.string(), mapId: z.string(), version: z.number().int(),
  items: z.array(z.object({ name: z.string(), gaps: z.array(z.string()) })), explanationsInLanguage: z.boolean(),
})
export type TopicMaterials = z.infer<typeof materialsSchema>
export const studentDetailSchema = z.object({
  student: studentRecordSchema,
  completed: z.array(z.object({ lesson: z.string(), chapter: z.string(), at: when })),
  materials: z.array(materialsSchema).describe('Only filled for students whose profile is Blind'),
})
export type StudentDetail = z.infer<typeof studentDetailSchema>

// ---- Learning ----
export const LEARNING_STATUSES = ['Needs basics', 'On track', 'Ready for challenge'] as const
export type LearningStatus = (typeof LEARNING_STATUSES)[number]
/** Why a status was suggested. `few`: too few answers to suggest anything. */
export const learningReasonSchema = z.object({
  rule: z.enum(['few', 'gap', 'low', 'high', 'steady']), correct: z.number().int(), answers: z.number().int(), gap: z.string().nullable(),
})
export const learningRulesSchema = z.object({
  window: z.number().int().min(1).describe('How many of the latest answers count'),
  minAnswers: z.number().int().min(1).describe('Fewer answers than this give no suggestion'),
  basicsBelow: z.number().min(0).max(100).describe('Percent right, below which the student needs basics'),
  challengeFrom: z.number().min(0).max(100).describe('Percent right, from which the student is ready for a challenge'),
  challengeAnswers: z.number().int().min(1).describe('Answers needed before suggesting a challenge'),
})
export type LearningRules = z.infer<typeof learningRulesSchema>
export const topicLearningSchema = z.object({
  topicId: z.string(), topic: z.string(), chapter: z.string(),
  state: z.enum(['completed', 'ongoing', 'not started']),
  suggested: z.enum(LEARNING_STATUSES).nullable(), reason: learningReasonSchema,
  decision: z.object({ status: z.enum(LEARNING_STATUSES), suggested: z.enum(LEARNING_STATUSES).nullable(), reason: z.string(), by: z.string(), at: when }).nullable().describe('The teacher’s last decision. It counts over the suggestion'),
  status: z.enum(LEARNING_STATUSES).nullable().describe('The decision, or the suggestion if there is none'),
  mastery: z.array(z.object({ concept: z.string(), score: z.number().int().describe('Percent right in the latest answers'), answers: z.number().int() })),
})
export type TopicLearning = z.infer<typeof topicLearningSchema>
export const studentLearningSchema = z.object({
  rules: learningRulesSchema,
  chapters: z.array(z.object({ chapter: z.string(), done: z.number().int(), total: z.number().int() })),
  topics: z.array(topicLearningSchema),
  mistakes: z.array(z.object({ topic: z.string(), concept: z.string(), mistake: z.string(), times: z.number().int(), lastAt: when })).describe('The same mistake made at least twice'),
  gaps: z.array(z.object({ topic: z.string(), concept: z.string(), gap: z.string(), at: when })).describe('Earlier ideas still missing after the latest Concept Rescue'),
  rescues: z.array(z.object({ topic: z.string(), concept: z.string(), gap: z.string(), resolved: z.boolean(), at: when })),
  activity: z.array(z.object({ kind: z.enum(['lesson', 'practice', 'rescue']), topic: z.string(), at: when, minutes: z.number().int().nullable(), correct: z.number().int(), answers: z.number().int() })),
  recent: z.object({ days: z.number().int(), correct: z.number().int(), answers: z.number().int() }),
})
export type StudentLearning = z.infer<typeof studentLearningSchema>

// ---- Assignments ----
export const assignmentInputSchema = z.object({
  title: z.string().trim().min(1).max(120), instructions: z.string().trim().min(1).max(3000), topicId: z.uuid(), prerequisiteTopicId: z.uuid().nullable().default(null),
  dueOn: day.nullable().default(null), studentIds: z.array(z.uuid()).min(1).max(200),
})
export type AssignmentInput = z.input<typeof assignmentInputSchema>
export const assignmentSchema = z.object({
  id: z.string(), title: z.string(), instructions: z.string(), topicId: z.string(), topic: z.string(), prerequisiteTopicId: z.string().nullable(), prerequisite: z.string().nullable(),
  dueOn: day.nullable(), status: z.enum(['Open', 'Closed']), synthetic: z.boolean(), createdAt: when, updatedAt: when,
  students: z.array(z.object({ id: z.string(), alias: z.string(), submittedAt: when.nullable().describe('Null while the work is pending') })),
})
export type Assignment = z.infer<typeof assignmentSchema>
export const submissionSchema = z.object({ id: z.string(), studentId: z.string(), alias: z.string(), kind: z.enum(['text', 'voice']), body: z.string().nullable(), at: when })
export type Submission = z.infer<typeof submissionSchema>

// ---- Questions ----
export const QUESTION_STATUSES = ['Open', 'Answered', 'Resolved'] as const
export const questionSchema = z.object({
  id: z.string(), studentId: z.string(), alias: z.string(), question: z.string(), topic: z.string().nullable(), mapId: z.string().nullable(), askedAt: when,
  routing: z.enum(['borderline', 'uncertain']), status: z.enum(QUESTION_STATUSES), resolvedAt: when.nullable(),
  replies: z.array(z.object({ id: z.string(), text: z.string(), by: z.string(), at: when })),
})
export type StudentQuestion = z.infer<typeof questionSchema>
export const questionPageSchema = z.object({
  items: z.array(questionSchema), total: z.number().int(), page: z.number().int(), pages: z.number().int(),
  counts: z.object({ Open: z.number().int(), Answered: z.number().int(), Resolved: z.number().int() }),
  topics: z.array(z.string()),
})
export type QuestionPage = z.infer<typeof questionPageSchema>

// ---- Activity and account ----
export const ACTIVITY_KINDS = ['security', 'profile', 'settings', 'privacy', 'students', 'echomaps', 'questions', 'assignments'] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]
export const auditSchema = z.object({
  id: z.string(), at: when, by: z.string(), teacherId: z.string().optional(), kind: z.enum(ACTIVITY_KINDS).optional(), action: z.string(), target: z.string(), detail: z.string(),
})
export type AuditEntry = z.infer<typeof auditSchema>

export const notificationSchema = z.object({
  id: z.string(), teacherId: z.string(), category: z.enum([...NOTIFICATION_CATEGORIES, 'security']), title: z.string(), link: z.string(), at: when, read: z.boolean(),
})
export type PortalNotification = z.infer<typeof notificationSchema>

export const sessionInfoSchema = z.object({ id: z.string(), device: z.string(), createdAt: when, lastSeenAt: when, current: z.boolean() })
export type SessionInfo = z.infer<typeof sessionInfoSchema>
export const dataRequestSchema = z.object({
  id: z.string(), teacherId: z.string(), kind: z.enum(['correction', 'deletion']), detail: z.string(), status: z.enum(['Waiting for an administrator', 'Withdrawn']), at: when,
})
export type DataRequest = z.infer<typeof dataRequestSchema>
export const privacySchema = z.object({ sessions: z.array(sessionInfoSchema), requests: z.array(dataRequestSchema) })

// ---- EchoMap lists ----
const STATUS = ['Pending', 'In Review', 'Needs Revision', 'Approved', 'Rejected'] as const
export const mapSummarySchema = z.object({
  id: z.string(),
  reference: z.object({ subject: z.string(), chapterNumber: z.number().int(), chapterName: z.string(), topic: z.string(), textbook: z.string(), page: z.string() }),
  status: z.enum(STATUS), version: z.number().int(), publishedVersion: z.number().int().nullable(),
  generatedAt: when, updatedAt: when, openFlags: z.number().int(), synthetic: z.boolean(), mode: z.enum(['live', 'sample', 'manual']),
})
export type MapSummary = z.infer<typeof mapSummarySchema>
export const mapPageSchema = z.object({ items: z.array(mapSummarySchema), total: z.number().int(), page: z.number().int(), pages: z.number().int() })
export type MapPage = z.infer<typeof mapPageSchema>
/** What the library can be filtered by, taken from the stored EchoMaps. */
export const mapFiltersSchema = z.object({ subjects: z.array(z.string()), textbooks: z.array(z.string()), demo: z.boolean() })
export type MapFilters = z.infer<typeof mapFiltersSchema>

export const catalogueSchema = z.object({
  subject: z.string(), number: z.number().int().nullable().describe('Null until someone has checked it against the textbook'), name: z.string(),
  topics: z.array(z.object({ id: z.string(), title: z.string() })),
})
export type CatalogueChapter = z.infer<typeof catalogueSchema>

export const draftJobSchema = z.object({ id: z.string(), status: z.enum(['queued', 'running', 'succeeded', 'failed']), mapId: z.string().nullable(), error: z.string().nullable() })
export type DraftJob = z.infer<typeof draftJobSchema>

// ---- Lessons and audio ----
export const lessonAudioSchema = z.object({
  mapId: z.string(), version: z.number().int(),
  compilation: z.enum(['queued', 'running', 'complete', 'failed']), error: z.string().nullable(),
  provider: z.string().nullable().describe('The speech service set up now, or null'),
  readiness: z.enum(['preparing', 'ready', 'text only']).describe('text only: approved and compiled, but some recordings are missing'),
  languages: z.array(z.object({ language, total: z.number().int(), ready: z.number().int(), failed: z.number().int(), unavailable: z.number().int() })),
  segments: z.array(z.object({
    id: z.string(), language, segment: z.string(), spokenLanguage: language, text: z.string(), status: z.enum(['pending', 'ready', 'failed', 'unavailable']), error: z.string().nullable(),
  })),
})
export type LessonAudio = z.infer<typeof lessonAudioSchema>

export const recentActivitySchema = auditSchema.extend({ topic: z.string().nullable() })
export type RecentActivity = z.infer<typeof recentActivitySchema>

export const dashboardSchema = z.object({
  counts: z.object({ total: z.number().int(), Pending: z.number().int(), 'In Review': z.number().int(), 'Needs Revision': z.number().int(), Approved: z.number().int(), Rejected: z.number().int() }),
  totals: z.object({ students: z.number().int(), chapters: z.number().int(), topics: z.number().int() }),
  recent: z.array(mapSummarySchema).describe('Last changed first'),
  generated: z.array(mapSummarySchema).describe('Last drafted first'),
  approved: z.array(mapSummarySchema).describe('Last approved first'),
  activity: z.array(recentActivitySchema),
  students: z.array(studentRecordSchema),
  openQuestions: z.number().int(),
  openAssignments: z.number().int(),
})
export type Dashboard = z.infer<typeof dashboardSchema>
