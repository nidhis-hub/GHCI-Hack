# EchoShala Teacher Portal

The teacher-facing part of EchoShala, which makes Class 9 science accessible to blind students. AI drafts a structured lesson (an EchoMap) from a textbook passage. A teacher checks every section, and only approved versions are available to students.

## Run it

Needs Node.js 22.18 or later.

```sh
npm install
npm run dev
```

Open http://localhost:5173. The development sign-in is shown on the login page.

| Command | What it does |
|---|---|
| `npm run dev` | Server and portal, with reload |
| `npm run demo:signup` | Simulates one student signing up, while `npm run dev` is running |
| `npm test` | All tests, each on its own in-memory PostgreSQL |
| `npm run db:migrate` | Applies new files from `supabase/migrations` |
| `npm run db:seed` | The same, then adds one teacher and the demonstration data to an empty database |
| `npm run docs:api` | Rewrites `docs/openapi.json` from the routes |
| `npm run lint` | Code checks |
| `npm run build` | Type-check and build the portal |
| `npm start` | Production server, which also serves the built portal. Needs the Supabase settings below |

To reset the demo data, stop the server, delete `server/.data` and start again.

## Database and sign-in

Development needs no set-up: the server keeps a local PostgreSQL (PGlite) in `server/.data/postgres`. Password reset links are printed in the server's window, because no email is sent.

To use Supabase:

1. Create a project. Under Authentication, turn off public sign-ups.
2. Under Authentication > URL Configuration, add `<PORTAL_URL>/reset-password` to the redirect URLs.
3. Copy `.env.example` to `.env` and fill in the database, Supabase and `PORTAL_URL` settings, with a `TEACHER_PASSWORD` and a real `TEACHER_EMAIL`.
4. Run `npm run db:seed`, then `npm run build` and `npm start`.

Full steps are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

The server refuses to start if a setting or a migration is missing. [docs/PROGRESS.md](docs/PROGRESS.md) says what has been tried on a real Supabase project.

**Hosting.** One Render service can serve both the API and the portal: build with `npm ci --include=dev && npm run build`, start with `npm start`, health check `/api/v1/health`. To host the portal on Vercel instead, forward `/api/*` to the Render address with a rewrite. The sign-in cookie works only when both share one address.

## Connect an AI provider

Without a key the portal runs in sample mode: it returns saved drafts for seven sample passages and says so on screen.

Copy `.env.example` to `.env`, then set:

- **Claude:** `AI_PROVIDER=claude` and `ANTHROPIC_API_KEY`. The model defaults to `claude-opus-5-6`, which needs 30-day data retention.
- **Gemini:** `AI_PROVIDER=gemini`, `GEMINI_API_KEY` and `AI_MODEL`.
- **Groq:** `AI_PROVIDER=groq` and `GROQ_API_KEY`. The model defaults to `openai/gpt-oss-120b`. The free plan allows 8,000 tokens a minute for each model, so requests are kept below that. On a larger plan, set `GROQ_TOKENS_PER_MINUTE`. Longer lessons in three languages do not fit the free plan. Set `AI_CHECK_MODEL=qwen/qwen3.8-27b` to check with a second one.
- **Optional:** `AI_CHECK_MODEL`, to check drafts with a different model from the same provider.

Keys are read only by the server. Never commit `.env`. Only the passage and chapter details are sent to the provider.

## Recordings

After approval the server builds the lesson script and its recordings. Set `SARVAM_API_KEY` to make them, and optionally the three `BHASHINI_` settings for a backup voice. Without a key, the lesson is available as text and its recordings are marked unavailable. A failed recording never undoes an approval.

## How it fits together

```
passage → AI draft → schema check → automatic rules + AI checker → teacher review → approved version → lesson script → recordings
```

```mermaid
flowchart LR
  P[Portal, React] -->|/api/v1, HttpOnly cookie| R[Routes]
  R --> L[Review rules, checker]
  R --> Q[Repositories]
  R --> I[Identity]
  W[Background jobs] --> A[AI: Claude, Gemini or Groq]
  W --> V[Speech: Sarvam, then Bhashini]
  W --> Q
  W --> S[(Recordings)]
  Q --> D[(PostgreSQL)]
  I --> SA[Supabase Auth]
  SP[Student Portal] -->|/api/v1/student, own cookie| R
```

| Folder | Contents |
|---|---|
| `shared/` | EchoMap schema and record types, used by the server and the portal |
| `supabase/migrations/` | Tables, constraints and Row Level Security |
| `server/routes/` | The API: checks input and permissions |
| `server/repositories/` | All other SQL |
| `server/maps.ts` | The only code that changes an EchoMap's status |
| `server/checker.ts` | Source, number, atom-count and missing-field checks |
| `server/ai/`, `server/jobs.ts` | Provider wrapper, prompts, and drafting in the background |
| `server/report.ts` | The verification report |
| `server/lessons.ts`, `server/speech.ts`, `server/storage.ts` | Building lessons, voices, and where recordings are kept |
| `shared/learning.ts` | The rules behind the suggested learning status |
| `server/identity.ts`, `server/auth.ts` | Password checks (Supabase Auth or local), and the portal's own sessions |
| `server/materials.ts` | Checks whether a lesson's visuals are explained in words |
| `src/` | The portal (React, Tailwind CSS) |

| Guide | Contents |
|---|---|
| [Teacher workflow](docs/TEACHER_WORKFLOW.md) | From passage to approved lesson, students, work and questions |
| [API](docs/API.md) | Routes, errors and limits |
| [Student backend](docs/STUDENT_BACKEND.md) | Sign-in, events, Concept Rescue, questions, offline use |
| [Database](docs/DATABASE.md) | Tables, access rules, deleting |
| [Testing](docs/TESTING.md) | What the tests cover and what they cannot |
| [Deployment](docs/DEPLOYMENT.md) | Accounts, settings and steps |
| [Progress](docs/PROGRESS.md) | What is done, tested, blocked and undecided |

Students use the separate Student Portal in `../echoshala-student-portal`, which works with this server. See [docs/STUDENT_BACKEND.md](docs/STUDENT_BACKEND.md).

## Students and progress

Teachers cannot add students. A student appears when a registration arrives, and the same registration never creates a second student.

**Registrations are simulated.** The Student Portal has no sign-up page. To let a student sign in, open their page and press **New PIN**. The mock sign-ups are in `server/data/registrations.ts`. `npm run demo:signup` sends the next waiting one through `register()` in `server/repositories/students.ts`, which is where a real sign-up service should connect. Its development route is not available in production.

- **Chapter progress** is completed lessons ÷ all lessons in the student's current chapter.
- **Overall class progress** is the average of the students' chapter percentages.

Both are worked out in `shared/progress.ts` from lesson-completion records and are never stored. Chapters and lessons are in `server/data/chapters.ts` and are demonstration content.

## Languages

The portal is available in English, Hindi and Marathi. All interface text is in `src/i18n/en.ts`, `hi.ts` and `mr.ts`.

- To add text, add a key to all three files and use `t('your.key')` from `useWords()`. The type check fails if a language is missing a key.
- `{name}` marks a value, and `one||many` gives a singular and a plural.
- The server writes messages in English. `src/i18n/serverText.ts` matches them to the `msg.*` entries and shows the translation. A test fails if a server message has none.
- Names, lesson content and students' questions stay as written.

## Access and privacy

- Teachers reach only students linked to them in `student_teachers`. The server reads student data as the database role `portal_teacher`, so Row Level Security enforces this too. An account with `access: "admin"` reaches all. There is no page for changing access.
- Approved and rejected versions, and the audit log, cannot be changed even with SQL.
- `accessibility` on a student is `Blind`, `Non-blind` or `null` (shown as "Not specified"). It is never inferred, never sent to an AI and never affects progress.
- Correction and deletion requests are stored in `data_requests`. There is no administrator page yet, so someone must check them by hand.

## Themes

Light and dark share one set of colour tokens in `src/index.css`. Use tokens such as `bg-surface`, `text-heading` and `bg-brand`, not fixed colours.

## Current limits

- All students, questions and lessons are synthetic. The sample passages were written for this project and are not textbook excerpts.
- Student sign-ups, handed-in work and the students' earlier history are made up. What students do in the Student Portal is real.
- Specific problems reported by a live AI checker are shown in English in every language.
- Marathi and Hindi text needs checking by a fluent speaker.
- No recording has been made with a real speech service yet.
- Diagram, graph, equation, table and question text is in English only. Recordings read those parts in English.
- Voice answers to assignments cannot be played yet.
- Textbook text can be pasted or loaded from a `.txt` file. PDF and photos are not supported.
- Sign-in attempt limits are kept in memory, so they reset when the server restarts.
- Data from the earlier JSON file (`server/.data/db.json`) is not imported. It held only demonstration data.
- Privacy law and parental consent must be reviewed before any school pilot.
