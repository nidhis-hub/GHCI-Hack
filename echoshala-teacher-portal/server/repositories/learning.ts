// What a student's recorded answers say. Call these as the teacher (see database.ts),
// except the ones that add records, which stand in for the Student Portal.
import { suggestStatus } from '../../shared/learning.ts'
import type { Chapter, LearningRules, LearningStatus, StudentLearning, Teacher, TopicLearning } from '../../shared/portal.ts'
import { asTeacher, iso, type Sql } from '../db/database.ts'

type Standing = Pick<TopicLearning, 'suggested' | 'reason' | 'decision' | 'status'>
interface DecisionRow { student_id: string; topic_id: string; suggested: LearningStatus | null; status: LearningStatus; reason: string; by_name: string; created_at: Date }

/** The learning status of each student in each topic they have worked on, by "student|topic". */
export async function statuses(sql: Sql, rules: LearningRules, studentId: string | null): Promise<Map<string, Standing>> {
  const answers = await sql.query<{ key: string; latest: boolean[] }>(
    `select student_id || '|' || topic_id as key, array_agg(correct order by n) as latest
     from (select student_id, topic_id, correct, row_number() over (partition by student_id, topic_id order by answered_at desc, id) as n from progress_events where $1::uuid is null or student_id = $1) e
     where n <= $2 group by 1`, [studentId, rules.window])
  const gaps = await sql.query<{ key: string; gap: string }>(
    `select distinct on (student_id, topic_id) student_id || '|' || topic_id as key, gap from (${LAST_RESCUES}) r where not resolved and ($1::uuid is null or student_id = $1) order by student_id, topic_id, started_at desc`, [studentId])
  const decisions = await sql.query<DecisionRow>(
    'select distinct on (student_id, topic_id) * from learning_status_decisions where $1::uuid is null or student_id = $1 order by student_id, topic_id, seq desc', [studentId])
  const latest = new Map(answers.map((a) => [a.key, a.latest]))
  const open = new Map(gaps.map((g) => [g.key, g.gap]))
  const decided = new Map(decisions.map((d) => [`${d.student_id}|${d.topic_id}`, d]))
  return new Map([...new Set([...latest.keys(), ...open.keys(), ...decided.keys()])].map((key) => {
    const suggestion = suggestStatus(latest.get(key) ?? [], open.get(key) ?? null, rules)
    const d = decided.get(key)
    return [key, { ...suggestion, decision: d ? { status: d.status, suggested: d.suggested, reason: d.reason, by: d.by_name, at: iso(d.created_at) } : null, status: d?.status ?? suggestion.suggested }]
  }))
}
const LAST_RESCUES = "select distinct on (student_id, topic_id, gap) * from learning_sessions where kind = 'rescue' order by student_id, topic_id, gap, started_at desc"
const RECENT_DAYS = 14

export async function learningOf(sql: Sql, teacher: Teacher, studentId: string, chapters: Chapter[], rules: LearningRules): Promise<StudentLearning> {
  return asTeacher(sql, teacher.id, async () => {
    const standing = await statuses(sql, rules, studentId)
    const done = new Set((await sql.query<{ topic_id: string }>('select topic_id from topic_completions where student_id = $1', [studentId])).map((r) => r.topic_id))
    const started = new Set((await sql.query<{ topic_id: string }>('select topic_id from learning_sessions where student_id = $1 union select topic_id from progress_events where student_id = $1', [studentId])).map((r) => r.topic_id))
    const mastery = await sql.query<{ topic_id: string; concept: string; score: number; answers: number }>('select topic_id, concept, score, answers from student_concept_mastery where student_id = $1 order by score, concept', [studentId])
    const mistakes = await sql.query<{ topic: string; concept: string; mistake: string; times: number; last: Date }>(
      `select t.title as topic, e.concept, e.mistake, count(*)::int as times, max(e.answered_at) as last from progress_events e join topics t on t.id = e.topic_id
       where e.student_id = $1 and e.mistake is not null group by 1, 2, 3 having count(*) > 1 order by times desc, last desc`, [studentId])
    const sessions = await sql.query<{ kind: 'lesson' | 'practice' | 'rescue'; topic: string; topic_id: string; started_at: Date; minutes: number | null; concept: string; gap: string; resolved: boolean; correct: number; answers: number }>(
      `select s.kind, t.title as topic, s.topic_id, s.started_at, round(extract(epoch from s.ended_at - s.started_at) / 60)::int as minutes, s.concept, s.gap, s.resolved,
         count(e.id) filter (where e.correct)::int as correct, count(e.id)::int as answers
       from learning_sessions s join topics t on t.id = s.topic_id left join progress_events e on e.session_id = s.id where s.student_id = $1
       group by s.id, t.title order by s.started_at desc`, [studentId])
    const [recent] = await sql.query<{ correct: number; answers: number }>(
      'select count(*) filter (where correct)::int as correct, count(*)::int as answers from progress_events where student_id = $1 and answered_at > now() - make_interval(days => $2)', [studentId, RECENT_DAYS])
    const rescues = sessions.filter((s) => s.kind === 'rescue').map((s) => ({ topic: s.topic, concept: s.concept, gap: s.gap, resolved: s.resolved, at: iso(s.started_at) }))
    const none: Standing = { ...suggestStatus([], null, rules), decision: null, status: null }
    return {
      rules, recent: { days: RECENT_DAYS, ...recent }, rescues,
      chapters: chapters.map((c) => ({ chapter: c.name, done: c.lessons.filter((l) => done.has(l.id)).length, total: c.lessons.length })),
      topics: chapters.flatMap((c) => c.lessons.map((l) => ({
        topicId: l.id, topic: l.title, chapter: c.name, state: done.has(l.id) ? 'completed' as const : started.has(l.id) ? 'ongoing' as const : 'not started' as const,
        ...(standing.get(`${studentId}|${l.id}`) ?? none), mastery: mastery.filter((m) => m.topic_id === l.id).map(({ concept, score, answers }) => ({ concept, score, answers })),
      }))),
      mistakes: mistakes.map(({ last, ...m }) => ({ ...m, lastAt: iso(last) })),
      // A gap stays open until a later rescue for the same idea succeeds.
      gaps: rescues.filter((r, i) => !r.resolved && rescues.findIndex((x) => x.topic === r.topic && x.gap === r.gap) === i).map(({ topic, concept, gap, at }) => ({ topic, concept, gap, at })),
      activity: sessions.slice(0, 20).map((s) => ({ kind: s.kind, topic: s.topic, at: iso(s.started_at), minutes: s.minutes, correct: s.correct, answers: s.answers })),
    }
  })
}

export async function decideStatus(sql: Sql, teacher: Teacher, studentId: string, topicId: string, suggested: LearningStatus | null, status: LearningStatus, reason: string): Promise<void> {
  await asTeacher(sql, teacher.id, () => sql.query('insert into learning_status_decisions (student_id, topic_id, suggested, status, reason, teacher_id, by_name) values ($1, $2, $3, $4, $5, $6, $7)',
    [studentId, topicId, suggested, status, reason, teacher.id, teacher.name]))
}

export interface NewSession { studentId: string; topicId: string; kind: 'lesson' | 'practice' | 'rescue'; startedAt: string; endedAt: string | null; concept?: string; gap?: string; resolved?: boolean }
export interface NewAnswer { concept: string; correct: boolean; mistake?: string; at: string }

/** Records one session and its answers, and brings the mastery scores up to date. */
export async function addSession(sql: Sql, s: NewSession, answers: NewAnswer[] = []): Promise<void> {
  const [{ id }] = await sql.query<{ id: string }>('insert into learning_sessions (student_id, topic_id, kind, started_at, ended_at, concept, gap, resolved) values ($1, $2, $3, $4, $5, $6, $7, $8) returning id',
    [s.studentId, s.topicId, s.kind, s.startedAt, s.endedAt, s.concept ?? null, s.gap ?? null, s.resolved ?? null])
  for (const a of answers) await sql.query('insert into progress_events (student_id, session_id, topic_id, concept, correct, mistake, answered_at) values ($1, $2, $3, $4, $5, $6, $7)', [s.studentId, id, s.topicId, a.concept, a.correct, a.mistake ?? null, a.at])
  for (const concept of new Set(answers.map((a) => a.concept))) await updateMastery(sql, s.studentId, s.topicId, concept)
}

/** The score is the percent right in the last 10 answers on the concept, whenever they arrive. */
export async function updateMastery(sql: Sql, studentId: string, topicId: string, concept: string): Promise<void> {
  await sql.query(
    `insert into student_concept_mastery (student_id, topic_id, concept, score, answers)
     select $1, $2, $3, round(100.0 * count(*) filter (where correct) / count(*))::int, count(*)::int
     from (select correct from progress_events where student_id = $1 and topic_id = $2 and concept = $3 order by answered_at desc, id limit 10) latest
     on conflict (student_id, topic_id, concept) do update set score = excluded.score, answers = excluded.answers`, [studentId, topicId, concept])
}
