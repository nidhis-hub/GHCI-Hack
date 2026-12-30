# Teacher Portal backend: audit and plan

> This is the plan from before the work began. For the current state, see [PROGRESS.md](PROGRESS.md). Two decisions changed on the project owner's later instructions: learning status (5) is now built. Assigned work (1) was built and later removed.

Audit of commit `08e52b2`, 23 December 2026, before any backend change.
Sources: PRD v2.4, Execution Plan, Teacher Backend Requirements, Master Project Brief, and the code.
None of these documents is in the repository.

## 1. What exists

The portal is not a mock front end. It already calls a Fastify server, and that server enforces the review rules. What is missing is a real database, real accounts and a few features.

| Area | Found |
|---|---|
| Front end | React 19, Vite 8, Tailwind 4, React Router 7, in English, Hindi and Marathi |
| Entry points | `src/main.tsx`, `server/index.ts` |
| Server | Fastify 5 with Zod 4, run directly by Node 22.18+ (`server/`) |
| Shared types | `shared/echomap.ts` (EchoMap schema), `shared/portal.ts`, `shared/progress.ts` |
| Database | **None.** One JSON file, `server/.data/db.json`, rewritten on every save |
| Sign-in | Own password hashes in that file, a hashed session token, an HttpOnly cookie, a lockout after 8 failures |
| AI | Claude and Gemini behind one interface, schema-checked output, retries, a second checking pass |
| Speech | None. Approval records a queued lesson job that nothing processes |
| Environment | `AI_PROVIDER`, `AI_MODEL`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `TEACHER_PASSWORD`, `PORT` |
| Checks | `npm test` (22 pass), `npm run lint` (clean), `npm run build` (passes) |
| Supabase | The organisation "EchoShala Org" exists and has no projects |

```mermaid
flowchart LR
  P[Portal, React] -->|/api, cookie| F[Fastify server]
  F --> M[Review rules and checker]
  F --> J[(JSON file)]
  F -->|if a key is set| A[Claude or Gemini]
  S[Student portal] -. not connected .- F
```

## 2. Front end to back end

All routes except sign-in and password reset need a session. "Own students" means students linked to the teacher; administrators reach all.

| Page or component | Works today | Data source today | Service | API | Tables | Permission | Done when |
|---|---|---|---|---|---|---|---|
| `LoginPage` | Sign-in, language | Real logic, seeded account | Identity, sessions | `POST /login`, `/logout`, `GET /me` | `teachers`, `portal_sessions` | Public | Wrong password, lockout and suspended accounts are refused |
| Password reset | **Missing** | – | Identity | `POST /password/forgot`, `/password/reset` | Supabase Auth | Public, emailed link | Old password and old sessions stop working |
| `DashboardPage` | Counts, recent, students | JSON file | Dashboard | `GET /dashboard` | `echomaps`, `chapters`, `students`, `audit_log` | Teacher; own students | Every number equals a direct count of the records |
| `LibraryPage` | Search, filter, sort in the browser; no pages | JSON file, whole list | Library | `GET /maps`, `/maps/filters` | `echomap_versions` | Teacher | The server returns the right page and total |
| `NewMapPage` | Paste a passage, typed reference; waits for the AI | JSON file, samples | Drafting jobs | `POST /maps`, `GET /jobs/:id`, `/catalogue` | `generation_jobs`, `chapters`, `lessons` | Teacher; own jobs | A failed draft is reported and never saved |
| `ReviewPage` | Flags, edit, verify, request changes, reject, approve | JSON file | Review rules (`maps.ts`) | `/maps/:id/*` | `echomaps`, `echomap_versions` | Teacher | Approved versions cannot be altered, even by SQL |
| `StudentsPage`, `StudentPage` | List, detail, edit, progress | Synthetic | Students | `/students`, `/students/:id` | `students`, `student_teachers`, `lesson_completions` | Own students | Another teacher gets "not found" |
| `QuestionsPage` | List, answer | Synthetic | Questions | `/questions`, `/questions/:id/answer` | `student_questions` | Own students | As above |
| `Notifications` | List, mark read | JSON file | Notifications | `/notifications`, `/notifications/read` | `notifications` | Own | Preferences are respected |
| General settings, profile | Edit | JSON file | Account | `/me`, `/me/activity` | `teachers`, `audit_log` | Own | Settings survive a restart |
| Privacy settings | Sessions, password, export, requests | JSON file | Account | `/me/privacy`, `/me/password`, `/me/export`, `/me/requests` | `portal_sessions`, `data_requests` | Own, password | Unchanged behaviour |

Dependencies: database → accounts → everything else. Catalogue → drafting → review → dashboard. Students → questions and progress.

## 3. Proposed architecture

```mermaid
flowchart LR
  P[Existing portal] -->|/api, HttpOnly cookie| R[routes]
  R --> L[Review rules, checker]
  R --> Q[repositories]
  R --> I[identity]
  W[drafting jobs] --> A[AI: drafting model, checking model]
  W --> Q
  Q --> D[(PostgreSQL)]
  I --> SA[Supabase Auth]
```

- **The existing server is extended, not replaced.** It stays in `server/`, because it shares the EchoMap schema with the portal. A new `backend/` folder would mean a second server.
- **One set of SQL migrations** in `supabase/migrations`. Hosted: Supabase. Development and tests: PGlite, which is PostgreSQL running inside Node, because this project has no Docker or Supabase CLI set-up.
- **Supabase Auth checks passwords. The server keeps the session.** No Supabase token reaches the browser. This keeps the portal's list of sessions and "sign out other sessions".
- **Student data is read under Row Level Security** as a restricted database role, so a mistake in server code cannot return another teacher's student.
- **Drafting runs as a stored job**, so a long AI call does not depend on one open request.

```mermaid
erDiagram
  teachers ||--o{ portal_sessions : has
  teachers ||--o{ student_teachers : teaches
  students ||--o{ student_teachers : "taught by"
  chapters ||--o{ lessons : contains
  chapters |o--o{ students : "current chapter"
  students ||--o{ lesson_completions : finishes
  lessons ||--o{ lesson_completions : "finished in"
  lessons |o--o{ echomaps : "taught by"
  echomaps ||--|{ echomap_versions : has
  echomap_versions ||--o{ lesson_jobs : queues
  teachers ||--o{ generation_jobs : requests
  generation_jobs |o--o| echomaps : creates
  students ||--o{ student_questions : asks
  echomaps |o--o{ student_questions : about
  teachers ||--o{ notifications : receives
  teachers ||--o{ data_requests : makes
  teachers |o--o{ audit_log : "acted in"
```

## 4. Order of work

1. Database, migrations, seed data.
2. Accounts, sessions, password reset, access rules.
3. EchoMap storage, schema additions, drafting jobs, submit for approval.
4. Dashboard and library queries.
5. Portal integration, then a full check.

## 5. Requirements

**Confirmed** (PRD and this request agree): the EchoMap format, five statuses, teacher approval before publishing, a new version after editing an approved map, a checker pass, seeded accounts only.

**Technical decisions:** the points in section 3; keeping Node's built-in test runner, which already holds 22 tests, instead of adding Vitest.

**Conflicts and open decisions:**

| # | Question | Sources | Handling for now |
|---|---|---|---|
| 1 | Assigned work | PRD F8: text assignment is P0. Backend Requirements: "Do not build new Assigned Work APIs". The portal has no such page, and a test checks that the route is gone. The request asks for assignment support | **Not built. Needs a decision** |
| 2 | Uploading textbook content | Request: "enter or upload". PRD 7.2: passages are pasted; uploading chapters is "Later" | Plain-text files only, loaded into the passage box for checking. PDF and photos wait |
| 3 | Choosing languages | Request: teacher selects. PRD 11: every lesson has all three | All three are selected by default; English is always kept |
| 4 | Submit for approval | Request and Brief ask for it. In the PRD the same teacher reviews and approves | Submission is recorded and other teachers are told. It is not required before approval |
| 5 | Learning status (needs basics, on track, ready) | PRD F8 and Backend Requirements ask for it. The portal replaced it with chapter progress | Not rebuilt. Needs a decision |
| 6 | Chapter names and numbers | PRD 11: check against the textbook. Not done | The catalogue is marked as demonstration data, and its chapter numbers are left empty |
| 7 | Real student names | PRD 11: pseudonymous ID only. The portal shows full names, all synthetic | Unchanged. Decide before a pilot |

**Later:** speech and audio, the Student Portal connection, administrator pages, PDF and image input.

## 6. Risks and blockers

| Risk | Effect | Response |
|---|---|---|
| No Supabase project | Hosted database and Auth cannot be tested | Test on PGlite; create the project when approved |
| No AI key | Live drafting cannot be tested | Test with a stand-in provider; sample mode stays |
| Children's data | Legal duties, parental consent | Synthetic data only until reviewed |
| One server process runs the drafting jobs | A restart interrupts a draft | Jobs are stored and picked up again |
| Hindi and Marathi wording | Errors in text shown to teachers | Needs a fluent speaker |
