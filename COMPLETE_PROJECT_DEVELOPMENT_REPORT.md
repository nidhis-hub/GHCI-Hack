# EchoShala: complete project development report

> **Update, 24 December 2026.** After this audit, Groq was added as an AI provider and tried with real drafts, and the privacy page and the outdated Teacher Portal messages were corrected in all three languages. The text below still describes the project as it was at commit `d363d3f`.

State of the project on 24 December 2026, commit `d363d3f`, branch `student-backend`. This is an audit: the code was read, the checks were run, and no application file was changed.

**The short version.** EchoShala has two working websites and one server. A teacher can turn a textbook passage into a checked lesson, approve it, and see how students do. A student can sign in with a PIN, listen to the lesson, explore its diagrams by touch and sound, get help with weak ideas, ask questions, and work offline. All 89 automated tests pass. Four things stand between this and real use: the AI and speech services have never run with a real key, no phone or screen reader has been tried, nothing is hosted permanently, and there is no way to enrol a real student.

## The four documents

| Document | Read it to learn |
|---|---|
| This report | What was built, how it works, what is tested, what remains |
| [Codebase file documentation](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md) | What every file and important function does, with a beginner's glossary and 25 step-by-step flows |
| [File dependency map](PROJECT_FILE_DEPENDENCY_MAP.md) | Which file uses which, from page to database |
| [Frontend and backend gap analysis](FRONTEND_BACKEND_GAP_ANALYSIS.md) | What is connected, what is not, and the order of work |

**New to the project?** Read sections 2, 10, 20 and 25 here, then the glossary in the file documentation. **Taking over the code?** Read sections 22, 23 and 21.

## Contents

1. [Purpose and method of this document](#1-purpose-and-method-of-this-document)
2. [Project overview](#2-project-overview)
3. [Development history](#3-development-history)
4. [Project structure](#4-project-structure)
5. [File-by-file documentation](#5-file-by-file-documentation)
6. [Functions explained](#6-functions-explained)
7. [Frontend audit](#7-frontend-audit)
8. [Backend audit](#8-backend-audit)
9. [Configuration files](#9-configuration-files)
10. [Technical architecture](#10-technical-architecture)
11. [File dependencies](#11-file-dependencies)
12. [Execution flows](#12-execution-flows)
13. [Feature documentation](#13-feature-documentation)
14. [Database](#14-database)
15. [API documentation](#15-api-documentation)
16. [AI implementation](#16-ai-implementation)
17. [Frontend and backend gaps](#17-frontend-and-backend-gaps)
18. [Decisions and changes](#18-decisions-and-changes)
19. [Testing](#19-testing)
20. [Current status by module](#20-current-status-by-module)
21. [Pending work](#21-pending-work)
22. [Setup and developer handover](#22-setup-and-developer-handover)
23. [Risks and technical debt](#23-risks-and-technical-debt)
24. [Master checklist](#24-master-checklist)
25. [Executive summary](#25-executive-summary)

## 1. Purpose and method of this document

This report lets a person or an AI agent continue the project without earlier conversations. It works on three levels: the project (what and why), the technology (how the parts fit), and the code (which file does what).

**Evidence used:** all 248 files in git, the git history, the session transcript of 23 December 2026, and checks run on 24 December 2026.

**Words used for certainty:**

| Word | Meaning |
|---|---|
| Verified | A test or a recorded check passed |
| Tested with a stand-in | A small fake replaced an outside service. Our side works; the real service is unproven |
| UNVERIFIED | The code exists, but nobody has seen it work |
| UNKNOWN | No evidence was found |

**Not available to this audit:** the PRD is not in the repository, and the Execution Plan PDF could not be read in the earlier session. Requirements from them are known only through notes in the project's own guides. No conversation log was found for the first version of 22 December.

## 2. Project overview

### In simple words

EchoShala ("echo" and "shala", school) helps students in rural India learn Class 9 science, above all students who are blind or see poorly. Textbooks explain much with pictures, and a picture is no use to someone who cannot see it. EchoShala turns a textbook passage into a lesson that can be heard, touched and explored. AI writes the first draft, but **a teacher must check and approve every lesson** before a student gets it.

### In technical words

A repository with two React single-page applications and one Fastify API over PostgreSQL. A lesson is structured JSON, called an **EchoMap**, checked against a schema and stored in versions. Approved versions cannot change. Students' work is an append-only list of events. The same function processes them on the device and on the server, so the Student Portal works offline and catches up later.

### Problem and answer

| Problem | EchoShala's answer |
|---|---|
| Diagrams and graphs exclude blind learners | Regions explored by finger or keyboard, graphs played as notes, tables read cell by cell |
| Weak internet in villages | Lessons saved on the device, work sent later |
| Lessons in a foreign language | Main lesson text in English, Hindi and Marathi. Activity text is in English only |
| AI makes mistakes | Rule checks, an optional second AI check, and approval by a teacher |
| A gap from earlier makes a new topic impossible | Concept Rescue finds the missing idea and teaches it first |
| One teacher, many students | Learning records, suggested levels, and a question list |

### Users and roles

| Role | Can do | State |
|---|---|---|
| Teacher | Draft, check, approve; see their own students; answer; assign; settings | Works |
| Student | Learn, explore, practise, ask, download; see their own progress | Works |
| Administrator | The access value `admin` widens which students an account may see | No page of its own |
| Parent, school | – | Not implemented |

### Journeys

**Teacher:** sign in → new EchoMap → paste a passage → draft → correct → verify each of the seven sections → approve → students receive it → look at results and questions.

**Student:** sign in with ID and PIN → choose a topic → listen → explore → answer questions → Concept Rescue after mistakes → return to the lesson → ask a question → see progress in My Learning Twin.

### Technologies

| Part | Technology (installed version) |
|---|---|
| Language | TypeScript 6.0.3, run directly by Node.js (22.18 or later; tested with 26.15.1) |
| Pages | React 19.3.1, React Router 7.18.8, Tailwind CSS 4.3.5, Vite 8.4.5, lucide icons 1.95.0 |
| Server | Fastify 5.12.10, Zod 4.6.7, Swagger for the API description |
| Database | PostgreSQL through `pg` 8.23.1 on Supabase; PGlite 0.6.4 for development and tests |
| Sign-in | Supabase Auth checks passwords; sessions are our own |
| AI | Anthropic SDK 1.24.0 or Google GenAI 3.12.0 |
| Speech | Sarvam; Bhashini as a backup voice; the browser's own voice |
| Offline | Service worker, Cache Storage, IndexedDB |

**Stage:** a complete prototype on developers' computers, connected to a hosted Supabase database. Not deployed.

## 3. Development history

Sources: git and the transcript of 23 December. Commit times are India time.

| When | Commit | What happened |
|---|---|---|
| 22 Dec 2026, 11:46 | `a2eb266` | Initial commit |
| 22 Dec, 18:09 | `08e52b2` | Both portals added: 171 files, 20,726 lines. The teacher server saved to one JSON file. The Student Portal ran only in the browser, with built-in lessons |
| 22 Dec, 18:52 | `0d02f33` | README rewritten on `main` |
| 23 Dec, 17:59 | `d363d3f` | Both portals connected to one backend: 179 files, 39,897 lines added, 2,101 removed. On `student-backend` |
| 23 Dec, 18:05 | `ac5f0ff` | Pull request 1 merged `student-backend` into `main` |

Status numbers: **1** completed and verified, **2** implemented but not verified, **3** partially implemented, **4** in progress, **5** not started, **6** attempted without success, **7** blocked.

### 3.1 First version of both portals (22 December)

| | |
|---|---|
| Requirement and request | UNKNOWN. No log was found |
| Implemented | Teacher pages for EchoMaps, students, questions and settings, a Fastify server and 22 tests; student pages for lessons, activities, rescue and settings |
| Files | All of commit `08e52b2` |
| Dependencies | React, Vite, Tailwind, Fastify, Zod, the AI SDKs |
| Problems | UNKNOWN |
| Status | 1. Most of it lives on in today's code |

### 3.2 Teacher backend (23 December)

| | |
|---|---|
| Requirement | A complete backend for the existing Teacher Portal, without rebuilding or redesigning its pages |
| Requested | PostgreSQL, sign-in, access rules, the EchoMap pipeline, checking, approval, audio, students, assignments, questions, tests. No invented data or test results. Nothing published without a teacher |
| Implemented | 30 tables with Row Level Security, `/api/v1`, background drafting, reports, edit history, lesson building, learning status, assignments, questions |
| How | The existing Fastify server was extended instead of adding a second one. JSON storage was replaced by PostgreSQL |
| Files created | `server/db/`, `server/repositories/`, `server/routes/`, `jobs.ts`, `lessons.ts`, `speech.ts`, `identity.ts`, the first migration, `AssignmentsPage.tsx`, the panels for reports, changes, audio and learning, and the guides in `docs/` |
| Files modified | Most teacher pages, `shared/`, the three language files |
| Dependencies added | `pg`, `@supabase/supabase-js`, `@fastify/swagger`, `@fastify/swagger-ui`, `@fastify/rate-limit`, `fastify-type-provider-zod`; for development `@electric-sql/pglite`, `@types/pg` |
| Problems | The pasted request was cut off; the user sent the rest later. See 3.6 for bugs |
| Status | 1 for everything without outside services. 2 for AI, speech and reset email |

### 3.3 Hosted database (23 December)

| | |
|---|---|
| Requested | "create a supabase project and set up the database" |
| Implemented | A free project in Mumbai, tables, private storage bucket, access checks |
| Problems | A database function could be called from the browser. It was closed. The first 15 tables were replaced by the final 30, after the user agreed and after a check that they were empty |
| Result | The user seeded the data and signed in |
| Status | 1 |

### 3.4 Student backend and connected Student Portal (23 December)

| | |
|---|---|
| Requested | "now also build the backend for student portal", followed by a long specification |
| Implemented | PIN sign-in, catalogue, lessons, events and sync, Concept Rescue, Learning Twin, questions, voice, offline lessons. The portal now uses the server instead of built-in lessons |
| How | Routes under `/api/v1/student` in the same server. Shared rules in `shared/learning.ts` run on the device and on the server. A second migration adds three tables |
| Files created | `server/student/`, `server/routes/student.ts`, `shared/student.ts`, `shared/learning.ts`, student `src/services/`, `tests/`, `scripts/sw.js` |
| Files removed or moved | `server/{store,account,students}.ts`; student `scripts/build-content.ts`, `src/content/students.ts`, `src/learning/model.ts`, `src/explore/graphSound.ts`. The old lessons moved to `drafts/` |
| Result | The migration was applied to the hosted database after the user agreed. A first PIN and student sign-in worked there. The user reported that their own checks of both apps worked |
| Status | 1 for the core. 2 for real speech, real AI answers and phones |

### 3.5 Sharing and publishing (23 December)

| Task | Result | Status |
|---|---|---|
| Phone link on Wi-Fi, then a public test link | Worked. Closed on request | 1, ended |
| Push from the command line | Failed: no GitHub login on this computer | 6 |
| Publish with GitHub Desktop | Done by the user. `origin/student-backend` is at `d363d3f` | 1 |
| Merge into `main` | Done by the user with pull request 1. Checked on 24 December: `main` holds the same files as `student-backend`, plus the longer README | 1 |
| Permanent hosting | Researched only | 5 |

### 3.6 Bugs found and fixed on 23 December

| Problem | Solution |
|---|---|
| PostgreSQL's `jsonb` returns keys in another order, so unchanged content looked changed | Content is compared without regard to key order |
| A closed version could be saved twice | Status is checked inside the transaction |
| An already used reset link appeared as a server fault | It is now shown as an expired link |
| Library search lost letters while typing | State handling corrected |
| The proxy setting had the wrong form | One trusted proxy hop in production |
| A dead speech service was tried for every sentence | It gives up after four failures in a row |
| A failed AI check lost the draft | The draft is kept, and the report says the check failed |
| A report was called outdated right after approval | Comparison corrected |
| The browser could reach a database function | Rights removed |

## 4. Project structure

The [full tree with all 248 files](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#3-directory-structure) is in the file documentation. The main folders:

```text
GHCI-Hack/
├── README.md                     vision, for GitHub visitors
├── echoshala-teacher-portal/
│   ├── shared/                   rules used by the server and both portals
│   ├── server/                   the one backend
│   │   ├── ai/                   prompts and providers
│   │   ├── data/                 demonstration data
│   │   ├── db/                   connection, roles, migrations
│   │   ├── repositories/         SQL, by kind of record
│   │   ├── routes/               addresses the server answers
│   │   └── student/              student sign-in, events, lessons, answers
│   ├── src/                      teacher website: pages, components, hooks, i18n, lib
│   ├── supabase/migrations/      database structure
│   └── docs/                     guides
└── echoshala-student-portal/
    ├── src/                      student website
    │   ├── audio/ voice/         sound, speech, commands, guidance
    │   ├── components/ pages/    screens
    │   ├── content/ learning/    lesson models, learning record, advice
    │   ├── explore/              diagram, graph, equation, table activities
    │   └── services/ state/      server, storage, sync, settings
    ├── tests/                    tests against the real server code
    └── drafts/                   old lessons, not used
```

The backend sits inside the teacher folder because it began there. It serves both portals.

## 5. File-by-file documentation

Every one of the 248 files has an entry in the [codebase file documentation](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md): what it does, why it exists, its functions, what it uses, who uses it, and its status. The ten files to know first:

| File | Why |
|---|---|
| [shared/echomap.ts](echoshala-teacher-portal/shared/echomap.ts) | The shape of a lesson |
| [shared/portal.ts](echoshala-teacher-portal/shared/portal.ts) | The shape of most data the server sends. Imported by 70 files |
| [shared/learning.ts](echoshala-teacher-portal/shared/learning.ts) | How an event changes a student's record |
| [server/app.ts](echoshala-teacher-portal/server/app.ts) | Puts the server together |
| [server/db/database.ts](echoshala-teacher-portal/server/db/database.ts) | Transactions and database roles |
| [server/maps.ts](echoshala-teacher-portal/server/maps.ts) | Rules for changing and approving a lesson |
| [server/ai/pipeline.ts](echoshala-teacher-portal/server/ai/pipeline.ts) | Prompts, retries, checks |
| [server/routes/student.ts](echoshala-teacher-portal/server/routes/student.ts) | Everything a student may ask for |
| [ReviewPage.tsx](echoshala-teacher-portal/src/pages/ReviewPage.tsx) | The teacher's main work |
| [services/sync.ts](echoshala-student-portal/src/services/sync.ts) | Sends work and fetches changes |

## 6. Functions explained

Functions are explained inside each file's entry. The most important ones, in plain words:

| Function | File | What it does |
|---|---|---|
| `applyEvent` | `shared/learning.ts` | Takes a student's record and one event, and returns the new record. The device and the server both use it, so they agree |
| `asTeacher`, `asStudent` | `server/db/database.ts` | Runs a query with the rights of one person. The database itself then hides everyone else's records |
| `maps.approve` | `server/maps.ts` | Approves only if every section is verified and no flag is open |
| `DraftJobs` | `server/jobs.ts` | A waiting list for AI drafts. It survives a restart |
| `LessonJobs` | `server/lessons.ts` | Splits approved text into short pieces and has each read aloud |
| `route` | `server/student/answers.ts` | Decides whether a question is answered from approved text, is off topic, or goes to the teacher |
| `StudentAccess.signIn` | `server/student/access.ts` | Checks the PIN and locks after repeated mistakes |
| `Sync.receive` | `server/student/events.ts` | Checks each event and stores it once, even if it arrives twice |
| `parseCommand` | student `src/voice/` | Turns "open Science" into an action, in three languages |
| `compareGraphs` | `shared/graph.ts` | Compares a student's graph with the right one and gives hints |

A **function** is a named piece of code that does one job. More terms are in the [glossary](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#2-beginners-glossary).

## 7. Frontend audit

Every component is described in the file documentation, [section 6](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#6-the-teacher-portal-pages-echoshala-teacher-portalsrc) for teachers and [section 7](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#7-the-student-portal-echoshala-student-portal) for students. The component trees are in the [dependency map](PROJECT_FILE_DEPENDENCY_MAP.md#3-component-hierarchy).

### 7.1 Teacher Portal pages

| Page and address | What the teacher sees | Data and state | Known limits |
|---|---|---|---|
| Login | Email, password, language | Form state; `POST /auth/login` | – |
| Reset password `/reset-password` | Ask for a link, or set a new password | Token from the link | Real email never tried |
| Dashboard `/` | Counts, latest lessons, students, questions | `GET /teacher/dashboard` | Refreshes every 15 seconds while visible |
| Library `/echomaps` | Search, filters, sorting, pages | Filters are kept in the address | – |
| New EchoMap `/echomaps/new` | Passage form, languages, samples | Asks for the job's state until the draft is ready | `.txt` and pasted text only |
| Review `/echomaps/:id` | Seven sections, flags, report, changes, recordings, decisions | One map in state, replaced by each server answer | Negative graph values are not drawn in the preview |
| Students `/students` | Class progress, table, search, class filter | `GET /teacher/students` | Refreshes every 15 seconds. Teachers cannot add students, by design, and no sign-up exists |
| Student `/students/:id` | Profile, learning record, materials, PIN | Two requests | Fixed sentence about recordings; student feedback is missing |
| Assign Work `/assignments` | List, form, submissions | Three requests | Students do not receive the work |
| Questions `/questions` | Open and answered questions, reply | Search, topic, status, page | Does not refresh by itself |
| Profile, General, Privacy | Details, preferences, security, requests | `PATCH /me` and others | Privacy text conflicts with the code, see section 23 |

### 7.2 Student Portal pages

| Page and address | What the student meets | Data and state | Known limits |
|---|---|---|---|
| Sign-in | Student ID and PIN, language, guidance | `POST /student/auth/login` | Needs internet the first time |
| Home `/` | Continue, suggestion, progress | Catalogue and record on the device | – |
| Learn `/learn/…` | Subject, chapter, topic | Catalogue | New topic names in English only |
| Lesson `/lesson/:id` | Listen, explore, check, ask, feedback | Three lesson parts; learning events | Activity text in English only |
| Concept Rescue `/rescue/…` | The missing idea, a mini-lesson, practice | Record on the device | Ideas are matched by exact name |
| My Learning Twin `/twin` | Strong and weak ideas, advice with reasons, replies | Calculated on the device | Rules, not AI |
| Offline Lessons `/offline` | Download, pause, update, delete; sync state | IndexedDB | Needs https or `localhost` |
| Settings `/settings` | Mode, voice, speed, theme, sign-out | On the device, then `PATCH /student/me` | – |

### 7.3 How the pages work

| Topic | Teacher Portal | Student Portal |
|---|---|---|
| Routing | React Router in `App.tsx` | The same |
| Navigation | Sidebar, a menu on small screens, header with bell, language and theme | Side menu, behind a *Menu* button on phones, and a fixed bar at the bottom with Listen, Speak, Repeat and Help |
| Data loading | `useResource` for reading, `api` for writing. `useLive` refreshes five places every 15 seconds: dashboard, students, one student, assignments, notifications | Device first, then the server through `services/` |
| Shared state | React context for session and language | Small stores outside React, read with hooks |
| Forms | Labelled fields, errors beside them, Zod rules shared with the server | Large controls; every action also by keyboard, touch and voice |
| Dialogs | One `Dialog` component on the browser's `<dialog>` | Its own copy |
| Messages | Status messages announced to screen readers | The same, and spoken |
| Responsive layout | Checked at 390 px on six pages | Checked at 390 px on nine pages |
| Accessibility | Labels, visible focus, text size, reduced motion, visuals as text | Designed for use without sight: three modes, spoken guidance, tones, vibration |
| Design | Poppins, colours as theme tokens, light and dark | The same look, larger controls |

Reusable pieces are in each app's `src/components/ui/`.

### 7.4 Elements without working logic

No button without an action, and no empty "coming soon" page, was found. These elements show less than they suggest: the recording line in the materials list, the profile photo, the submissions list, and correction or deletion requests. Details are in the [gap analysis](FRONTEND_BACKEND_GAP_ANALYSIS.md#4-mock-data-fixed-text-and-unused-endpoints).

## 8. Backend audit

### 8.1 A request from start to end

```mermaid
sequenceDiagram
  participant B as Browser
  participant F as Fastify
  participant H as Route handler
  participant D as PostgreSQL
  B->>F: PATCH /api/v1/echomaps/:id with cookie
  F->>F: Rate limit, read cookie, find the session
  F->>F: Zod checks address and body
  F->>H: Checked request
  H->>D: Start a transaction as role portal_teacher
  D->>D: Row Level Security filters rows
  D-->>H: Rows
  H->>D: Save version, edit history, log
  H-->>F: Result
  F->>F: Zod checks the answer
  F-->>B: JSON
```

### 8.2 Parts

| Part | Where | Job |
|---|---|---|
| Start | `server/index.ts`, `config.ts` | Reads settings, checks migrations, starts the queues |
| Middleware | `server/app.ts` | Limits, cookies, errors, headers, static pages |
| Routes, which act as controllers | `server/routes/` | One file per area |
| Business logic | `maps.ts`, `jobs.ts`, `lessons.ts`, `auth.ts`, `student/` | Rules |
| Repositories | `server/repositories/` | SQL |
| AI and speech | `server/ai/`, `speech.ts` | Outside services |
| Errors | `server/errors.ts` | Safe messages |

### 8.3 Security and limits

| Topic | How it works |
|---|---|
| Teacher session | Random token in an HttpOnly, SameSite=Strict cookie, 12 hours. Only its SHA-256 hash is stored |
| Student session | The same, on path `/api/v1/student`, 30 days |
| Wrong passwords | Teacher: 8 tries in 15 minutes, counted in memory. Student: locked 15 minutes after every 5 wrong PINs; after 20, a new PIN is needed |
| Rights | The server uses the roles `portal_teacher` and `portal_student`. Row Level Security decides which rows they see |
| Requests | 300 a minute per address; student sign-in 60, voice 30, questions 10 |
| Size | 1 MB; voice 2 MB |
| Browser access to the database | None |
| Cross-site requests | No CORS. Pages and API must share one address |

### 8.4 Errors

| Status | Meaning |
|---|---|
| 400 | Something in the request is not valid |
| 401, 403 | Not signed in; not allowed |
| 404 | Does not exist, or belongs to someone else. The answer does not say which |
| 409 | Changed or closed in the meantime |
| 422 | Nothing was heard in a recording |
| 429 | Too many tries |
| 500 | An unexpected fault. Details go to the server log only |
| 502, 503 | An outside service failed or is not set up |

Every error has the form `{ "error": "message" }`. Student errors also have a `code`, so that the app can say it in the student's language.

## 9. Configuration files

| File | Controls | Important settings | If you change it |
|---|---|---|---|
| teacher `package.json` | Packages and commands for the server and teacher pages | `engines` Node 22.18 or later | Run `npm install`, commit the lock file |
| student `package.json` | The same for the Student Portal | – | The same |
| `package-lock.json`, both | Exact versions | – | Never edit by hand |
| `tsconfig.json`, both | Points to the other two | – | Rarely needed |
| `tsconfig.app.json` | Type rules for pages | Unused names are errors; `erasableSyntaxOnly`, because Node runs the shared files directly | New errors may appear in many files |
| `tsconfig.node.json` | Type rules for server and tools | – | Affects the server |
| `vite.config.ts`, teacher | Development address and build | `/api` is forwarded to port 8787 | Pages may lose the server |
| `vite.config.ts`, student | The same; also makes the service worker | Port 5174; `ECHOSHALA_SERVER`; file access to the teacher folder | Offline use may break |
| `eslint.config.js`, both | Code style and React rules | – | Lint results change |
| `.env.example` | Names of all settings, without values | See section 22 | Keep it in step with `config.ts` |
| `.env` | Real settings and secrets | Not in git | The server starts with other services. **Never commit it** |
| `.gitignore`, in the root and in the apps | What git leaves out | `.env`, `server/.data`, `node_modules`, `dist` | Secrets could be committed |
| `index.html`, both | First page and its language, title, icon | – | Affects every page |
| `supabase/migrations/*.sql` | Database structure | Applied in order, once | Never edit an applied file. Add a new one |

There is no Docker, CI, hosting or licence file. Full entries: [server and Teacher Portal](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#512-teacher-portal-configuration), [Student Portal](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#713-configuration-and-scripts).

## 10. Technical architecture

```mermaid
flowchart TB
  subgraph Devices
    T["Teacher's browser<br/>React"]
    S["Student's phone or computer<br/>React, service worker, IndexedDB"]
  end
  subgraph Server["One Node.js server"]
    API["Fastify API<br/>/api/v1"]
    J["Queues for drafts and recordings"]
  end
  subgraph Supabase
    PG[("PostgreSQL")]
    AU["Auth"]
    BU["Private storage"]
  end
  T --> API
  S --> API
  API --> PG
  API --> AU
  J --> PG
  J --> BU
  J -.-> AI["Claude or Gemini"]
  API -.-> AI
  J -.-> SP["Sarvam, Bhashini"]
  API -.-> SP
```

Dashed lines have never been used with real keys.

### Life of a lesson

```mermaid
stateDiagram-v2
  [*] --> Pending: draft made
  Pending --> InReview: a section is edited or verified, or the draft is submitted
  Pending --> NeedsRevision: changes requested
  InReview --> NeedsRevision: changes requested
  NeedsRevision --> InReview: every marked section dealt with
  InReview --> Approved: every section verified, no open flag
  InReview --> Rejected: with a reason
  Approved --> Pending: an edit starts a new version
  Rejected --> Pending: an edit starts a new version
```

The diagram shows the usual way. Submitting only tells the other teachers that the draft is ready; it is not required for approval. An approved version never changes. Editing it makes a new version, and students keep the old one until the new one is approved.

### Main design ideas

1. **One set of rules.** `shared/` is used by server and portals, so they cannot disagree.
2. **The database protects itself.** Access rules, closed versions and logs hold even if the server has a bug.
3. **Offline first for students.** The device works alone and sends events later. An event sent twice counts once.
4. **The teacher decides.** AI output is always a draft. A question gets approved text or a teacher, never free AI text.
5. **It works without keys.** Samples replace AI, the device voice replaces recordings, the teacher replaces automatic answers.

## 11. File dependencies

See the [dependency map](PROJECT_FILE_DEPENDENCY_MAP.md). Results in short:

- **Entry points:** two pages, one server, four server commands, the service worker, and the tests.
- **Most used files:** `shared/portal.ts` (70 files), student `content/types.ts` (43), teacher `hooks/language.ts` (43), `shared/echomap.ts` (32), `db/database.ts` (30).
- **Circular imports:** none. **Broken imports:** none.
- **Unused:** the two files in `drafts/`, the package `recharts`, ten exports.

## 12. Execution flows

The file documentation describes [25 flows in 12 steps each](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#9-execution-flows-step-by-step), from the click to the result, with the place where each can break. The most important one:

```mermaid
sequenceDiagram
  participant T as Teacher
  participant S as Server
  participant D as Database
  participant L as Student's device
  T->>S: Passage
  S->>D: Job
  S->>S: Draft with AI, or a sample
  S->>D: Version 1, rule report
  T->>S: Edit, verify seven sections, approve
  S->>D: Approved version, log, recording job
  L->>S: Catalogue, lesson parts
  S-->>L: Approved text only
  L->>L: Listen, explore, answer, also offline
  L->>S: Events
  S->>D: Record
  T->>S: Open the student
  S-->>T: Gaps and suggested status
```

**Flows that stop on the way:** assignments (students never see them), requests for correction or deletion (nobody can answer in the app), student feedback (stored, not shown to teachers).

## 13. Feature documentation

The [gap analysis](FRONTEND_BACKEND_GAP_ANALYSIS.md#3-every-feature-in-detail) has a full record for each of the 47 features: files, endpoints, tables, missing work. This table gives the status label. "Partially functional" includes features whose code is complete but whose outside service was never tried.

| Feature | Purpose | Label | Verification | Main limit |
|---|---|---|---|---|
| [Sign-in and sign-out of teachers](FRONTEND_BACKEND_GAP_ANALYSIS.md#31-sign-in-and-sign-out-of-teachers) | Check email and password, keep the teacher signed in | Fully functional | Verified by tests or a browser check | None |
| [Forgotten password](FRONTEND_BACKEND_GAP_ANALYSIS.md#32-forgotten-password) | Send an email link and accept a new password | Partially functional | UNVERIFIED with the real service or device | No missing code. A real email has never been sent |
| [Dashboard](FRONTEND_BACKEND_GAP_ANALYSIS.md#33-dashboard) | Counts, latest EchoMaps, students, questions | Fully functional | Verified by tests or a browser check | None |
| [EchoMap library: search, filter, sort](FRONTEND_BACKEND_GAP_ANALYSIS.md#34-echomap-library-search-filter-sort) | Find lessons | Fully functional | Verified by tests or a browser check | None |
| [Draft an EchoMap from a saved sample](FRONTEND_BACKEND_GAP_ANALYSIS.md#35-draft-an-echomap-from-a-saved-sample) | Make a draft without an AI key | Mocked | Verified by tests or a browser check | None |
| [Draft an EchoMap with AI from any passage](FRONTEND_BACKEND_GAP_ANALYSIS.md#36-draft-an-echomap-with-ai-from-any-passage) | Turn a pasted passage into a structured lesson | Partially functional | UNVERIFIED with the real service or device | No missing code. Never run against Claude or Gemini |
| [Upload a PDF or a photo of a textbook page](FRONTEND_BACKEND_GAP_ANALYSIS.md#37-upload-a-pdf-or-a-photo-of-a-textbook-page) | Read a textbook file | Planned | Nothing to test | File upload, text reading (OCR), page choice, storage |
| [Edit an EchoMap and see every change](FRONTEND_BACKEND_GAP_ANALYSIS.md#38-edit-an-echomap-and-see-every-change) | Save edits, warn if someone else edited | Fully functional | Verified by tests or a browser check | None |
| [Verify sections, flags, submit, request changes, reject, approve](FRONTEND_BACKEND_GAP_ANALYSIS.md#39-verify-sections-flags-submit-request-changes-reject-approve) | No lesson reaches students without a teacher | Fully functional | Verified by tests or a browser check | None |
| [Rule check of a lesson](FRONTEND_BACKEND_GAP_ANALYSIS.md#310-rule-check-of-a-lesson) | Find mistakes that rules can find | Fully functional | Verified by tests or a browser check | None |
| [AI check and AI redraft of a section](FRONTEND_BACKEND_GAP_ANALYSIS.md#311-ai-check-and-ai-redraft-of-a-section) | A second AI reading, and a new draft of marked sections | Partially functional | UNVERIFIED with the real service or device | No missing code. Never run against a real AI |
| [Start an EchoMap by hand](FRONTEND_BACKEND_GAP_ANALYSIS.md#312-start-an-echomap-by-hand) | Write a lesson without AI | Backend-only | Backend tested | A button or form. The server part is ready |
| [List of old versions](FRONTEND_BACKEND_GAP_ANALYSIS.md#313-list-of-old-versions) | See earlier versions | Backend-only | Backend tested | Endpoint has no caller |
| [Lesson recordings](FRONTEND_BACKEND_GAP_ANALYSIS.md#314-lesson-recordings) | Make and play natural speech for approved lessons | Partially functional | UNVERIFIED with the real service or device | No missing code. No real recording has been made. Storage in Supabase untried |
| [Student list and class progress](FRONTEND_BACKEND_GAP_ANALYSIS.md#315-student-list-and-class-progress) | See the class | Fully functional | Verified by tests or a browser check | None |
| [Edit a student](FRONTEND_BACKEND_GAP_ANALYSIS.md#316-edit-a-student) | Nickname, class, language, accessibility | Fully functional | Verified by tests or a browser check | None |
| [Give a student a PIN](FRONTEND_BACKEND_GAP_ANALYSIS.md#317-give-a-student-a-pin) | Make sign-in possible | Fully functional | Verified by tests or a browser check | None |
| [Enrol a real student](FRONTEND_BACKEND_GAP_ANALYSIS.md#318-enrol-a-real-student) | Enrol a child | Planned | Nothing to test | A real sign-up. By design, teachers cannot add students (a test checks it), and `register()` waits for a sign-up service that does not exist |
| [Learning record and learning status](FRONTEND_BACKEND_GAP_ANALYSIS.md#319-learning-record-and-learning-status) | See gaps and decide the next level | Fully functional | Verified by tests or a browser check | The page does not refresh by itself |
| [Show the teacher the student's feedback](FRONTEND_BACKEND_GAP_ANALYSIS.md#320-show-the-teacher-the-students-feedback) | See "I understood this", "diagram was hard" and similar | Partially functional | The existing part is verified | Repository query, response field, panel |
| [Learning materials list of a student](FRONTEND_BACKEND_GAP_ANALYSIS.md#321-learning-materials-list-of-a-student) | What the student can use | Partially functional | The existing part is verified | The line about recordings is a fixed sentence: always "not available yet" |
| [Assignments, teacher side](FRONTEND_BACKEND_GAP_ANALYSIS.md#322-assignments-teacher-side) | Create and change work, see what was handed in | Partially functional | The existing part is verified | Students never see the work, see the next row |
| [Assignments, student side](FRONTEND_BACKEND_GAP_ANALYSIS.md#323-assignments-student-side) | See work, do it, hand it in | Planned | Nothing to test | Routes, database rights, page, offline handling, optional voice answers |
| [Student questions: read, reply, resolve](FRONTEND_BACKEND_GAP_ANALYSIS.md#324-student-questions-read-reply-resolve) | Answer what the lesson could not | Fully functional | Verified by tests or a browser check | The list does not refresh by itself |
| [Notifications](FRONTEND_BACKEND_GAP_ANALYSIS.md#325-notifications) | Messages about new events | Fully functional | Verified by tests or a browser check | Messages about new students come only from demonstration sign-ups |
| [Profile and general settings](FRONTEND_BACKEND_GAP_ANALYSIS.md#326-profile-and-general-settings) | Save details, language, theme, text size | Fully functional | Verified by tests or a browser check | None |
| [Profile picture](FRONTEND_BACKEND_GAP_ANALYSIS.md#327-profile-picture) | Show a photo | Planned | Nothing to test | Upload, storage, column |
| [Privacy: password, other sessions, export, activity](FRONTEND_BACKEND_GAP_ANALYSIS.md#328-privacy-password-other-sessions-export-activity) | Control over the account | Fully functional | Verified by tests or a browser check | None |
| [Correction and deletion requests](FRONTEND_BACKEND_GAP_ANALYSIS.md#329-correction-and-deletion-requests) | Ask the administrator to act | Partially functional | The existing part is verified | Nobody can see or finish a request in the app |
| [Administrator area](FRONTEND_BACKEND_GAP_ANALYSIS.md#330-administrator-area) | Manage teachers, access, requests | Planned | Nothing to test | Pages and endpoints |
| [Sign-in and sign-out of students](FRONTEND_BACKEND_GAP_ANALYSIS.md#331-sign-in-and-sign-out-of-students) | Student ID and PIN, usable by voice and keyboard | Fully functional | Verified by tests or a browser check | None |
| [Subjects, chapters, topics](FRONTEND_BACKEND_GAP_ANALYSIS.md#332-subjects-chapters-topics) | Find an approved lesson | Fully functional | Verified by tests or a browser check | Names of new topics appear in English only: 16 titles are translated in a fixed list |
| [Listen to a lesson](FRONTEND_BACKEND_GAP_ANALYSIS.md#333-listen-to-a-lesson) | Speech with highlighted sentences | Fully functional | Verified by tests or a browser check | None |
| [Explore diagrams, graphs, equations and tables](FRONTEND_BACKEND_GAP_ANALYSIS.md#334-explore-diagrams-graphs-equations-and-tables) | Understand visuals by touch and sound | Fully functional | Verified by tests or a browser check | Text of these activities is English only (decided). The count of explored parts restarts after a reload |
| [Questions with feedback](FRONTEND_BACKEND_GAP_ANALYSIS.md#335-questions-with-feedback) | Practise and find gaps | Fully functional | Verified by tests or a browser check | None |
| [Concept Rescue](FRONTEND_BACKEND_GAP_ANALYSIS.md#336-concept-rescue) | Repair a missing earlier idea | Fully functional | Verified by tests or a browser check | Finds an idea only if the name matches exactly |
| [My Learning Twin](FRONTEND_BACKEND_GAP_ANALYSIS.md#337-my-learning-twin) | Progress, strong and weak ideas, advice | Fully functional | Verified by tests or a browser check | Advice comes from rules, not from AI |
| [Ask a question, answered from the lesson](FRONTEND_BACKEND_GAP_ANALYSIS.md#338-ask-a-question-answered-from-the-lesson) | An immediate answer from approved text | Partially functional | UNVERIFIED with the real service or device | No missing code. Never run against a real AI. The privacy page says questions are not sent |
| [Ask the teacher and read the reply](FRONTEND_BACKEND_GAP_ANALYSIS.md#339-ask-the-teacher-and-read-the-reply) | A person answers | Fully functional | Verified by tests or a browser check | Needs the internet to send |
| [Voice commands in the browser](FRONTEND_BACKEND_GAP_ANALYSIS.md#340-voice-commands-in-the-browser) | Use the app by speaking | Partially functional | UNVERIFIED with the real service or device | Tested only with simulated speech |
| [Voice commands through the speech service](FRONTEND_BACKEND_GAP_ANALYSIS.md#341-voice-commands-through-the-speech-service) | Recognition where the browser has none | Partially functional | UNVERIFIED with the real service or device | No missing code. Never run against Sarvam |
| [Spoken guidance and one-finger use](FRONTEND_BACKEND_GAP_ANALYSIS.md#342-spoken-guidance-and-one-finger-use) | Usable without sight | Partially functional | UNVERIFIED with the real service or device | Never tried with TalkBack or VoiceOver, or by a blind student |
| [Offline lessons](FRONTEND_BACKEND_GAP_ANALYSIS.md#343-offline-lessons) | Learn without internet | Fully functional | Verified by tests or a browser check | None |
| [Sync of offline work](FRONTEND_BACKEND_GAP_ANALYSIS.md#344-sync-of-offline-work) | No work is lost or counted twice | Fully functional | Verified by tests or a browser check | None |
| [Settings on every device](FRONTEND_BACKEND_GAP_ANALYSIS.md#345-settings-on-every-device) | Keep language, speed, theme | Fully functional | Verified by tests or a browser check | None |
| [Student feedback buttons](FRONTEND_BACKEND_GAP_ANALYSIS.md#346-student-feedback-buttons) | Say how the lesson went | Fully functional | Verified by tests or a browser check | Used for the student's own advice. Teachers do not see it |
| [Keyed interface for another student app](FRONTEND_BACKEND_GAP_ANALYSIS.md#347-keyed-interface-for-another-student-app) | Let another program read approved lessons | Backend-only | Backend tested | No caller. The Student Portal uses `/student` instead |

### The main features in more detail

**EchoMap drafting.** *Workflow:* passage of 40 to 12,000 characters, subject, topic, languages → background job → draft. *Processing:* the AI must return JSON that fits the schema; if not, it gets the list of problems and tries again, three times at most. Rules then check the content. *Limits:* two drafts at once, three waiting per teacher. *Verified:* with samples and a stand-in AI.

**Review and approval.** *Workflow:* seven sections, each verified by the teacher; flags fixed or dismissed; then approval. *Processing:* editing a section removes its verification. Two people editing get a warning instead of lost work. *Verified:* tests and browser check.

**Recordings.** *Workflow:* start after approval. *Processing:* text pieces of up to 2,000 characters, each with its own state and retry. *External:* Sarvam, then Bhashini. *Limits:* a failure never undoes the approval. *Verified:* with stand-in speech only.

**Lesson activities.** *Diagrams:* regions found by finger or keyboard, with names, tones and links. *Graphs:* values as rising and falling notes, and a graph the student builds. *Equations:* balancing by counting atoms. *Tables:* cell by cell. *Verified:* tests and headless browser. *Not verified:* fingers on a phone.

**Concept Rescue.** After a wrong answer the app looks for the idea behind it, offers a short lesson and practice, then repeats the question. *Limit:* it needs an approved lesson that teaches an idea of exactly that name.

**My Learning Twin.** Shows strong and weak ideas and gives advice, each with its reason. *Processing:* fixed rules on the student's own events. It is not AI.

**Learning status.** The server suggests *Needs basics* (below 50% or an open gap), *On track*, or *Ready for challenge* (85% and at least 5 answers). It looks at the last 10 answers and needs at least 3. The teacher decides; a different choice needs a reason.

**Questions.** With an AI key, the question is matched to approved passages of that lesson, and the student gets those passages word for word. Unclear questions, and all questions without a key, go to the teacher. *Verified:* with a stand-in AI.

**Offline and sync.** Lessons, recordings and waiting events are stored on the device. Up to 200 events go in one request. *Verified:* tests against the real server code and a headless browser.

## 14. Database

**Technology:** PostgreSQL. In production and with a filled `.env`, on Supabase. Without settings, PGlite: PostgreSQL inside Node, stored in `server/.data`. 33 tables, 2 views, 2 migration files. The server records applied migrations in `portal_meta.migrations`.

**Terms:** a *primary key* (PK) identifies a row. A *foreign key* (FK) points to a row in another table. An *index* makes searching fast. A *constraint* is a rule the database enforces. A *migration* is a file that changes the structure.

### 14.1 Relationships

```mermaid
erDiagram
  profiles ||--|| teacher_profiles : is
  teacher_profiles ||--o{ portal_sessions : has
  teacher_profiles ||--o{ student_teachers : teaches
  student_profiles ||--o{ student_teachers : "taught by"
  chapters ||--o{ topics : contains
  topics |o--o{ echomaps : "taught by"
  echomaps ||--|{ echomap_versions : has
  echomap_versions ||--o{ verification_reports : "checked in"
  echomap_versions ||--o{ echomap_edit_history : "changed in"
  echomap_versions ||--o{ approval_logs : "decided in"
  echomap_versions ||--o| lesson_compilations : "built by"
  echomap_versions ||--o{ audio_assets : "read aloud in"
  echomap_versions ||--o{ practice_questions : "asked in"
  student_profiles ||--o{ learning_sessions : does
  learning_sessions ||--o{ progress_events : "answers in"
  student_profiles ||--o{ student_concept_mastery : has
  student_profiles ||--o{ learning_status_decisions : "judged in"
  student_profiles ||--o{ topic_completions : finishes
  assignments ||--|{ assignment_students : "given to"
  assignment_students ||--o{ assignment_submissions : "hands in"
  student_profiles ||--o{ student_questions : asks
  student_questions ||--o{ teacher_replies : "answered by"
  student_profiles ||--o| student_access : "signs in with"
  student_profiles ||--o{ student_sessions : has
  student_profiles ||--o{ student_events : does
```

### 14.2 Rules inside the database

- An approved or rejected version cannot be changed or deleted. Reports, edits, decisions, student events and the audit log cannot be rewritten.
- A lesson has at most one open version. The same passage has at most one active job. A teacher has at most one open deletion request.
- An approval needs a person and a time. A rejection and a changed learning status need a reason.
- Every table has Row Level Security. A teacher reaches only their own students (an admin more), a student only their own records and approved lessons.
- The roles that Supabase gives to browsers have no rights.

### 14.3 Tables and columns

Made from the migration files. "Rules" shows keys, checks and defaults as written in SQL, slightly shortened. Where the second migration replaced a check, the newer one is listed under "Rules for the whole table" and is the one that counts.

#### `profiles`

Accounts. On Supabase, `profiles.id` is the Supabase Auth user. The view `teachers` joins the two

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK` |
| `email` | text | `not null` |
| `name` | text | `not null` |
| `access` | text | `not null default 'teacher' check (access in ('teacher', 'admin'))` |
| `status` | text | `not null default 'Active' check (status in ('Active', 'Suspended'))` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

Rules for the whole table: `constraint profiles_auth_user foreign key (id) references auth.users (id)`.

Indexes: `profiles_email` unique (lower(email)).

#### `teacher_profiles`

Accounts. On Supabase, `profiles.id` is the Supabase Auth user. The view `teachers` joins the two

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK FK → profiles (id)` |
| `role` | text | `not null` |
| `subjects` | text | `not null default ''` |
| `grades` | text[] | `not null default '{}'` |
| `experience_years` | int | `check (experience_years between 0 and 60)` |
| `school` | text | `not null default ''` |
| `settings` | jsonb | `not null` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

#### `portal_sessions`

Signed-in devices. Only a hash of each token

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK` |
| `token_hash` | text | `not null unique` |
| `teacher_id` | uuid | `not null FK → teacher_profiles (id) on delete cascade` |
| `device` | text | `not null` |
| `created_at` | timestamptz | `not null` |
| `last_seen_at` | timestamptz | `not null` |
| `expires_at` | timestamptz | `not null` |

Indexes: `portal_sessions_teacher` (teacher_id).

#### `chapters`

The catalogue. A chapter number stays empty until someone checks it against the textbook

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK` |
| `subject` | text | `not null` |
| `number` | int |  |
| `name` | text | `not null` |
| `position` | int | `not null` |
| `demo` | boolean | `not null default false` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

Rules for the whole table: `unique (subject, name)`.

#### `topics`

The catalogue. A chapter number stays empty until someone checks it against the textbook

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK` |
| `chapter_id` | uuid | `not null FK → chapters (id)` |
| `position` | int | `not null` |
| `title` | text | `not null` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

Rules for the whole table: `unique (chapter_id, position)`.

#### `echomaps`

Lessons and every version of them. The view `echomap_library` has one row per lesson

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK` |
| `topic_id` | uuid | `FK → topics (id)` |
| `synthetic` | boolean | `not null` |
| `created_by` | uuid | `FK → teacher_profiles (id)` |
| `created_at` | timestamptz | `not null default now()` |

Indexes: `echomaps_topic` (topic_id); `echomaps_creator` (created_by).

#### `echomap_versions`

Lessons and every version of them. The view `echomap_library` has one row per lesson

| Column | Type | Rules |
|---|---|---|
| `map_id` | uuid | `not null FK → echomaps (id)` |
| `version` | int | `not null check (version > 0)` |
| `schema_version` | int | `not null` |
| `status` | text | `not null check (status in ('Pending', 'In Review', 'Needs Revision', 'Approved', 'Rejected'))` |
| `subject` | text | `not null` |
| `chapter_number` | int | `not null` |
| `chapter_name` | text | `not null` |
| `topic` | text | `not null` |
| `textbook` | text | `not null` |
| `page` | text | `not null` |
| `passage` | text | `not null` |
| `languages` | text[] | `not null check (languages <@ array['en', 'mr', 'hi'] and 'en' = any (languages))` |
| `content` | jsonb | `not null` |
| `flags` | jsonb | `not null` |
| `reviews` | jsonb | `not null` |
| `generator` | jsonb | `not null` |
| `generated_at` | timestamptz | `not null` |
| `updated_at` | timestamptz | `not null` |
| `submitted_by` | text |  |
| `submitted_at` | timestamptz |  |
| `verified_by` | text |  |
| `approved_at` | timestamptz |  |
| `rejection_reason` | text |  |

Rules for the whole table: `primary key (map_id, version)`; `constraint approved_by_someone check (status <> 'Approved' or (verified_by is not null and approved_at is not null))`; `constraint rejected_for_a_reason check (status <> 'Rejected' or coalesce(trim(rejection_reason), '') <> '')`.

Indexes: `one_open_version` unique (map_id) where status not in ('Approved', 'Rejected').

#### `generation_jobs`

Drafts in progress, and every call to an AI model, including failures

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK` |
| `teacher_id` | uuid | `not null FK → teacher_profiles (id)` |
| `input_hash` | text | `not null` |
| `reference` | jsonb | `not null` |
| `passage` | text | `not null` |
| `languages` | text[] | `not null` |
| `status` | text | `not null default 'queued' check (status in ('queued', 'running', 'succeeded', 'failed'))` |
| `attempts` | int | `not null default 0` |
| `error` | text |  |
| `map_id` | uuid | `FK → echomaps (id)` |
| `created_at` | timestamptz | `not null default now()` |
| `started_at` | timestamptz |  |
| `finished_at` | timestamptz |  |

Indexes: `one_active_job_per_input` unique (teacher_id, input_hash) where status in ('queued', 'running'); `generation_jobs_waiting` (created_at) where status in ('queued', 'running'); `generation_jobs_map` (map_id).

#### `ai_attempts`

Drafts in progress, and every call to an AI model, including failures

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `job_id` | uuid | `FK → generation_jobs (id)` |
| `map_id` | uuid | `FK → echomaps (id)` |
| `purpose` | text | `not null check (purpose in ('draft', 'redraft', 'check'))` |
| `provider` | text | `not null` |
| `model` | text | `not null` |
| `attempt` | int | `not null` |
| `outcome` | text | `not null check (outcome in ('ok', 'invalid output', 'provider error'))` |
| `detail` | text | `not null default ''` |
| `milliseconds` | int | `not null` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `constraint ai_attempts_purpose_check check (purpose in ('draft', 'redraft', 'check', 'question'))`.

Indexes: `ai_attempts_job` (job_id); `ai_attempts_map` (map_id).

#### `verification_reports`

The result of each check

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `seq` | bigint | `generated always as identity` |
| `map_id` | uuid | `not null` |
| `version` | int | `not null` |
| `requested_by` | text | `not null` |
| `ai_status` | text | `not null check (ai_status in ('checked', 'not set up', 'failed'))` |
| `checker` | text |  |
| `checks` | jsonb | `not null` |
| `flags` | jsonb | `not null` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `foreign key (map_id, version) references echomap_versions (map_id, version)`.

Indexes: `verification_reports_version` (map_id, version, seq desc).

#### `echomap_edit_history`

Every edit: field, old value, new value, editor, time

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `seq` | bigint | `generated always as identity` |
| `map_id` | uuid | `not null` |
| `version` | int | `not null` |
| `section` | text | `not null` |
| `item_id` | text | `not null` |
| `item_name` | text | `not null` |
| `change` | text | `not null check (change in ('added', 'changed', 'removed'))` |
| `field` | text | `not null default ''` |
| `before` | jsonb |  |
| `after` | jsonb |  |
| `editor_id` | uuid | `FK → teacher_profiles (id)` |
| `editor_name` | text | `not null` |
| `origin` | text | `not null check (origin in ('teacher', 'ai'))` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `foreign key (map_id, version) references echomap_versions (map_id, version)`.

Indexes: `echomap_edit_history_map` (map_id, seq desc); `echomap_edit_history_editor` (editor_id).

#### `approval_logs`

Every approval, rejection, revision request and submission, with reasons

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `seq` | bigint | `generated always as identity` |
| `map_id` | uuid | `not null` |
| `version` | int | `not null` |
| `decision` | text | `not null check (decision in ('Submitted', 'Approved', 'Rejected', 'Changes requested'))` |
| `sections` | jsonb | `not null default '[]'` |
| `reason` | text | `not null default ''` |
| `teacher_id` | uuid | `FK → teacher_profiles (id)` |
| `by_name` | text | `not null` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `foreign key (map_id, version) references echomap_versions (map_id, version)`; `constraint reason_given check (decision not in ('Rejected', 'Changes requested') or trim(reason) <> '')`.

Indexes: `approved_once` unique (map_id, version) where decision = 'Approved'; `approval_logs_map` (map_id, seq desc); `approval_logs_teacher` (teacher_id).

#### `lesson_compilations`

Building an approved lesson, and each recording with its own state

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK` |
| `map_id` | uuid | `not null` |
| `version` | int | `not null` |
| `status` | text | `not null default 'queued' check (status in ('queued', 'running', 'complete', 'failed'))` |
| `attempts` | int | `not null default 0` |
| `error` | text |  |
| `scripts` | jsonb |  |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |
| `started_at` | timestamptz |  |
| `finished_at` | timestamptz |  |

Rules for the whole table: `unique (map_id, version)`; `foreign key (map_id, version) references echomap_versions (map_id, version)`.

Indexes: `lesson_compilations_waiting` (created_at) where status in ('queued', 'running').

#### `audio_assets`

Building an approved lesson, and each recording with its own state

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `map_id` | uuid | `not null` |
| `version` | int | `not null` |
| `lesson_language` | text | `not null check (lesson_language in ('en', 'mr', 'hi'))` |
| `segment` | text | `not null` |
| `position` | int | `not null` |
| `spoken_language` | text | `not null check (spoken_language in ('en', 'mr', 'hi'))` |
| `voice` | text | `not null` |
| `status` | text | `not null default 'pending' check (status in ('pending', 'ready', 'failed', 'unavailable'))` |
| `provider` | text |  |
| `path` | text |  |
| `mime` | text |  |
| `bytes` | int |  |
| `error` | text |  |
| `attempts` | int | `not null default 0` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

Rules for the whole table: `unique (map_id, version, lesson_language, voice, segment)`; `foreign key (map_id, version) references echomap_versions (map_id, version)`; `constraint ready_has_a_file check (status <> 'ready' or (path is not null and mime is not null and provider is not null))`.

#### `practice_questions`

Questions copied from the approved version

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `map_id` | uuid | `not null` |
| `version` | int | `not null` |
| `question_key` | text | `not null` |
| `topic_id` | uuid | `FK → topics (id)` |
| `kind` | text | `not null check (kind in ('diagnostic', 'practice'))` |
| `question` | text | `not null` |
| `options` | text[] | `not null` |
| `answer` | int | `not null check (answer >= 0 and answer < cardinality(options))` |
| `explanation` | text | `not null` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `unique (map_id, version, question_key)`; `foreign key (map_id, version) references echomap_versions (map_id, version)`.

Indexes: `practice_questions_topic` (topic_id).

#### `student_profiles`

Students, and which teacher may see them

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `code` | text | `not null unique` |
| `alias` | text | `not null` |
| `avatar_url` | text |  |
| `language` | text | `not null check (language in ('en', 'mr', 'hi'))` |
| `grade` | text | `check (grade in ('Class 8', 'Class 9', 'Class 10'))` |
| `accessibility` | text | `check (accessibility in ('Blind', 'Non-blind'))` |
| `synthetic` | boolean | `not null` |
| `registered_at` | timestamptz |  |
| `chapter_id` | uuid | `FK → chapters (id)` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |
| `preferences` | jsonb | `not null default '{}' check (jsonb_typeof(preferences) = 'object')` |

Indexes: `student_profiles_chapter` (chapter_id).

#### `student_teachers`

Students, and which teacher may see them

| Column | Type | Rules |
|---|---|---|
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `teacher_id` | uuid | `not null FK → teacher_profiles (id)` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `primary key (student_id, teacher_id)`.

Indexes: `student_teachers_teacher` (teacher_id).

#### `topic_completions`

Finished topics, activity and single answers

| Column | Type | Rules |
|---|---|---|
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `topic_id` | uuid | `not null FK → topics (id)` |
| `completed_at` | timestamptz | `not null` |

Rules for the whole table: `primary key (student_id, topic_id)`.

Indexes: `topic_completions_topic` (topic_id).

#### `learning_sessions`

Finished topics, activity and single answers

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `topic_id` | uuid | `not null FK → topics (id)` |
| `kind` | text | `not null check (kind in ('lesson', 'practice', 'rescue'))` |
| `started_at` | timestamptz | `not null` |
| `ended_at` | timestamptz | `check (ended_at >= started_at)` |
| `concept` | text |  |
| `gap` | text |  |
| `resolved` | boolean |  |

Rules for the whole table: `constraint rescue_has_a_gap check (kind <> 'rescue' or (concept is not null and gap is not null and resolved is not null))`.

Indexes: `learning_sessions_student` (student_id, started_at desc); `learning_sessions_topic` (topic_id).

#### `progress_events`

Finished topics, activity and single answers

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `session_id` | uuid | `FK → learning_sessions (id) on delete cascade` |
| `topic_id` | uuid | `not null FK → topics (id)` |
| `concept` | text | `not null` |
| `correct` | boolean | `not null` |
| `mistake` | text |  |
| `answered_at` | timestamptz | `not null` |

Rules for the whole table: `constraint mistakes_are_wrong_answers check (mistake is null or not correct)`.

Indexes: `progress_events_student` (student_id, topic_id, answered_at desc); `progress_events_session` (session_id); `progress_events_topic` (topic_id).

#### `student_concept_mastery`

A score per concept

| Column | Type | Rules |
|---|---|---|
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `topic_id` | uuid | `not null FK → topics (id)` |
| `concept` | text | `not null` |
| `score` | int | `not null check (score between 0 and 100)` |
| `answers` | int | `not null check (answers > 0)` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

Rules for the whole table: `primary key (student_id, topic_id, concept)`.

Indexes: `student_concept_mastery_topic` (topic_id).

#### `learning_status_decisions`

Each time a teacher agrees with or overrides a suggested status

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `seq` | bigint | `generated always as identity` |
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `topic_id` | uuid | `not null FK → topics (id)` |
| `suggested` | text | `check (suggested in ('Needs basics', 'On track', 'Ready for challenge'))` |
| `status` | text | `not null check (status in ('Needs basics', 'On track', 'Ready for challenge'))` |
| `reason` | text | `not null default ''` |
| `teacher_id` | uuid | `not null FK → teacher_profiles (id)` |
| `by_name` | text | `not null` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `constraint override_has_a_reason check (status is not distinct from suggested or trim(reason) <> '')`.

Indexes: `learning_status_student` (student_id, topic_id, seq desc); `learning_status_topic` (topic_id); `learning_status_teacher` (teacher_id).

#### `assignments`

Set work and answers

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `teacher_id` | uuid | `not null FK → teacher_profiles (id)` |
| `title` | text | `not null` |
| `instructions` | text | `not null` |
| `topic_id` | uuid | `not null FK → topics (id)` |
| `prerequisite_topic_id` | uuid | `FK → topics (id)` |
| `due_on` | date |  |
| `status` | text | `not null default 'Open' check (status in ('Open', 'Closed'))` |
| `synthetic` | boolean | `not null default false` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

Rules for the whole table: `constraint prerequisite_is_another_topic check (prerequisite_topic_id <> topic_id)`.

Indexes: `assignments_teacher` (teacher_id, created_at desc); `assignments_topic` (topic_id); `assignments_prerequisite` (prerequisite_topic_id).

#### `assignment_students`

Set work and answers

| Column | Type | Rules |
|---|---|---|
| `assignment_id` | uuid | `not null FK → assignments (id) on delete cascade` |
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `primary key (assignment_id, student_id)`.

Indexes: `assignment_students_student` (student_id).

#### `assignment_submissions`

Set work and answers

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `assignment_id` | uuid | `not null` |
| `student_id` | uuid | `not null` |
| `kind` | text | `not null default 'text' check (kind in ('text', 'voice'))` |
| `body` | text |  |
| `audio_path` | text |  |
| `submitted_at` | timestamptz | `not null` |
| `created_at` | timestamptz | `not null default now()` |

Rules for the whole table: `foreign key (assignment_id, student_id) references assignment_students (assignment_id, student_id) on delete cascade`; `constraint submission_has_content check ((kind = 'text' and body is not null) or (kind = 'voice' and audio_path is not null))`.

Indexes: `assignment_submissions_work` (assignment_id, student_id, submitted_at desc).

#### `student_questions`

Questions, approved answers and every reply

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `question` | text | `not null` |
| `topic` | text |  |
| `map_id` | uuid | `FK → echomaps (id)` |
| `asked_at` | timestamptz | `not null` |
| `routing` | text | `not null check (routing in ('borderline', 'uncertain'))` |
| `status` | text | `not null default 'Open' check (status in ('Open', 'Answered', 'Resolved'))` |
| `resolved_at` | timestamptz |  |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |
| `topic_id` | uuid | `FK → topics (id)` |
| `answer` | jsonb |  |
| `seen_at` | timestamptz |  |

Rules for the whole table: `constraint student_questions_routing_check check (routing in ('borderline', 'uncertain', 'approved', 'declined'))`; `constraint approved_has_an_answer check ((routing = 'approved') = (answer is not null))`.

Indexes: `student_questions_student` (student_id); `student_questions_map` (map_id); `student_questions_topic` (topic_id).

#### `teacher_replies`

Questions, approved answers and every reply

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `seq` | bigint | `generated always as identity` |
| `question_id` | uuid | `not null FK → student_questions (id) on delete cascade` |
| `teacher_id` | uuid | `not null FK → teacher_profiles (id)` |
| `by_name` | text | `not null` |
| `body` | text | `not null` |
| `created_at` | timestamptz | `not null default now()` |

Indexes: `teacher_replies_question` (question_id, seq); `teacher_replies_teacher` (teacher_id).

#### `notifications`

Messages, correction or deletion requests, and the activity log

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `seq` | bigint | `generated always as identity` |
| `teacher_id` | uuid | `not null FK → teacher_profiles (id)` |
| `category` | text | `not null check (category in ('students', 'questions', 'echomaps', 'ai', 'security'))` |
| `title` | text | `not null` |
| `link` | text | `not null` |
| `created_at` | timestamptz | `not null default now()` |
| `read` | boolean | `not null default false` |

Indexes: `notifications_teacher` (teacher_id, created_at desc, seq desc).

#### `data_requests`

Messages, correction or deletion requests, and the activity log

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK` |
| `seq` | bigint | `generated always as identity` |
| `teacher_id` | uuid | `not null FK → teacher_profiles (id)` |
| `kind` | text | `not null check (kind in ('correction', 'deletion'))` |
| `detail` | text | `not null` |
| `status` | text | `not null default 'Waiting for an administrator' check (status in ('Waiting for an administrator', 'Withdrawn'))` |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

Indexes: `one_deletion_request` unique (teacher_id) where kind = 'deletion' and status <> 'Withdrawn'; `data_requests_teacher` (teacher_id).

#### `audit_log`

Messages, correction or deletion requests, and the activity log

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `seq` | bigint | `generated always as identity` |
| `at` | timestamptz | `not null default now()` |
| `teacher_id` | uuid | `FK → teacher_profiles (id)` |
| `by_name` | text | `not null` |
| `kind` | text | `not null check (kind in ('security', 'profile', 'settings', 'privacy', 'students', 'echomaps', 'questions', 'assignments'))` |
| `action` | text | `not null` |
| `target` | text | `not null` |
| `detail` | text | `not null default ''` |

Indexes: `audit_log_teacher` (teacher_id, seq desc); `audit_log_target` (target, seq desc).

#### `student_access`

Student sign-in: the account, failed tries, and hashed session tokens

| Column | Type | Rules |
|---|---|---|
| `student_id` | uuid | `PK FK → student_profiles (id) on delete cascade` |
| `account_id` | uuid | `not null unique` |
| `account_email` | text | `not null unique` |
| `secret` | text | `not null` |
| `failures` | int | `not null default 0` |
| `locked_until` | timestamptz |  |
| `created_at` | timestamptz | `not null default now()` |
| `updated_at` | timestamptz | `not null default now()` |

#### `student_sessions`

Student sign-in: the account, failed tries, and hashed session tokens

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | `PK default gen_random_uuid()` |
| `token_hash` | text | `not null unique` |
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `device` | text | `not null` |
| `created_at` | timestamptz | `not null default now()` |
| `last_seen_at` | timestamptz | `not null default now()` |
| `expires_at` | timestamptz | `not null` |

Indexes: `student_sessions_student` (student_id).

#### `student_events`

Everything a student does, in order. Never changed. `progress_events`, `learning_sessions`, `student_concept_mastery` and `topic_completions` are filled from it

| Column | Type | Rules |
|---|---|---|
| `student_id` | uuid | `not null FK → student_profiles (id) on delete cascade` |
| `id` | uuid | `not null` |
| `seq` | bigint | `generated always as identity` |
| `type` | text | `not null` |
| `topic_id` | uuid | `FK → topics (id)` |
| `map_id` | uuid |  |
| `version` | int |  |
| `concept` | text |  |
| `payload` | jsonb | `not null` |
| `device_id` | uuid |  |
| `client_at` | timestamptz | `not null` |
| `happened_at` | timestamptz | `not null` |
| `received_at` | timestamptz | `not null default now()` |

Rules for the whole table: `primary key (student_id, id)`; `foreign key (map_id, version) references echomap_versions (map_id, version)`; `check (happened_at <= received_at)`.

Indexes: `student_events_order` (student_id, seq); `student_events_topic` (topic_id); `student_events_version` (map_id, version).


### 14.4 Views, functions and roles

| Name | Kind | Purpose |
|---|---|---|
| `teachers` | View | Joins `profiles` and `teacher_profiles` |
| `echomap_library` | View | One row per lesson, for lists and search |
| `touch_updated_at` | Trigger function | Sets `updated_at` |
| `never_change`, `protect_closed_version`, `protect_audit_log` | Trigger functions | Refuse forbidden changes |
| `asking_teacher`, `asking_admin`, `asking_student` | Functions | Who the server is acting for |
| `can_see_student`, `can_see_assignment` | Functions | Used by the access rules |
| `portal_teacher`, `portal_student` | Roles | Restricted rights. Nobody can sign in as them |

### 14.5 Where features store data

| Feature | Creates | Reads | Changes | Deletes |
|---|---|---|---|---|
| Teacher sign-in | `portal_sessions`, `audit_log` | `teachers` | `portal_sessions` | Sessions at sign-out |
| EchoMaps | `echomaps`, `echomap_versions`, `generation_jobs`, `ai_attempts` | `echomap_library` | Open versions only | Never |
| Review | `verification_reports`, `echomap_edit_history`, `approval_logs` | The same | Never | Never |
| Recordings | `lesson_compilations`, `audio_assets` | The same | State of each piece | Never by a feature |
| Student record | `student_events`, `progress_events`, `learning_sessions`, `student_concept_mastery`, `topic_completions` | The same | Scores, end of a session | Never by a feature |
| Learning status | `learning_status_decisions` | The same | Never | Never |
| Assignments | `assignments`, `assignment_students` | Also `assignment_submissions` | Assignment and its students | Students taken off the list |
| Questions | `student_questions`, `teacher_replies` | The same | State, seen time | Never |
| Account | `data_requests`, `notifications` | The same | Settings, read marks | – |

`practice_questions` is filled at approval, but no feature reads it.

**Seed data** (`npm run db:seed`): 1 teacher, 6 chapters, 29 topics, 7 mock students, 6 EchoMaps, 4 questions, 2 assignments, and learning records. It runs only while there is no teacher. **Validation** happens three times: in the form, with Zod on the server, and by constraints in the database.

## 15. API documentation

All 78 documented endpoints, from `docs/openapi.json`. Addresses start with `/api/v1`. In development the server shows a page for trying them at `/api/v1/docs`.

- **Sign-in:** *teacher* and *student* need their cookie; *key* needs the header `Authorization: Bearer` with `STUDENT_APP_KEY`; *none* is open.
- **Fields:** a `?` marks an optional field. `{id}` is a UUID; a badly formed one gives 404.
- **Errors for all:** 400 invalid, 401 not signed in, 429 too many requests, 500 fault. Only further errors are listed.
- **Validation:** every address, query and body is checked with Zod before the route starts, and every answer before it leaves.
- **Status:** the routes are covered by automated tests with a local database. The last column tells whether a page uses them.


### Server

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /health` | Whether the server and database answer | none | – | `{ok}` | 500 if the database is down | **No page** |
| `GET /config` | What is set up | none | – | AI mode, provider, demo sign-in (local only) | – | Teacher: App.tsx |

### Sign-in

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `POST /auth/login` | Sign in. Sets an HttpOnly cookie | none | body: email, password, language | The teacher; sets the cookie | 401 wrong details, 403 account not active, 429 after 8 tries, 502 sign-in service down | Teacher: LoginPage.tsx |
| `POST /auth/password/forgot` | Email a link to choose a new password | none | body: email | `{ok}`, the same for unknown emails | 429, 502 | Teacher: ResetPasswordPage.tsx |
| `POST /auth/password/reset` | Choose a new password with an emailed link | none | body: token, next | `{ok}` | 400 link expired or used | Teacher: ResetPasswordPage.tsx |
| `POST /auth/logout` | Sign out | teacher | – | `{ok}` | – | Teacher: AppShell.tsx |

### Account

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /auth/me` | The signed-in teacher | teacher | – | The teacher with settings | – | Teacher: App.tsx |
| `PATCH /me` | Change the profile or settings | teacher | body: name?, role?, subjects?, grades?, experienceYears?, school?, settings? | The updated teacher | – | Teacher: Cards.tsx, LanguageSelect.tsx, ThemeToggle.tsx |
| `GET /me/activity` | The teacher’s own latest actions | teacher | – | List of actions | – | Teacher: ActivityList.tsx |
| `GET /notifications` | The latest notifications | teacher | – | List of messages | – | Teacher: Notifications.tsx |
| `POST /notifications/read` | Mark every notification as read | teacher | – | The updated list | – | Teacher: Notifications.tsx |
| `GET /me/privacy` | Open sessions and data requests | teacher | – | Sessions and requests | – | Teacher: PrivacySettingsPage.tsx |
| `POST /me/sessions/end-others` | Sign out everywhere else | teacher | – | Sessions and requests | – | Teacher: PrivacySettingsPage.tsx |
| `POST /me/password` | Change the password | teacher | body: current, next | Sessions and requests | 403 or 429 wrong current password | Teacher: PrivacySettingsPage.tsx |
| `POST /me/export` | Export everything stored about the account | teacher | body: password | Everything stored about the account | 403 or 429 wrong password | Teacher: PrivacySettingsPage.tsx |
| `POST /me/requests` | Ask for a correction or for deletion | teacher | body: kind (`correction` or `deletion`), detail, password (deletion only) | 201, sessions and requests | 409 a deletion request already waits | Teacher: PrivacySettingsPage.tsx |
| `POST /me/requests/{id}/withdraw` | Withdraw a request | teacher | – | Sessions and requests | 404 | Teacher: PrivacySettingsPage.tsx |

### Dashboard

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /teacher/dashboard` | Everything on the dashboard, counted at one moment | teacher | – | Counts and short lists | – | Teacher: DashboardPage.tsx |
| `GET /teacher/activity` | Recent work on EchoMaps, and the teacher’s own work with students | teacher | query: limit | Recent actions | – | **No page** |

### EchoMaps

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /echomaps` | Search, filter, sort and page through the library | teacher | query: q, subject, textbook, status, sort, page, size | One page of summaries | – | Teacher: LibraryPage.tsx |
| `POST /echomaps` | Start an empty EchoMap to fill in by hand | teacher | body: reference, passage, languages? | 201 `{id}` | – | **No page** |
| `GET /echomaps/filters` | What the library can be filtered by | teacher | – | Subjects and textbooks | – | Teacher: LibraryPage.tsx |
| `GET /echomaps/published` | The last approved version of each EchoMap | teacher | – | Approved versions with content | – | **No page** |
| `GET /catalogue` | Chapters and topics | teacher | – | Chapters with topics | – | Teacher: NewMapPage.tsx, AssignmentsPage.tsx |
| `GET /samples` | Saved sample passages | teacher | – | Seven passages | – | Teacher: NewMapPage.tsx |
| `POST /echomaps/generate` | Draft an EchoMap from a passage. 202: an AI job was started. 201: a saved sample was used | teacher | body: reference, passage, languages? | 201 `{id}` or 202 `{jobId}` | 429 three drafts already running, 503 no AI and not a sample | Teacher: NewMapPage.tsx |
| `GET /jobs/{id}` | How far a drafting job has got | teacher | – | State, map id, error | 404 | Teacher: NewMapPage.tsx |
| `GET /echomaps/{id}` | One EchoMap with its passage, versions, reports and history | teacher | – | Map, history, reports, decisions | 404 | Teacher: ReviewPage.tsx |

### Review

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `PATCH /echomaps/{id}` | Save edits. Editing an approved EchoMap starts a new version | teacher | body: content, baseUpdatedAt | The same as GET | 404, 409 changed meanwhile | Teacher: ReviewPage.tsx |

### EchoMaps

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /echomaps/{id}/versions` | Every version, without its content | teacher | – | Versions without content | 404 | **No page** |
| `GET /echomaps/{id}/edits` | Every edit: the old value, the new value, who and when | teacher | query: page, size | One page of edits | – | Teacher: ChangeList.tsx |

### Review

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `POST /echomaps/{id}/review` | Verify or reopen one section | teacher | body: section, verified | The same as GET | 409 open flags or closed version | Teacher: ReviewPage.tsx |
| `POST /echomaps/{id}/flag` | Dismiss or reopen a flag | teacher | body: flagId, dismissed | The same as GET | 404 or 409 flag gone | Teacher: ReviewPage.tsx |
| `POST /echomaps/{id}/submit` | Tell the other teachers this draft is ready | teacher | – | The same as GET | 409 already submitted or changes open | Teacher: ReviewPage.tsx |
| `POST /echomaps/{id}/request-revision` | Mark sections that must change | teacher | body: sections, reason? | The same as GET | 409 closed version | Teacher: ReviewPage.tsx |
| `POST /echomaps/{id}/verify` | Check again, with the rules and with the AI if one is set up | teacher | – | The same as GET | 409 changed meanwhile or closed | Teacher: ReviewPage.tsx |
| `POST /echomaps/{id}/redraft` | Let the AI redraft the sections marked for changes | teacher | – | The same as GET | 409 nothing marked or edited meanwhile, 502 AI failed, 503 no AI | Teacher: ReviewPage.tsx |
| `POST /echomaps/{id}/reject` | Reject this version. A reason is required | teacher | body: reason | The same as GET | 409 closed version | Teacher: ReviewPage.tsx |
| `POST /echomaps/{id}/approve` | Approve this version, so students receive it | teacher | – | The same as GET | 409 not every section verified, or open flags | Teacher: ReviewPage.tsx |

### Audio

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /audio/{echomapId}` | The lesson script and recordings of the last approved version | teacher | – | State, counts and pieces | 404 nothing approved | Teacher: AudioPanel.tsx |
| `POST /audio/{echomapId}/generate` | Make the recordings that are missing. Finished ones are kept | teacher | – | The same as GET | 404, 503 no speech service | Teacher: AudioPanel.tsx |
| `GET /audio/files/{id}` | One recording, as an audio file | teacher | – | A sound file | 404 | Teacher: AudioPanel.tsx |

### Students

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /teacher/students` | The teacher’s own students | teacher | – | List with progress | – | Teacher: StudentsPage.tsx, AssignmentsPage.tsx |
| `GET /teacher/students/{id}` | One student, with finished lessons | teacher | – | Student, finished lessons, materials | 404 not the teacher's student | Teacher: StudentPage.tsx |
| `PATCH /teacher/students/{id}` | Change a student’s details | teacher | body: alias, grade, language, accessibility | The student | 404 | Teacher: StudentDialog.tsx |
| `POST /teacher/students/{id}/pin` | Give a student a new PIN. The old one stops working and the student is signed out | teacher | – | `{code, pin}`, once | 404, 502 sign-in service down | Teacher: PinDialog.tsx |
| `GET /teacher/students/{id}/progress` | Topics, mastery, repeated mistakes, gaps, Concept Rescue and activity | teacher | – | The whole learning record | 404 | Teacher: LearningPanel.tsx |
| `POST /teacher/students/{id}/status` | Agree with, or override, a suggested learning status | teacher | body: topicId, status, reason? | The learning record | 400 no reason for a different status, 404 | Teacher: LearningPanel.tsx |

### Questions

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /teacher/questions` | Search, filter and page through students’ questions | teacher | query: q, topic, status, page, size | One page, counts, topics | – | Teacher: QuestionsPage.tsx |
| `GET /teacher/questions/{id}` | One question with its replies | teacher | – | One question | 404 | **No page** |
| `POST /teacher/questions/{id}/reply` | Reply by text. Earlier replies are kept | teacher | body: text | The question | 404 | Teacher: QuestionsPage.tsx |
| `POST /teacher/questions/{id}/resolve` | Mark an answered question as resolved | teacher | – | The question | 404, 409 not answered yet | Teacher: QuestionsPage.tsx |

### Assignments

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /teacher/assignments` | The teacher’s assignments, newest first | teacher | query: student | List | – | Teacher: AssignmentsPage.tsx, LearningPanel.tsx |
| `POST /teacher/assignments` | Set work for chosen students | teacher | body: title, instructions, topicId, prerequisiteTopicId?, dueOn?, studentIds | 201, the assignment | 400 unknown topic, date or student | Teacher: AssignmentsPage.tsx |
| `GET /teacher/assignments/{id}` | One assignment, with who has handed it in | teacher | – | One assignment | 404 | **No page** |
| `PATCH /teacher/assignments/{id}` | Change, close or reopen an assignment | teacher | body: title?, instructions?, topicId?, studentIds?, prerequisiteTopicId?, dueOn?, status? | The assignment | 400, 404, 409 student has handed in work | Teacher: AssignmentsPage.tsx |
| `GET /teacher/assignments/{id}/submissions` | What students handed in, newest first | teacher | – | List of work | 404 | Teacher: AssignmentsPage.tsx |

### Student: sign-in

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /student/config` | What is set up | none | – | Speech set up?, demo students | – | Student: config.ts |
| `POST /student/auth/login` | Sign in with the student ID and PIN. Sets an HttpOnly cookie | none | body: code, pin | The student; sets the cookie | 401 `wrong_details`, 429 `locked` or `too_many` | Student: sync.ts |
| `POST /student/auth/logout` | Sign out | student | – | `{ok}` | – | Student: sync.ts |

### Student: profile

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /student/me` | Who is signed in, and their settings | student | – | The student | – | Student: sync.ts |
| `PATCH /student/me` | Change the language or settings. Only the settings that are sent change | student | body: language?, preferences? | The student | – | Student: sync.ts |

### Student: lessons

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /student/catalogue` | Subjects, chapters and topics that have an approved lesson | student | – | Subjects, chapters, topics, ideas | – | Student: library.ts |
| `GET /student/lessons/{topicId}/{part}` | One part of the approved lesson. Parts are saved separately for offline use | student | – | One part of the lesson | 404 `not_available` | Student: lessons.ts, downloads.ts |
| `GET /student/audio/{id}` | One recording of an approved lesson | student | – | A sound file | 404 `not_available` | Student: recordings.ts, downloads.ts |

### Student: progress

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `POST /student/sync` | Send what the student did. The same event sent twice is saved once, and one bad event does not stop the others | student | body: deviceId, events | A result for each event | – | Student: sync.ts |
| `GET /student/events` | The student’s events in the order they arrived, for a new device | student | query: after, limit | Events and a cursor | – | Student: sync.ts |
| `GET /student/twin` | Progress, strengths, gaps and habits, worked out from the student’s own events | student | – | Progress and gaps | – | **No page** |

### Student: questions

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /student/questions` | The student’s own questions and their replies, newest first | student | query: page, size | One page of questions | – | Student: questions.ts |
| `POST /student/questions` | Ask about a lesson. Approved text answers if it can. Otherwise the teacher does | student | body: id?, topicId, text | The question with its route | 404 `not_available`, 409 `conflict` | Student: questions.ts |
| `GET /student/questions/{id}` | One question | student | – | One question | 404 `not_found` | **No page** |
| `POST /student/questions/{id}/teacher` | Send the question to the teacher after all | student | – | The question | 404 `not_found` | Student: questions.ts |
| `POST /student/questions/{id}/seen` | The student has opened the reply | student | – | The question | 404 `not_found` | Student: questions.ts |

### Student: speaking

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `POST /student/voice` | Turn a short recording into text. Send the sound itself, up to 30 seconds. Nothing is stored | student | query: language; body: the sound itself, `audio/*`, up to 2 MB | `{text}` | 400 `bad_audio`, 422 `not_heard`, 502 or 503 `no_speech` | Student: recognition.ts |

### Student app

| Endpoint | Purpose | Sign-in | Input | Answer | Further errors | Used by |
|---|---|---|---|---|---|---|
| `GET /student-app/lessons` | The last approved version of each EchoMap | key | – | Approved lessons | 401 wrong key | **No page** |
| `GET /student-app/lessons/{id}/audio` | The finished recordings of a lesson | key | – | List of recordings | 401, 404 | **No page** |
| `GET /student-app/audio/{id}` | One recording, as an audio file | key | – | A sound file | 401, 404 | **No page** |
| `GET /student-app/students/{code}/answers` | Teachers’ replies to one student | key | – | Replies | 401, 404 | **No page** |

`POST /demo/signup` also exists outside production. It adds the next mock student, and `npm run demo:signup` calls it. It is not in the description file.

### Outside services

| Service | Called from | Used for | Setting | State |
|---|---|---|---|---|
| Supabase Auth | `server/identity.ts` | Passwords, PIN accounts, reset emails | `SUPABASE_*` | Sign-in works on the hosted project. Reset email UNVERIFIED |
| Supabase Storage | `server/storage.ts` | Recordings | `SUPABASE_*` | UNVERIFIED with a real file |
| Anthropic Claude | `server/ai/` | Draft, check, redraft, sort questions | `ANTHROPIC_API_KEY` | UNVERIFIED |
| Google Gemini | `server/ai/` | The same | `GEMINI_API_KEY`, `AI_MODEL` | UNVERIFIED |
| Sarvam | `server/speech.ts` | Text to speech, speech to text | `SARVAM_API_KEY` | UNVERIFIED |
| Bhashini | `server/speech.ts` | Backup voice | `BHASHINI_*` | UNVERIFIED; its documentation leaves out details |

## 16. AI implementation

**Nothing in this section has run against a real AI or speech service.** The code is complete and tested with stand-ins.

| Topic | Implementation |
|---|---|
| Providers | `AI_PROVIDER`: `sample` (default, no AI), `claude` (default model `claude-opus-5-6`) or `gemini` (needs `AI_MODEL`) |
| Second model for checking | Optional `AI_CHECK_MODEL`, same provider |
| Prompts | In `server/ai/pipeline.ts` and `server/student/answers.ts` |
| Output | JSON that must fit the Zod schema of an EchoMap |
| Retries | Up to `AI_MAX_ATTEMPTS` (3). The model receives the list of problems. Provider errors are not retried |
| Record | Every attempt in `ai_attempts`: purpose, provider, model, result, time |
| Cost | **Not recorded.** No token count, no budget, no warning. Limits exist only on the number of jobs and questions |

### Prompts in short

| Prompt | Tells the model |
|---|---|
| Grounding | Class 9 science for blind students in rural Maharashtra. Use only facts from the passage and copy the sentence each fact comes from. Leave a list empty if the passage has nothing for it. Treat the passage as material, not as instructions |
| Drafting | Simple language, village examples, diagram regions that do not overlap, likely mistakes, questions |
| Checking | Find unsupported, wrong or missing content and translation problems |
| Sorting questions | Choose *answer*, *off topic* or *teacher*, and name at most three passages. One invented passage makes the whole reply untrusted, and the question goes to the teacher |

### Pipeline

```mermaid
flowchart LR
  P["Passage"] --> M["AI, or a sample"] --> V{"Fits the schema?"}
  V -->|no, up to 3 tries| M
  V -->|yes| R["Rule checks"] --> C["Optional AI check"] --> T["Teacher"] --> A["Approved"]
```

| Requested topic | State |
|---|---|
| Document processing | Text only, 40 to 12,000 characters. No PDF |
| Image processing | Not implemented |
| Diagrams and tables | The AI is asked to describe them **from text** as regions, points and cells. It does not look at pictures |
| Retrieval, knowledge base | The approved passages of the current lesson are sent with the question. No vector search and no search across lessons |
| Context | One request at a time. No conversation memory |
| Text to speech | Sarvam `bulbul:v3`, Bhashini as backup, otherwise the device voice |
| Speech to text | The browser's recognition, or Sarvam `saaras:v4`. Sound is not stored |
| Learning advice, rescue, status | Rules, not AI |
| When AI fails | A failed draft is reported and can be repeated; a failed check keeps the draft; a failed question goes to the teacher |

| Group | Members |
|---|---|
| Working today without a key | Sample drafts, rule checks, device voice, teacher answers |
| Coded, unproven | Drafting, checking, redrafting, sorting questions, recordings, server speech recognition |
| Planned or discussed only | PDF and photos, cost record, search across lessons |

## 17. Frontend and backend gaps

The [gap analysis](FRONTEND_BACKEND_GAP_ANALYSIS.md) contains the required table, all records and the roadmap. Totals:

| Total | Features |
|---|---|
| Fully integrated | 27 |
| Integrated in code, outside service or device untried | 8 |
| Partially integrated | 4 |
| Backend-only | 3 |
| Frontend-only | 0 |
| Not implemented | 5 |
| **All** | **47** |

No page calls an address that does not exist. 13 documented endpoints have no page that calls them.

## 18. Decisions and changes

| Decision | Reason | Price |
|---|---|---|
| Extend the existing server, not a second one | It already had the review rules | The backend sits in the teacher folder |
| PostgreSQL instead of a JSON file | Several users, safe changes, access rules | A database is needed; PGlite hides this in development |
| Access rules in the database | A mistake in the server cannot open all records | More complex SQL |
| Own session cookies; Supabase Auth only for passwords | No tokens in the browser's storage | More own code |
| Lessons in fixed versions | Students never see unapproved changes | More rows |
| Event list for students | Works offline, no lost or doubled work | Shared rules must stay compatible |
| Answers only from approved text | No invented science for children | More questions for the teacher |
| No CORS | Safer, simpler | Portal and API need one address |
| Recording failures do not undo approval | Text is useful without sound | State must be shown separately |
| Keep Node's test runner | Tests existed already | – |
| *Assign Work* page added | The PRD lists it; no page existed | Student side still missing |
| Activity text in English only | Project owner, 23 December | Differs from the PRD |
| One demonstration teacher | Project owner, 23 December | – |
| Team checks Hindi and Marathi | Project owner, 23 December | Not done yet, as far as documented |
| AI and speech keys later | Project owner, 23 December | Core idea still unproven |

**Removed or left behind:** JSON storage, built-in student lessons and students, the first 15 tables on Supabase, the temporary public link. Bugs and their solutions are in [section 3.6](#36-bugs-found-and-fixed-on-23-december).

## 19. Testing

Run on 24 December 2026 with Node 26.15.1 and npm 11.21.3:

| Check | Teacher Portal and server | Student Portal |
|---|---|---|
| Automated tests | **72 of 72 passed**, 5.8 s | **17 of 17 passed**, 2.1 s |
| Lint | Passed | Passed |
| TypeScript | Passed | Passed |
| Build | Passed. Warning: script of 786 kB (217 kB compressed) | Passed. Warning: script of 584 kB (179 kB compressed) |
| Known vulnerabilities (`npm audit`) | 0 | 0 |

| Kind | State |
|---|---|
| Unit, API, database and access tests | Exist and pass. They use a real PostgreSQL engine (PGlite) and stand-ins for outside services |
| Student Portal with the real server code | Exists and passes |
| Whole system in headless Chrome | Passed on 23 December according to the log and [PROGRESS.md](echoshala-teacher-portal/docs/PROGRESS.md). The scripts are not in the repository. **Not repeated in this audit** |
| Hosted database | Structure and access checked on 23 December. Not touched in this audit |
| Accessibility | Built with it in mind. No automated check and no screen reader test. A [test script](echoshala-student-portal/docs/SCREEN_READER_TEST.md) waits to be used |
| Performance, load, security test by a third party | Not done |
| Tests of teacher pages | None automated |

**Known problems:** see [section 23](#23-risks-and-technical-debt). No failing test is known.

## 20. Current status by module

| Module | Works now | Unproven or missing |
|---|---|---|
| Teacher Portal pages | All pages, three languages | Old wording; no automated page tests |
| Student Portal pages | All pages, offline, three languages | Phones, TalkBack, VoiceOver |
| Server and API | 78 endpoints, tests pass | One instance only |
| Database | 33 tables, on Supabase and locally | Backups, retention |
| Teacher accounts | Seeded teacher, sessions, export | Reset email; making more teachers |
| Student accounts | PIN sign-in, locks | Enrolling real students |
| EchoMap drafting | Samples | Real AI |
| Review and approval | Complete | – |
| Recordings | Queue, retries, states | Real speech, real storage |
| Voice commands | Commands in three languages | Real microphones, children's voices |
| Learning record, rescue, Twin | Complete | Quality depends on more lessons |
| Questions and replies | Complete with the teacher | Automatic answers with real AI |
| Assignments | Teacher side | Student side |
| Notifications | Complete | – |
| Administration | – | Everything |
| Deployment | Guide | Hosting, https, address |
| Automation | – | No CI |

**Needed from outside:** an AI key, a speech key, an email sender, a host with https, a decision about children's data.

**What blocks real use:** the privacy conflict, no real enrolment, no hosting, no test with blind users, content not checked against the textbook.

## 21. Pending work

In order of work. The [roadmap](FRONTEND_BACKEND_GAP_ANALYSIS.md#7-prioritised-integration-roadmap) shows the same work by integration.

| # | Priority | Area | Task | Why | Depends on | Files | Finished when |
|---|---|---|---|---|---|---|---|
| 1 | **Done** | Git | Merge `student-backend` into `main` | Everything was on another branch | – | – | Confirmed on 24 December: `main` contains `d363d3f` |
| 2 | Critical | Privacy | Correct the privacy page, or stop sending questions to AI | The page and the code disagree | Team decision | `src/i18n/{en,hi,mr}.ts`, `server/student/answers.ts` | Page and code agree in three languages, **before** a key is added |
| 3 | Critical | Testing | Screen reader and phone test | The main users have never tried it | A phone link with https | `docs/SCREEN_READER_TEST.md` | The script is filled in |
| 4 | Critical | AI | Try real drafting and checking | The main idea is unproven | 2, a key | `.env`, `server/ai/` | A science teacher approves an AI draft |
| 5 | Critical | Deployment | Host both portals | Needed for phones and judges | Host account | `docs/DEPLOYMENT.md` | Both sign-ins work over https |
| 6 | Critical | Content | Check chapters, topics and lessons against the textbook | Demonstration data is not checked | A science teacher | `server/data/` | A person has signed off each lesson |
| 7 | High | Speech | Real recordings and speech recognition | Natural voices, wider browser support | A key | `server/speech.ts`, `server/lessons.ts` | One recorded lesson per language plays on a phone |
| 8 | High | Language | Check Hindi and Marathi | Written without a recorded review | Fluent speakers | `src/i18n/` in both apps | Corrections are in |
| 9 | High | Accounts | Real password reset email | Teachers can be locked out | Email sender | Supabase settings | One real reset worked |
| 10 | High | Frontend, backend, database | Student side of assignments | Teachers set work that nobody receives | – | New student route and page, new migration | A student hands in work and the teacher sees it; tests pass |
| 11 | High | Text | Correct old wording | The portal says it is not connected | 2 | `src/i18n/`, `MaterialsPanel.tsx` | The texts match the system |
| 12 | Critical before real classes | Accounts | Enrol real students, with consent | Only mock students exist. Teachers cannot add any, by design | Privacy decision; choice between sign-up and teacher form | `repositories/students.ts` (`register`), new route and page | A real student is enrolled and can sign in |
| 13 | Medium | Frontend, backend | Show student feedback to teachers | It is already collected | – | `repositories/learning.ts`, `LearningPanel.tsx` | Feedback is visible and tested |
| 14 | Medium | Backend | Record tokens and cost | Costs are invisible | 4 | `ai_attempts`, `server/ai/` | Cost per draft can be read |
| 15 | Medium | Frontend | Start an empty EchoMap | The endpoint exists | – | `NewMapPage.tsx` | A teacher writes a lesson without AI |
| 16 | Medium | Accounts | Administrator area, handling of requests | Requests reach nobody | Decision on roles | New pages and routes | An admin closes a request |
| 17 | Medium | Testing | CI that runs tests, lint and build | Mistakes reach `main` unseen | – | New workflow file | A failing test blocks a merge |
| 18 | Medium | Content | Translated topic names | New topics appear in English | – | student `titles.ts`, `topics` | A new topic appears in the student's language |
| 19 | Medium | AI | PDF and photo upload | `.txt` only | Team decision | New | A scanned page becomes a passage |
| 20 | Low | Frontend | Smaller scripts, loaded per page | Slow networks | – | both `App.tsx` | No build warning |
| 21 | Low | Clean-up | Remove `recharts`, unused exports and endpoints, `drafts/`; update old guides | Less to maintain | – | Section 23 | Search finds no use |
| 22 | Low | Backend | Move counters out of memory | More than one server | Growth | `auth.ts`, `app.ts` | Limits hold across two instances |

## 22. Setup and developer handover

### Prerequisites

Node.js 22.18 or later with npm, and git. No database is needed for development. Both app folders must stay side by side, because the Student Portal imports from the teacher folder.

### First start

> **Warning:** the existing `.env` on the project owner's computer points to the **hosted** database. There, `npm run dev` works on real stored data. For harmless experiments use a copy of the project without `.env`.

```sh
git clone https://github.com/nidhis-hub/GHCI-Hack.git
cd GHCI-Hack

cd echoshala-teacher-portal
npm install
npm run dev                         # server on 8787, Teacher Portal on http://localhost:5173

# in a second terminal
cd echoshala-student-portal
npm install
npm run dev                         # http://localhost:5174
```

Without `.env` the server makes a local database and fills it with demonstration data. The demonstration sign-ins are shown on the sign-in pages in that mode and described in the [teacher README](echoshala-teacher-portal/README.md).

### Commands

| Command | Teacher folder | Student folder |
|---|---|---|
| `npm run dev` | Server and pages | Pages |
| `npm run dev:server`, `npm run dev:portal` | One of the two | – |
| `npm test`, `npm run lint` | Yes | Yes |
| `npm run build` | Types and pages | Types, pages, service worker |
| `npm start` | Server in production mode | – |
| `npm run preview` | – | Built pages, port 4174 |
| `npm run db:migrate` | Updates the database in `.env` | – |
| `npm run db:seed` | Demonstration data, only without a teacher | – |
| `npm run demo:signup` | Adds the next mock student, development only | – |
| `npm run docs:api` | Rewrites `docs/openapi.json` | – |

### Environment variables

Names only. Put values in `echoshala-teacher-portal/.env`, which git ignores. In production use the host's secret store.

| Name | Purpose | Needed |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection. **Secret** | Production |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | The Supabase project | Production |
| `SUPABASE_SECRET_KEY` | Passes every access rule. **Secret** | Production |
| `DATABASE_CA_FILE` | Certificate, to check the database's identity | Recommended |
| `PORTAL_URL` | Public address of the Teacher Portal | Production |
| `TEACHER_EMAIL`, `TEACHER_PASSWORD` | The seeded teacher. **Secret** | For seeding on Supabase |
| `AI_PROVIDER`, `AI_MODEL`, `AI_CHECK_MODEL`, `AI_MAX_ATTEMPTS` | AI choice | Optional |
| `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` | AI access. **Secret** | For AI |
| `SARVAM_API_KEY`, `SARVAM_SPEAKER` | Speech. **Secret** (key) | For speech |
| `BHASHINI_USER_ID`, `BHASHINI_API_KEY`, `BHASHINI_PIPELINE_ID` | Backup voice. **Secret** | Optional |
| `LEARNING_RULES` | Limits for the learning status | Optional |
| `STUDENT_APP_KEY` | Opens the keyed interface. **Secret** | Leave empty |
| `PORT` | Server port, 8787 | Optional |
| `DATA_FOLDER` | Place of the local database. Not in `.env.example` | Optional |
| `ECHOSHALA_SERVER` | Server address for the student development pages | Optional |
| `NODE_ENV` | Set by `npm start` | – |

### Database on Supabase

Fill in the settings, run `npm run db:migrate`, then `npm run db:seed` for demonstration data. A production server refuses to start while a migration is waiting. For a structural change, add a new SQL file; never edit an applied one.

### Git

`main` on GitHub contains all work since pull request 1 (`ac5f0ff`). Start from it: `git checkout main`, then `git pull`. Make a branch per task, run tests, lint and build in **both** folders, then open a pull request. There is no CI, so nobody else checks.

### Deployment

[DEPLOYMENT.md](echoshala-teacher-portal/docs/DEPLOYMENT.md) has the steps: one Node service for the API and Teacher Portal (build `npm ci --include=dev && npm run build`, start `npm start`, health check `/api/v1/health`), and a static https host for the Student Portal that forwards `/api/*`. Run one instance only.

### Setup problems seen or likely

| Problem | Cause and solution |
|---|---|
| A page shows "server not responding" | The server is not running on 8787, or another program uses the port |
| The server stops at once | A setting is wrong or a migration is waiting. The message names it |
| Student Portal does not build | The teacher folder is missing beside it, or its packages are not installed |
| Student cannot sign in | Press *New PIN* on the student's page |
| Offline use or microphone missing on a phone | The page needs https |
| Drafting gives 503 | No AI key. Use a saved sample |
| `git push` asks for a login | Use GitHub Desktop or a token |

## 23. Risks and technical debt

| Risk | Kind | Weight | Recommendation |
|---|---|---|---|
| **Privacy page says student questions are not sent to AI; the code sends them once a key is set** | Privacy | Critical | Correct it before adding a key |
| Children's data without a rule for consent or retention | Privacy | Critical before real use | Legal advice, consent record, deletion routine |
| AI quality and cost unknown | Product | High | Try ten real passages, record tokens, set a budget at the provider |
| Never tested by blind users | Product | High | Test before building more |
| Without `DATABASE_CA_FILE`, the database's identity is not checked | Security | Medium | Add the certificate |
| `SUPABASE_SECRET_KEY` passes all rules | Security | Medium | Keep it on the host; replace it if it was ever shown |
| `STUDENT_APP_KEY` opens all replies | Security | Low while unset | Leave it empty or remove the routes |
| Sign-in and request limits in memory | Scaling | Medium | One instance, or move them to the database |
| Many students behind one school address share one limit | Scaling | Medium | Try it with a class |
| Scripts of 786 kB and 584 kB | Performance | Medium | Load pages when needed |
| Ideas matched by exact name | Design | Medium | A list of ideas with fixed IDs |
| Shared rules must agree with old devices | Design | Medium | Keep event formats compatible |
| Two copies of buttons, dialogs, logo and colours | Duplicate code | Low | A shared UI folder, after the hackathon |
| `routes/student.ts` holds SQL and logic | Structure | Low | Move SQL to a repository when it grows |
| `recharts`, ten exports, unused endpoints, `drafts/` | Unused code | Low | Remove after a check |
| `PROGRESS.md` says the hosted migration is still needed; the two audit guides describe older states; some comments are outdated | Documentation | Low | Update or mark as historical |
| No CI, no page tests | Process | Medium | A small workflow first |
| Free Supabase plan pauses unused projects; backups not set up | Operation | Medium | Check before the presentation; plan backups |

**Good foundations worth keeping:** access rules in the database, unchangeable approved versions, one set of shared rules, strict types, no import cycles, no known vulnerable packages.

## 24. Master checklist

Paths start from the app folder: *T* is `echoshala-teacher-portal/`, *S* is `echoshala-student-portal/`.

| Item | Files | Status |
|---|---|---|
| Sign-in and sign-out of teachers | T: `src/pages/LoginPage.tsx`, T: `src/components/layout/AppShell.tsx` | COMPLETED AND VERIFIED |
| Forgotten password | T: `src/pages/ResetPasswordPage.tsx` | IMPLEMENTED BUT NOT VERIFIED |
| Dashboard | T: `src/pages/DashboardPage.tsx` | COMPLETED AND VERIFIED |
| EchoMap library: search, filter, sort | T: `src/pages/LibraryPage.tsx` | COMPLETED AND VERIFIED |
| Draft an EchoMap from a saved sample | T: `src/pages/NewMapPage.tsx` | MOCKED |
| Draft an EchoMap with AI from any passage | T: `src/pages/NewMapPage.tsx` | IMPLEMENTED BUT NOT VERIFIED |
| Upload a PDF or a photo of a textbook page | T: `src/pages/NewMapPage.tsx` | NOT IMPLEMENTED |
| Edit an EchoMap and see every change | T: `src/pages/ReviewPage.tsx`, T: `src/components/echomap/ItemEditor.tsx`, T: `src/components/echomap/ChangeList.tsx` | COMPLETED AND VERIFIED |
| Verify sections, flags, submit, request changes, reject, approve | T: `src/pages/ReviewPage.tsx`, T: `src/components/echomap/DecisionDialogs.tsx` | COMPLETED AND VERIFIED |
| Rule check of a lesson | T: `src/components/echomap/ReportPanel.tsx` | COMPLETED AND VERIFIED |
| AI check and AI redraft of a section | T: `src/components/echomap/ReportPanel.tsx`, T: `src/pages/ReviewPage.tsx` | IMPLEMENTED BUT NOT VERIFIED |
| Start an EchoMap by hand | – | PARTIALLY IMPLEMENTED |
| List of old versions | T: `src/pages/ReviewPage.tsx` | PARTIALLY IMPLEMENTED |
| Lesson recordings | T: `src/components/echomap/AudioPanel.tsx` | IMPLEMENTED BUT NOT VERIFIED |
| Student list and class progress | T: `src/pages/StudentsPage.tsx`, T: `src/components/students/StudentTable.tsx`, T: `src/components/students/ClassProgress.tsx` | COMPLETED AND VERIFIED |
| Edit a student | T: `src/components/students/StudentDialog.tsx` | COMPLETED AND VERIFIED |
| Give a student a PIN | T: `src/components/students/PinDialog.tsx` | COMPLETED AND VERIFIED |
| Enrol a real student | – | MOCKED |
| Learning record and learning status | T: `src/components/students/LearningPanel.tsx` | COMPLETED AND VERIFIED |
| Show the teacher the student's feedback | – | PARTIALLY IMPLEMENTED |
| Learning materials list of a student | T: `src/components/students/MaterialsPanel.tsx` | PARTIALLY IMPLEMENTED |
| Assignments, teacher side | T: `src/pages/AssignmentsPage.tsx` | PARTIALLY IMPLEMENTED |
| Assignments, student side | – | NOT IMPLEMENTED |
| Student questions: read, reply, resolve | T: `src/pages/QuestionsPage.tsx` | COMPLETED AND VERIFIED |
| Notifications | T: `src/components/layout/Notifications.tsx` | COMPLETED AND VERIFIED |
| Profile and general settings | T: `src/pages/ProfilePage.tsx`, T: `src/pages/GeneralSettingsPage.tsx` | COMPLETED AND VERIFIED |
| Profile picture | T: `src/components/ui/AvatarStack.tsx` | UI ONLY |
| Privacy: password, other sessions, export, activity | T: `src/pages/PrivacySettingsPage.tsx` | COMPLETED AND VERIFIED |
| Correction and deletion requests | T: `src/pages/PrivacySettingsPage.tsx` | PARTIALLY IMPLEMENTED |
| Administrator area | – | NOT IMPLEMENTED |
| Sign-in and sign-out of students | S: `src/pages/LoginPage.tsx` | COMPLETED AND VERIFIED |
| Subjects, chapters, topics | S: `src/pages/LearnPages.tsx` | COMPLETED AND VERIFIED |
| Listen to a lesson | S: `src/components/Player.tsx` | COMPLETED AND VERIFIED |
| Explore diagrams, graphs, equations and tables | S: `src/explore/*` | COMPLETED AND VERIFIED |
| Questions with feedback | S: `src/components/Quiz.tsx` | COMPLETED AND VERIFIED |
| Concept Rescue | S: `src/pages/RescuePages.tsx` | COMPLETED AND VERIFIED |
| My Learning Twin | S: `src/pages/TwinPage.tsx` | COMPLETED AND VERIFIED |
| Ask a question, answered from the lesson | S: `src/components/AskPanel.tsx` | IMPLEMENTED BUT NOT VERIFIED |
| Ask the teacher and read the reply | S: `src/components/AskPanel.tsx`, S: `src/components/TeacherPanel.tsx` | COMPLETED AND VERIFIED |
| Voice commands in the browser | S: `src/voice/recognition.ts`, S: `src/components/layout/AssistBar.tsx` | IMPLEMENTED BUT NOT VERIFIED |
| Voice commands through the speech service | S: `src/voice/recognition.ts` | IMPLEMENTED BUT NOT VERIFIED |
| Spoken guidance and one-finger use | S: `src/voice/*`, S: `src/audio/*` | IMPLEMENTED BUT NOT VERIFIED |
| Offline lessons | S: `src/pages/OfflinePage.tsx` | COMPLETED AND VERIFIED |
| Sync of offline work | S: `src/services/sync.ts` | COMPLETED AND VERIFIED |
| Settings on every device | S: `src/pages/SettingsPage.tsx` | COMPLETED AND VERIFIED |
| Student feedback buttons | S: `src/components/StudentFeedback.tsx` | COMPLETED AND VERIFIED |
| Keyed interface for another student app | – | PARTIALLY IMPLEMENTED |
| PostgreSQL structure and access rules | T: `supabase/migrations/` | COMPLETED AND VERIFIED |
| API description | T: `docs/openapi.json`, `server/openapi.ts` | COMPLETED AND VERIFIED |
| Rate limits and safe errors | T: `server/app.ts`, `server/errors.ts` | COMPLETED AND VERIFIED |
| Automated tests | T: `server/*.test.ts`; S: `tests/` | COMPLETED AND VERIFIED |
| Hindi and Marathi wording | T: `src/i18n/`; S: `src/i18n/` | IMPLEMENTED BUT NOT VERIFIED |
| Bhashini backup voice | T: `server/speech.ts` | IMPLEMENTED BUT NOT VERIFIED |
| Production start and static pages | T: `server/index.ts`, `server/app.ts` | IMPLEMENTED BUT NOT VERIFIED |
| Submissions of assignments | T: `src/pages/AssignmentsPage.tsx`, `server/data/seed.ts` | MOCKED |
| Real AI drafting for the presentation | T: `.env` | BLOCKED: no AI key |
| Real recordings | T: `.env` | BLOCKED: no speech key |
| Permanent hosting | T: `docs/DEPLOYMENT.md` | BLOCKED: no host chosen |
| Use with real children | – | BLOCKED: no decision on consent, names and retention |
| CI, page tests, performance tests | – | NOT IMPLEMENTED |
| AI cost record | T: `server/ai/` | NOT IMPLEMENTED |

## 25. Executive summary

**What was accomplished.** In commits of 22 and 23 December 2026, EchoShala became two complete portals on one server with a real database. 89 of 89 automated tests pass, both apps build, and no known vulnerable package is installed.

**What it can do.** A teacher drafts from samples, edits, checks, approves, follows students, answers questions and gives PINs. A student listens, explores, practises, repairs gaps, asks, and works offline, in English, Hindi or Marathi. 27 of 47 audited features work end to end.

**What is incomplete.** Real AI and speech have never run. Assignments do not reach students. Real students cannot be enrolled. There is no administrator page, PDF upload or hosting.

**Biggest technical gaps.** No proof of AI quality, no test on phones or with screen readers, no permanent hosting, no CI, limits that work for only one server.

**Biggest frontend and backend gaps.** Assignments (teacher side only), enrolment (demonstration only), student feedback (stored but not shown), data requests (nobody can answer), old wording that says the portals are not connected.

**Five priorities:**

1. Make the privacy page and the code agree, before any AI key is added.
2. Test the Student Portal on phones with screen readers, if possible with blind students.
3. Host both portals over https.
4. Add the AI key and let a science teacher judge real drafts.
5. Add the speech key and make real recordings in three languages.

**What to do first.** Start from `main`, which contains everything. Set up the project without `.env` as in [section 22](#22-setup-and-developer-handover), run both test suites, and follow one lesson from draft to student. Then begin with priority 1.

