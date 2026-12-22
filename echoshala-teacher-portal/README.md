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
| `npm test` | Lifecycle, access, checker, AI pipeline, progress and language tests |
| `npm run lint` | Code checks |
| `npm run build` | Type-check and build the portal |
| `npm start` | Production server, which also serves the built portal. Needs `TEACHER_PASSWORD` |

To reset the demo data, stop the server, delete `server/.data` and start again.

## Connect an AI provider

Without a key the portal runs in sample mode: it returns saved drafts for six sample passages and says so on screen.

Copy `.env.example` to `.env`, then set:

- **Claude:** `AI_PROVIDER=claude` and `ANTHROPIC_API_KEY`. The model defaults to `claude-opus-5-6`, which needs 30-day data retention.
- **Gemini:** `AI_PROVIDER=gemini`, `GEMINI_API_KEY` and `AI_MODEL`.

Keys are read only by the server. Never commit `.env`. Only the passage and chapter details are sent to the provider.

## How it fits together

```
passage → AI draft → schema check → automatic rules + AI checker → teacher review → approved version
```

| Folder | Contents |
|---|---|
| `shared/` | EchoMap schema and record types, used by the server and the portal |
| `server/maps.ts` | The only code that changes an EchoMap's status |
| `server/checker.ts` | Source, number, atom-count and missing-field checks |
| `server/ai/` | Provider wrapper, prompts and drafting pipeline |
| `server/account.ts` | The teacher's own profile, settings, sessions, password and data requests |
| `server/materials.ts` | Checks whether a lesson's visuals are explained in words |
| `server/store.ts` | Development storage in one JSON file, with upgrades from earlier versions |
| `src/` | The portal (React, Tailwind CSS) |

`GET /api/published` returns only the last approved version of each EchoMap. The student app should read lessons from there. It currently needs a teacher session, so student access must be added with that app.

## Students and progress

Teachers cannot add students. A student appears when a registration arrives, and the same registration never creates a second student.

**Registrations are simulated.** The Student Portal is not connected yet. The mock sign-ups are in `server/data/registrations.ts`. `npm run demo:signup` sends the next waiting one through `register()` in `server/students.ts`, which is where a real sign-up service should connect. Its development route is not available in production.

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

- Teachers reach only students linked to their account through `teacherIds`. An account with `access: "admin"` reaches all. There is no page for changing access.
- `accessibility` on a student is `Blind`, `Non-blind` or `null` (shown as "Not specified"). It is never inferred, never sent to an AI and never affects progress.
- Correction and deletion requests are stored in `requests`. There is no administrator page yet, so someone must check them by hand.

## Themes

Light and dark share one set of colour tokens in `src/index.css`. Use tokens such as `bg-surface`, `text-heading` and `bg-brand`, not fixed colours.

## Current limits

- All students, questions and lessons are synthetic. The sample passages were written for this project and are not textbook excerpts.
- Student sign-ups and lesson completions are simulated.
- Specific problems reported by a live AI checker are shown in English in every language.
- Marathi and Hindi text needs checking by a fluent speaker.
- Approval queues a lesson job, but the service that builds the lessons does not exist yet.
- Storage is a local JSON file. Move to Supabase before hosting, because most hosts erase local files.
- Privacy law and parental consent must be reviewed before any school pilot.
