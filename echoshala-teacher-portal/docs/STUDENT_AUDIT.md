# Student backend: audit and design

Phase 1 of the student backend. Written 23 December 2026, before any code.

## 1. Repository audit

| Part | State found |
|---|---|
| `echoshala-teacher-portal/server` | Fastify 5 and Zod 4 under `/api/v1`. PostgreSQL on Supabase, or PGlite for development. Finished and tested |
| `echoshala-teacher-portal/shared` | The EchoMap format, lesson script and learning rules |
| `echoshala-student-portal` | React 19 and Vite. Complete interface in Marathi, Hindi and English. No server: lessons, students, PINs and history are built into the app, and progress stays in the browser |
| Database | 30 tables. Already holds student profiles, answers, mastery, lesson sessions, completed topics, questions, replies, practice questions and recordings |

## 2. Student frontend mapping

| Page or part | Today | Data source today | API needed | Records | Done when |
|---|---|---|---|---|---|
| Sign in | Compares ID and PIN in the browser | `content/students.ts` | `POST /student/auth/login`, `GET /student/me`, `POST /student/auth/logout` | `student_access`, `student_sessions` | Wrong details are refused by the server, and a session ends |
| Dashboard | Works from the local record | IndexedDB | `GET /student/events`, `GET /student/twin` | `student_events` | A second device shows the same progress |
| Subjects, chapters, topics | Fixed list | `content/catalogue.ts` | `GET /student/catalogue` | `chapters`, `topics`, approved `echomap_versions` | Only approved topics appear |
| Lesson: Listen | Device voice | `/content/*.json` | `GET /student/lessons/:topicId/sections`, `GET /student/audio/:id` | `audio_assets` | Plays the recording, or the device voice if there is none |
| Lesson: Explore | One activity for each lesson | `/content/*.json` | `GET /student/lessons/:topicId/activities` | EchoMap content | Every diagram, graph, equation and table of the approved EchoMap opens |
| Lesson: Check yourself | Checked in the browser | `/content/*.json` | `GET /student/lessons/:topicId/questions`, `POST /student/sync` | `practice_questions`, `progress_events` | The server decides what was right |
| Speak button | Browser speech recognition | Browser | `POST /student/voice` | None kept | Sarvam is used if set up, otherwise the browser |
| Concept Rescue | Built-in ideas | `content/concepts.ts` | Ideas in `/questions`, rescue events | `learning_sessions` | Ideas come from approved EchoMaps, and the student returns to the same question |
| Learning Twin | Works from the local record | IndexedDB | `GET /student/twin` | `student_events`, `student_concept_mastery` | Teacher and student see the same facts |
| Ask a question | **Missing** | None | `POST /student/questions`, `GET /student/questions` | `student_questions`, `teacher_replies` | A reply written in the Teacher Portal is read by the student |
| Offline Lessons | Saves three files a lesson | IndexedDB | The lesson parts above, `POST /student/sync` | `student_events` | Saved lessons open offline and progress is sent later, once |
| Settings | On this device only | localStorage | `PATCH /student/me` | `student_profiles.preferences` | Settings follow the student |

## 3. Teacher and student integration

- One server, one database and one EchoMap format serve both portals.
- **Approval stays the only gate.** Students are given the newest version with status Approved. Editing starts a new version and leaves the approved one as it was.
- Teachers already read `progress_events`, `learning_sessions`, `student_concept_mastery` and `topic_completions`. The student side fills those tables, so the teacher's pages work unchanged.
- Two changes to the Teacher Portal are needed: a button that gives a student a new PIN, and leaving out questions that approved text has already answered.

## 4. Shared database

```mermaid
flowchart LR
  TP[Teacher Portal] --> API[Shared server]
  SP[Student Portal] --> API
  API -->|role portal_teacher| DB[(PostgreSQL)]
  API -->|role portal_student| DB
  API --> AI[AI provider]
  API --> SV[Sarvam speech]
```

New tables:

| Table | Holds | Why no existing table fits |
|---|---|---|
| `student_access` | The link to the sign-in account, failed tries and locks | Secrets must not sit beside the profile teachers read |
| `student_sessions` | Hashed session tokens | `portal_sessions` belongs to teachers |
| `student_events` | Everything a student does, never changed | `progress_events` holds answers only |

`student_profiles` gains `preferences`. `student_questions` gains the topic, the approved answer and when a reply was seen.

## 5. EchoMap data contract

- The student side reads the same stored content. Nothing is copied into a second format.
- Left out of what students receive: source quotes, teaching tips, passages, flags, reviews and teachers' names.
- Every id names its EchoMap: `<map id>.<item id>`.
- **Practice questions do not say which concept they test.** The server links a question to a concept when the question, right option or explanation names it. If the EchoMap has one concept, that one is used. Otherwise the answer counts for the topic as a whole.
- **Prerequisites are names.** A prerequisite is matched to an approved concept with exactly the same name. Without a match, the student hears the approved reason and can ask the teacher. The chain is followed by rule, never by AI.

## 6. API

All routes are under `/api/v1/student`, because `/api/v1/auth` already signs teachers in. Suggested addresses that were merged:

| Suggested | Here |
|---|---|
| `/auth/me`, `/student/profile`, `/student/preferences` | `GET` and `PATCH /student/me` |
| `/subjects`, `/chapters`, `/topics` and their children, `/offline/packs` | `GET /student/catalogue` |
| `/topics/:id/echomap`, `/diagrams`, `/graphs`, `/equations`, `/tables`, `/practice/questions`, `/offline/packs/:chapterId` | `GET /student/lessons/:topicId/:part` |
| `/progress/events`, `/practice/attempts`, `/graphs/:id/attempts`, `/concept-rescue/*`, `/learning-twin/feedback`, `/offline/sync` | `POST /student/sync` |
| `/learning-twin/*`, `/progress/summary`, `/progress/topics/:id` | `GET /student/twin` |

One address receives every action because a student may be offline. The same record then works sent at once or two days later, and is never counted twice.

## 7. Order of work

Database and sign-in, content, activities, voice, Concept Rescue, Learning Twin, questions, offline, frontend, whole-system test. The API contract comes first and the frontend last, since each page depends on it.

## Conflicts and how each is handled

| Conflict | Decision |
|---|---|
| Students must get approved content only, but the app's built-in lessons were never approved | The built-in lessons are no longer shown. They are kept in `echoshala-student-portal/drafts` |
| The built-in lessons are in three languages. Approved EchoMaps have only their concepts in three | Follows the owner's decision of 23 December. English parts are marked and read as English |
| Supabase Auth is required, but the design uses an ID and 4-digit PIN, which is too short to be a password | Each student has a Supabase Auth account. The server turns the PIN and a stored random secret into a long password. The PIN alone cannot sign in to Supabase |
| "Do not redesign", but the app has no way to ask a question | One panel is added to the lesson page |
| "No time limit" and speech | A recording stops after 25 seconds because Sarvam accepts 30. Answering has no limit |
| Sarvam gives no confidence value | Words that match no option count as unsure, and the student is asked to repeat or press a number |

The Execution Plan PDF could not be read on this machine, so it was not compared.
