# EchoShala: what every file does

Checked against commit `d363d3f` on branch `student-backend`, 24 December 2026.

This document explains each file in the repository. It is one of four:

| Document | Read it for |
|---|---|
| [COMPLETE_PROJECT_DEVELOPMENT_REPORT.md](COMPLETE_PROJECT_DEVELOPMENT_REPORT.md) | The project as a whole: history, architecture, database, API, AI, tests, status, plan. Start here |
| **This document** | What a particular file or function does |
| [PROJECT_FILE_DEPENDENCY_MAP.md](PROJECT_FILE_DEPENDENCY_MAP.md) | Which file uses which, from page to database |
| [FRONTEND_BACKEND_GAP_ANALYSIS.md](FRONTEND_BACKEND_GAP_ANALYSIS.md) | What is connected, what is missing, and what to do next |

## Contents

1. [How to read this document](#1-how-to-read-this-document)
2. [Beginner's glossary](#2-beginners-glossary)
3. [Directory structure](#3-directory-structure)
4. [Shared rules](#4-shared-rules-echoshala-teacher-portalshared)
5. [The server](#5-the-server-echoshala-teacher-portalserver)
6. [The Teacher Portal pages](#6-the-teacher-portal-pages-echoshala-teacher-portalsrc)
7. [The Student Portal](#7-the-student-portal-echoshala-student-portal)
8. [Documentation, static and generated files](#8-documentation-static-and-generated-files)
9. [Execution flows, step by step](#9-execution-flows-step-by-step)
10. [Inventory of all files](#10-inventory-of-all-files)

## 1. How to read this document

**To look up a file,** search this page for its path, for example `server/maps.ts`.

Each entry has the same parts:

- **Status.** Whether the code is complete, and whether it has been proved to work. "Tested" means an automated test runs it. "UNVERIFIED" means it was never tried with the real outside service or device.
- **Exports.** What other files may use from it. *Internal* names are used only inside the file.
- **Uses** and **Used by.** The files it imports and the files that import it, taken from the source by a script.
- **The explanation.** What it is for, how it works, and its limits.

"Complete" means that the file does what it was written to do. It does not mean that the feature around it is finished.

**Three words to know first.** An **EchoMap** is a lesson in structured form: concepts, diagrams, graphs, equations, tables, earlier ideas and questions. **Teacher Portal** and **Student Portal** are the two websites. Both talk to one **server**, which lives in the Teacher Portal's folder.

## 2. Beginner's glossary

| Word | Meaning | Example here |
|---|---|---|
| Frontend | Code that runs in the browser | `echoshala-teacher-portal/src/` |
| Backend, server | Code that runs on a computer you control, and guards the data | `echoshala-teacher-portal/server/` |
| TypeScript | JavaScript with declared shapes, checked before running | Every `.ts` file |
| Interface, type | The declared shape of a value | `Topic` in `content/types.ts` |
| Component | A function that returns a piece of screen | `Player` |
| Props | Values handed to a component by the one that uses it | `Player` receives `sections` |
| State | What a component remembers; changing it redraws the screen | `picked` in `Quiz` |
| Hook | A function named `use…` that gives a component an ability | `useResource` |
| Effect | Code that runs after drawing, such as starting a timer | `useEffect` in `App.tsx` |
| Context | A value available to all components below, without passing it by hand | `SessionContext` |
| Store | State kept outside components and shared by many | `settingsStore` |
| Event handler | A function that runs when something happens | `onClick`, `submit` |
| Promise, `async`/`await` | A result that arrives later, and the way to wait for it | `await api.get(...)` |
| API, endpoint | The addresses the server answers | `POST /api/v1/auth/login` |
| JSON | Text format for data sent between browser and server | Every API body |
| Route, controller | The code behind one endpoint | `server/routes/maps.ts` |
| Middleware | Code that runs before or after every request | The sign-in check in `app.ts` |
| Service | Business rules, separate from web and database | `server/maps.ts` |
| Repository, model | Code that reads and writes one kind of record | `server/repositories/maps.ts` |
| Validation, schema | Checking that data has the right shape | Zod schemas in `shared/` |
| Database query, SQL | A request to the database, and its language | `select … from echomaps` |
| Transaction | Several changes that succeed or fail together | `db.tx` |
| Migration | A dated file that changes the database's structure | `supabase/migrations/` |
| Row Level Security | Rules inside the database about who sees which rows | `asStudent` |
| Token, cookie | A secret that proves you signed in, and where the browser keeps it | `echoshala_session` |
| Hash | A one-way fingerprint of a secret | Tokens are stored only as hashes |
| Service worker | A script that lets a website open offline | `scripts/sw.js` |
| IndexedDB | A database inside the browser | Saved lessons in `idb.ts` |
| Error handling | Deciding what happens when something fails | `try`/`catch`, `ApiError` |

## 3. Directory structure

248 files are tracked in Git, not counting the four audit documents. Generated folders are described in [section 8.4](#84-generated-files).

```text
GHCI-Hack/
├── echoshala-student-portal/   # Student Portal, works offline
│   ├── docs/   # screen reader test script
│   │   └── SCREEN_READER_TEST.md
│   ├── drafts/   # old lessons, not used
│   │   ├── concepts.ts
│   │   ├── lessons.ts
│   │   ├── README.md
│   │   └── types.ts
│   ├── public/
│   │   └── favicon.svg
│   ├── scripts/   # service worker template
│   │   └── sw.js
│   ├── src/   # the student website
│   │   ├── assets/
│   │   │   └── echoshala-logo.jpeg
│   │   ├── audio/   # one voice at a time, tones, recordings
│   │   │   ├── engine.ts
│   │   │   ├── index.ts
│   │   │   ├── manager.ts
│   │   │   └── sentences.ts
│   │   ├── components/   # reusable pieces of screen
│   │   │   ├── layout/
│   │   │   │   ├── AppShell.tsx
│   │   │   │   ├── AssistBar.tsx
│   │   │   │   ├── HelpDialog.tsx
│   │   │   │   ├── sections.ts
│   │   │   │   └── useCommandRunner.ts
│   │   │   ├── ui/
│   │   │   │   ├── AvatarStack.tsx
│   │   │   │   ├── bits.tsx
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── buttonStyles.ts
│   │   │   │   ├── Dialog.tsx
│   │   │   │   ├── FlowButton.tsx
│   │   │   │   ├── LinkCard.tsx
│   │   │   │   ├── Logo.tsx
│   │   │   │   └── PageHeader.tsx
│   │   │   ├── AskPanel.tsx
│   │   │   ├── Player.tsx
│   │   │   ├── Quiz.tsx
│   │   │   ├── StudentFeedback.tsx
│   │   │   └── TeacherPanel.tsx
│   │   ├── content/   # turns server lessons into screen models
│   │   │   ├── adapt.ts
│   │   │   ├── catalogue.ts
│   │   │   ├── titles.ts
│   │   │   └── types.ts
│   │   ├── explore/   # diagram, graph, equation, table activities
│   │   │   ├── art.tsx
│   │   │   ├── DiagramExplorer.tsx
│   │   │   ├── EquationExplorer.tsx
│   │   │   ├── Explorer.tsx
│   │   │   ├── GraphExplorer.tsx
│   │   │   └── TableExplorer.tsx
│   │   ├── i18n/   # shared words in three languages
│   │   │   └── index.ts
│   │   ├── learning/   # learning record and advice
│   │   │   ├── chemistry.ts
│   │   │   ├── insights.ts
│   │   │   ├── milestones.ts
│   │   │   ├── record.ts
│   │   │   ├── spokenMath.ts
│   │   │   └── summary.ts
│   │   ├── pages/   # pages
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── LearnPages.tsx
│   │   │   ├── LessonPage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── OfflinePage.tsx
│   │   │   ├── RescuePages.tsx
│   │   │   ├── SettingsPage.tsx
│   │   │   └── TwinPage.tsx
│   │   ├── services/   # server, storage, offline, sync
│   │   │   ├── api.ts
│   │   │   ├── config.ts
│   │   │   ├── downloads.ts
│   │   │   ├── haptics.ts
│   │   │   ├── idb.ts
│   │   │   ├── ids.ts
│   │   │   ├── lessons.ts
│   │   │   ├── library.ts
│   │   │   ├── online.ts
│   │   │   ├── questions.ts
│   │   │   ├── recordings.ts
│   │   │   └── sync.ts
│   │   ├── state/   # settings and session
│   │   │   ├── createStore.ts
│   │   │   └── settings.ts
│   │   ├── voice/   # commands, listening, spoken guidance
│   │   │   ├── commands.ts
│   │   │   ├── dictation.ts
│   │   │   ├── guide.ts
│   │   │   ├── recognition.ts
│   │   │   └── tapGuide.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   ├── main.tsx
│   │   └── shared.ts
│   ├── tests/   # tests against the real server code
│   │   ├── core.test.ts
│   │   └── student.test.ts
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── README.md
│   ├── tsconfig.app.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   ├── tsconfig.test.json
│   └── vite.config.ts
├── echoshala-teacher-portal/   # Teacher Portal pages, the one server, and the shared rules
│   ├── docs/   # guides
│   │   ├── API.md
│   │   ├── BACKEND_AUDIT.md
│   │   ├── DATABASE.md
│   │   ├── DEPLOYMENT.md
│   │   ├── openapi.json
│   │   ├── PROGRESS.md
│   │   ├── STUDENT_AUDIT.md
│   │   ├── STUDENT_BACKEND.md
│   │   ├── TEACHER_WORKFLOW.md
│   │   └── TESTING.md
│   ├── public/   # files served as they are
│   │   └── favicon.svg
│   ├── server/   # the backend for both portals
│   │   ├── ai/   # prompts and AI providers
│   │   │   ├── pipeline.ts
│   │   │   └── provider.ts
│   │   ├── data/   # demonstration data
│   │   │   ├── chapters.ts
│   │   │   ├── ids.ts
│   │   │   ├── registrations.ts
│   │   │   ├── samples.ts
│   │   │   └── seed.ts
│   │   ├── db/   # connection, roles, migrations
│   │   │   ├── database.ts
│   │   │   ├── manage.ts
│   │   │   └── migrate.ts
│   │   ├── repositories/   # SQL, one file per kind of record
│   │   │   ├── activity.ts
│   │   │   ├── assignments.ts
│   │   │   ├── learning.ts
│   │   │   ├── maps.ts
│   │   │   ├── questions.ts
│   │   │   ├── review.ts
│   │   │   ├── students.ts
│   │   │   └── teachers.ts
│   │   ├── routes/   # API addresses
│   │   │   ├── account.ts
│   │   │   ├── assignments.ts
│   │   │   ├── audio.ts
│   │   │   ├── demo.ts
│   │   │   ├── maps.ts
│   │   │   ├── session.ts
│   │   │   ├── student.ts
│   │   │   ├── studentApp.ts
│   │   │   └── students.ts
│   │   ├── student/   # student sign-in, events, lessons, answers
│   │   │   ├── access.ts
│   │   │   ├── answers.ts
│   │   │   ├── events.ts
│   │   │   └── library.ts
│   │   ├── app.ts
│   │   ├── auth.ts
│   │   ├── checker.ts
│   │   ├── config.ts
│   │   ├── context.ts
│   │   ├── demo-signup.ts
│   │   ├── errors.ts
│   │   ├── identity.ts
│   │   ├── index.ts
│   │   ├── jobs.ts
│   │   ├── language.test.ts
│   │   ├── lessons.ts
│   │   ├── maps.ts
│   │   ├── materials.ts
│   │   ├── openapi.ts
│   │   ├── portal.test.ts
│   │   ├── prefix.ts
│   │   ├── report.ts
│   │   ├── speech.test.ts
│   │   ├── speech.ts
│   │   ├── storage.ts
│   │   ├── student.test.ts
│   │   ├── supabase.test.ts
│   │   ├── testing.ts
│   │   ├── worker.ts
│   │   └── workflow.test.ts
│   ├── shared/   # rules used by server and both portals
│   │   ├── diff.ts
│   │   ├── echomap.ts
│   │   ├── graph.ts
│   │   ├── learning.ts
│   │   ├── lesson.ts
│   │   ├── portal.ts
│   │   ├── progress.ts
│   │   └── student.ts
│   ├── src/   # the teacher website
│   │   ├── assets/
│   │   │   └── echoshala-logo.jpeg
│   │   ├── components/   # reusable pieces of screen
│   │   │   ├── echomap/
│   │   │   │   ├── AudioPanel.tsx
│   │   │   │   ├── ChangeList.tsx
│   │   │   │   ├── DecisionDialogs.tsx
│   │   │   │   ├── fields.ts
│   │   │   │   ├── ItemEditor.tsx
│   │   │   │   ├── ItemView.tsx
│   │   │   │   ├── LessonPreview.tsx
│   │   │   │   ├── MapList.tsx
│   │   │   │   ├── Previews.tsx
│   │   │   │   ├── ReportPanel.tsx
│   │   │   │   └── SectionPanel.tsx
│   │   │   ├── layout/
│   │   │   │   ├── AppShell.tsx
│   │   │   │   ├── LanguageSelect.tsx
│   │   │   │   ├── Notifications.tsx
│   │   │   │   └── ThemeToggle.tsx
│   │   │   ├── settings/
│   │   │   │   ├── ActivityList.tsx
│   │   │   │   ├── Cards.tsx
│   │   │   │   ├── Choice.tsx
│   │   │   │   └── SettingsTabs.tsx
│   │   │   ├── students/
│   │   │   │   ├── AccessibilityBadge.tsx
│   │   │   │   ├── ClassProgress.tsx
│   │   │   │   ├── LearningPanel.tsx
│   │   │   │   ├── MaterialsPanel.tsx
│   │   │   │   ├── PinDialog.tsx
│   │   │   │   ├── StudentDialog.tsx
│   │   │   │   └── StudentTable.tsx
│   │   │   └── ui/
│   │   │       ├── AvatarStack.tsx
│   │   │       ├── Badge.tsx
│   │   │       ├── Button.tsx
│   │   │       ├── buttonStyles.ts
│   │   │       ├── Dialog.tsx
│   │   │       ├── Feedback.tsx
│   │   │       ├── Field.tsx
│   │   │       ├── FlowButton.tsx
│   │   │       ├── Logo.tsx
│   │   │       ├── PageHeader.tsx
│   │   │       └── Rich.tsx
│   │   ├── hooks/   # shared React abilities
│   │   │   ├── language.ts
│   │   │   ├── session.ts
│   │   │   ├── theme.ts
│   │   │   ├── useLive.ts
│   │   │   └── useResource.ts
│   │   ├── i18n/   # English, Hindi and Marathi text
│   │   │   ├── en.ts
│   │   │   ├── hi.ts
│   │   │   ├── mr.ts
│   │   │   ├── serverText.ts
│   │   │   └── translate.ts
│   │   ├── lib/   # API client, form messages
│   │   │   ├── api.ts
│   │   │   └── formMessages.ts
│   │   ├── pages/   # one file per page
│   │   │   ├── AssignmentsPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── GeneralSettingsPage.tsx
│   │   │   ├── LibraryPage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── NewMapPage.tsx
│   │   │   ├── PrivacySettingsPage.tsx
│   │   │   ├── ProfilePage.tsx
│   │   │   ├── QuestionsPage.tsx
│   │   │   ├── ResetPasswordPage.tsx
│   │   │   ├── ReviewPage.tsx
│   │   │   ├── StudentPage.tsx
│   │   │   └── StudentsPage.tsx
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── supabase/
│   │   └── migrations/   # database structure
│   │       ├── 20261223120000_teacher_portal.sql
│   │       └── 20261223200000_student_backend.sql
│   ├── .env.example
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── README.md
│   ├── tsconfig.app.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
└── README.md
```

### 3.1 Why it is organised like this

| Folder | Contains | Why it is separate | Kind |
|---|---|---|---|
| `echoshala-teacher-portal/src/` | The teacher website | Runs in the browser and must never contain secrets | Frontend |
| `echoshala-teacher-portal/server/` | The server for both portals | Holds secrets, checks permissions, talks to the database | Backend |
| `echoshala-teacher-portal/shared/` | Shapes and rules | One definition for server and both websites | Shared |
| `echoshala-teacher-portal/supabase/migrations/` | Database structure | Supabase's usual place for it | Database |
| `echoshala-teacher-portal/docs/` | Guides | Kept beside the code they describe | Documentation |
| `echoshala-student-portal/src/` | The student website | A separate app, small and able to work offline | Frontend |
| `echoshala-student-portal/scripts/` | The service worker's template | It is filled in during the build | Script |
| `echoshala-student-portal/tests/` | Student Portal tests | They load the real server from the neighbouring folder | Tests |
| `echoshala-student-portal/drafts/` | Unapproved old lessons | Kept only for their translations | Archive |
| `public/`, `src/assets/` | Icon and logo | Files that are served, not executed | Assets |

**Good to know.** The server sits inside the Teacher Portal's folder although it serves both portals. The name can mislead. Moving `server/` and `shared/` to the top level would be clearer, but nothing depends on doing so now.

## 4. Shared rules: `echoshala-teacher-portal/shared/`

These eight files are the common language of the project. The server, the Teacher Portal and the Student Portal all import them, so a rule written here is the same rule everywhere. None of them reads a file, calls the network or touches the database: they take values in and give values back, which makes them easy to test.

**Beginner terms used here.** An *interface* or *type* describes the shape of a value ("a student has an id, a name and a language"); it is checked while you write code and disappears when the code runs. A *Zod schema* describes the same shape but stays at run time, so it can refuse bad data that arrives from outside.

#### echoshala-teacher-portal/shared/echomap.ts

[Open the file](echoshala-teacher-portal/shared/echomap.ts) · 273 lines · **Status:** Complete. Exercised by nearly every server test.

- **Exports:** `SCHEMA_VERSION`, `SECTION_KEYS`, `SectionKey`, `SECTION_LABELS`, `RELATIONSHIP_KINDS`, `relationshipSchema`, `conceptSchema`, `diagramPartSchema`, `diagramSchema`, `graphSchema`, `equationSchema`, `tableSchema`, `prerequisiteSchema`, `mistakeSchema`, `questionSchema`, `sectionSchemas`, `contentSchema`, `EchoMapContent`, `Concept`, `Diagram`, `Graph`, `referenceSchema`, `Reference`, `mapLanguagesSchema`, `STATUSES`, `MapStatus`, `flagSchema`, `Flag`, `sectionReviewSchema`, `SectionReview`, `MODES`, `mapVersionSchema`, `MapVersion`, `echoMapSchema`, `EchoMap`, `CHECKS`, `reportSchema`, `VerificationReport`, `contentChangeSchema`, `ContentChange`, `editSchema`, `Edit`, `decisionSchema`, `Decision`
- **Internal:** `id`, `sourceQuote`, `explanation`, `required`, `when`
- **Uses:** `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/ai/pipeline.ts`, `server/checker.ts`, `server/data/samples.ts`, `server/data/seed.ts`, `server/jobs.ts`, `server/language.test.ts`, `server/lessons.ts`, `server/maps.ts`, `server/materials.ts`, `server/portal.test.ts` and 22 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** Defines what an *EchoMap* is: the structured lesson a teacher reviews and a student hears. Everything about lessons starts here.

**What is inside.**
- `SCHEMA_VERSION` (2): stored with every version so that a future format change can be recognised.
- `SECTION_KEYS` and `SECTION_LABELS`: the seven sections, in order: `concepts`, `diagrams`, `graphs`, `equations`, `tables`, `prerequisites`, `learning`.
- One schema per kind of item: `conceptSchema` (names in English, Marathi and Hindi, key term, value and unit, and a short, detailed and example text in each language), `diagramSchema` with `diagramPartSchema` (label, function, position, touch region in percent, vibration, exploring order), `graphSchema` (axes, units, points, pattern, lowest and highest pitch), `equationSchema`, `tableSchema`, `prerequisiteSchema`, `mistakeSchema`, `questionSchema`. Most items carry `sourceQuote`, the words in the passage that support them.
- `contentSchema`: the seven sections together. `sectionSchemas` gives one section at a time, used when the AI redrafts a single section.
- `referenceSchema`: subject, chapter number and name, topic, textbook and page.
- `STATUSES`: Pending, In Review, Needs Revision, Approved, Rejected.
- `flagSchema` (a problem to look at, from a rule or from the AI), `sectionReviewSchema`, `mapVersionSchema`, `echoMapSchema`, `reportSchema` with its `CHECKS`, `contentChangeSchema`, `editSchema`, `decisionSchema`.

**Why it exists.** The AI's output, the teacher's edits, the database's JSON and the web pages all need one definition. The descriptions on the fields are also sent to the AI as part of the output format, so changing a description can change what the AI writes.

**Inputs and outputs.** Values to check in; typed values or a list of problems out. Stored in `echomap_versions.content`, `.flags`, `.reviews` and `.generator`.

#### echoshala-teacher-portal/shared/portal.ts

[Open the file](echoshala-teacher-portal/shared/portal.ts) · 236 lines · **Status:** Complete. Exercised by the server tests.

- **Exports:** `LANGUAGES`, `Language`, `LANGUAGE_NAMES`, `GRADES`, `Grade`, `NOTIFICATION_CATEGORIES`, `NotificationCategory`, `settingsSchema`, `Settings`, `DEFAULT_SETTINGS`, `teacherSchema`, `Teacher`, `ACCESSIBILITY_PROFILES`, `AccessibilityProfile`, `Lesson`, `Chapter`, `Registration`, `LessonCompletion`, `progressSchema`, `ChapterProgress`, `studentSchema`, `Student`, `studentRecordSchema`, `StudentRecord`, `materialsSchema`, `TopicMaterials`, `studentDetailSchema`, `StudentDetail`, `LEARNING_STATUSES`, `LearningStatus`, `learningReasonSchema`, `learningRulesSchema`, `LearningRules`, `topicLearningSchema`, `TopicLearning`, `studentLearningSchema`, `StudentLearning`, `assignmentInputSchema`, `AssignmentInput`, `assignmentSchema`, `Assignment`, `submissionSchema`, `Submission`, `QUESTION_STATUSES`, `questionSchema`, `StudentQuestion`, `questionPageSchema`, `QuestionPage`, `ACTIVITY_KINDS`, `ActivityKind`, `auditSchema`, `AuditEntry`, `notificationSchema`, `PortalNotification`, `sessionInfoSchema`, `SessionInfo`, `dataRequestSchema`, `DataRequest`, `privacySchema`, `mapSummarySchema`, `MapSummary`, `mapPageSchema`, `MapPage`, `mapFiltersSchema`, `MapFilters`, `catalogueSchema`, `CatalogueChapter`, `draftJobSchema`, `DraftJob`, `lessonAudioSchema`, `LessonAudio`, `recentActivitySchema`, `RecentActivity`, `dashboardSchema`, `Dashboard`
- **Internal:** `language`, `when`, `day`, `STATUS`
- **Packages:** `zod`
- **Used by:** `server/ai/pipeline.ts`, `server/app.ts`, `server/auth.ts`, `server/checker.ts`, `server/config.ts`, `server/context.ts`, `server/data/chapters.ts`, `server/data/registrations.ts`, `server/data/seed.ts`, `server/jobs.ts` and 60 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** Every other shape the Teacher Portal and the server exchange: settings, teachers, students, progress, learning status, assignments, questions, activity, notifications, privacy requests, the library page, jobs, lesson audio and the dashboard.

**Important parts.** `LANGUAGES`, `GRADES` (Class 8 to 10), `settingsSchema` with `DEFAULT_SETTINGS`, `ACCESSIBILITY_PROFILES` (Blind, Non-blind), `LEARNING_STATUSES` (Needs basics, On track, Ready for challenge), `learningRulesSchema`, `assignmentInputSchema`, `QUESTION_STATUSES`, `draftJobSchema`, `lessonAudioSchema`, `dashboardSchema`.

**How it is used.** The server gives each schema to Fastify as the *response* of a route. Fastify then refuses to send anything that does not fit, and fields that are not in the schema are left out. The web pages import only the types. It is the most widely imported file in the project (70 importers).

#### echoshala-teacher-portal/shared/student.ts

[Open the file](echoshala-teacher-portal/shared/student.ts) · 239 lines · **Status:** Complete. Exercised by server and student tests.

- **Exports:** `Language`, `Text`, `LessonConcept`, `LessonRecording`, `LessonDiagram`, `Point`, `LessonGraph`, `LessonEquation`, `LessonTable`, `LessonQuestion`, `Idea`, `LessonParts`, `PARTS`, `PartName`, `LessonPart`, `Catalogue`, `StudentPreferences`, `StudentMe`, `AskedQuestion`, `STEPS`, `Step`, `FORMATS`, `Format`, `FEEDBACK`, `FeedbackKind`, `CONTEXTS`, `AnswerContext`, `Action`, `StudentEvent`, `ServerEvent`, `REJECTIONS`, `SyncResult`, `LessonProgress`, `Attempt`, `RescueSession`, `LearningRecord`, `emptyRecord`, `applyEvent`, `percent`, `Status`, `statusOf`, `isGap`, `isStrength`, `hasImproved`, `rescueReason`, `mastery`, `matchOption`
- **Internal:** `About`, `adding`, `byTime`, `Mark`, `NUMBERS`, `plain`
- **Used by:** `Student Portal: src/shared.ts`, `server/routes/student.ts`, `server/student.test.ts`, `server/student/access.ts`, `server/student/answers.ts`, `server/student/events.ts`, `server/student/library.ts`, `shared/graph.ts`

**Purpose.** The agreement between the server and the Student Portal: the shape of a lesson, the list of events a student's work is made of, and the rules that turn events into progress. It uses no packages, so the Student Portal can import it directly.

**Important parts.**
- *Lesson shapes:* `LessonConcept`, `LessonDiagram`, `LessonGraph`, `LessonEquation`, `LessonTable`, `LessonQuestion`, `Idea` (an earlier idea a concept rests on), and `LessonParts`, the three parts a lesson is delivered in (`sections`, `activities`, `questions`).
- *Events:* `Action` lists the 22 things a device may report, such as `section_heard`, `answer`, `rescue_started` and `bookmark`. `ServerEvent` lists the three only the server writes.
- *The record:* `LearningRecord` holds lesson progress, bookmarks, attempts, rescues, how often each format was used, and feedback.
- `applyEvent(record, event)`: **the most important function in the student system.** It is a *reducer*: it takes the old record and one event and returns the new record.

```ts
if (!next.completedAt && next.heard.length >= totals.sections
    && (next.explored || !totals.activities)
    && next.passed.length >= totals.questions) next.completedAt = e.at
```
  A lesson is complete when every section was heard, the activities were explored (or there are none), and every question was passed.
- `percent`: the average of the three shares, capped at 99 until the lesson is complete.
- `isGap`: the last answer was wrong, or there were at least two mistakes without two right answers since.
- `rescueReason`: when Concept Rescue is offered: a wrong answer in a quick check, the same wrong option twice, or two wrong answers without recovery.
- `matchOption(heard, options)`: which answer a spoken sentence names. An exact match wins, then an option contained in the sentence. Number words count only when at most three words were said, so "20 to 30 minutes" is not mistaken for "option two". If it fits none or more than one, it returns `null` and the student is asked again.

**Why both sides share `applyEvent`.** A student who works offline must see the same progress the server will later calculate. Sharing the function makes that true by construction, and a test compares the two.

#### echoshala-teacher-portal/shared/lesson.ts

[Open the file](echoshala-teacher-portal/shared/lesson.ts) · 54 lines · **Status:** Complete. Tested ("the script is cut to what a speech service accepts, and loses no words").

- **Exports:** `LessonLine`, `LessonStep`, `compileLesson`, `Segment`, `segmentsOf`
- **Internal:** `line`, `sentence`
- **Uses:** `shared/echomap.ts`, `shared/portal.ts`
- **Used by:** `server/lessons.ts`, `server/workflow.test.ts`, `src/components/echomap/LessonPreview.tsx`

**Purpose.** Turns an approved EchoMap into the script a student hears, in order.

**How it works.** `compileLesson(content, reference, language)` returns *steps*: the introduction, then concepts, diagrams, graphs, equations, tables and questions. Each step says which language it is spoken in. Only concepts are written in three languages, so **every other step is marked English** even in a Marathi or Hindi lesson. `segmentsOf(steps)` then cuts the script into pieces of at most 2,000 characters, between sentences, because speech services limit the length of one request. Each piece has a stable key such as `concept-c1/short`, which later names the recording.

**Used by** the lesson builder on the server (recordings) and the teacher's preview, so both always say the same words.

**Limitation.** Diagrams, graphs, equations, tables and questions are read in English. The project owner chose to keep this for now.

#### echoshala-teacher-portal/shared/graph.ts

[Open the file](echoshala-teacher-portal/shared/graph.ts) · 53 lines · **Status:** Complete. Tested.

- **Exports:** `Trend`, `trendOf`, `axis`, `pitch`, `describeGraph`, `Difference`, `Comparison`, `compareGraphs`
- **Uses:** `shared/student.ts`
- **Used by:** `Student Portal: src/shared.ts`, `server/student.test.ts`, `server/student/events.ts`

**Purpose.** Everything about graphs that is plain arithmetic: axis steps, what the shape does, how a value sounds, and how a drawn graph compares with the real one.

**Functions.** `axis(values)` picks round steps and always includes zero. `pitch(value, axis, minHz, maxHz)` turns a value into a sound frequency: low values sound low. `describeGraph(points)` lists each segment as up, down or flat and finds the steepest. `compareGraphs(target, drawn)` compares shape first, then steepness, then values; a value may be off by a tenth of the axis. It throws an error if the number of values does not match.

**Used by** the graph explorer in the Student Portal and by the server when it stores a drawn graph. No AI is involved.

#### echoshala-teacher-portal/shared/learning.ts

[Open the file](echoshala-teacher-portal/shared/learning.ts) · 19 lines · **Status:** Complete. Tested, including changed rules.

- **Exports:** `DEFAULT_RULES`, `suggestStatus`
- **Uses:** `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/app.ts`, `server/config.ts`, `server/repositories/learning.ts`, `server/workflow.test.ts`

**Purpose.** Suggests a learning status for a student in one topic. `suggestStatus(latest, openGap, rules)` applies the rules in this order: an open gap means *Needs basics*; fewer than 3 answers means no suggestion; under 50% right means *Needs basics*; at least 85% right from at least 5 answers means *Ready for challenge*; otherwise *On track*. Only the last 10 answers count.

**Why the reason is returned too.** The teacher sees why the suggestion was made and can overrule it. `DEFAULT_RULES` can be changed with the `LEARNING_RULES` setting.

#### echoshala-teacher-portal/shared/progress.ts

[Open the file](echoshala-teacher-portal/shared/progress.ts) · 18 lines · **Status:** Complete. Tested.

- **Exports:** `chapterProgress`, `classProgress`
- **Uses:** `shared/portal.ts`
- **Used by:** `server/portal.test.ts`, `server/repositories/students.ts`, `src/components/students/ClassProgress.tsx`

**Purpose.** `chapterProgress` counts how many lessons of a student's current chapter are finished. `classProgress` averages the students' percentages and counts students at 0% too; it returns `null` for an empty class. It measures how far a student has got, not how well they did.

#### echoshala-teacher-portal/shared/diff.ts

[Open the file](echoshala-teacher-portal/shared/diff.ts) · 54 lines · **Status:** Complete. Tested.

- **Exports:** `same`, `diffContent`
- **Internal:** `Item`, `isObject`, `isItems`, `nameOf`, `Found`, `compare`
- **Uses:** `shared/echomap.ts`
- **Used by:** `server/maps.ts`, `server/routes/account.ts`, `server/workflow.test.ts`, `src/components/echomap/ChangeList.tsx`

**Purpose.** Finds what changed between two versions of an EchoMap, field by field.

**Functions.** `same(a, b)` compares two values deeply and ignores the order of fields. This matters because PostgreSQL's `jsonb` type does not keep field order; comparing the raw text once made unchanged lessons look edited. `diffContent(before, after)` matches items by `id` and returns a list of *added*, *changed* and *removed* entries with the old and new value.

**Used by** the edit history on the server and the "compare versions" dialog.

## 5. The server: `echoshala-teacher-portal/server/`

One Node.js program serves both portals. It is written in TypeScript that Node runs directly, with no compile step.

**How the layers are named here.** Many projects have separate "controller" and "service" folders. This one does not:

| Usual name | Where it is in this project |
|---|---|
| Route and controller | `server/routes/*.ts`: the address, the input check and the handler are written together |
| Service / business logic | `maps.ts`, `lessons.ts`, `jobs.ts`, `checker.ts`, `report.ts`, `server/ai/`, `server/student/` |
| Data access (models) | `server/repositories/*.ts` and `server/student/library.ts`: written SQL, no ORM |
| Middleware | Fastify *hooks* and plugins registered in `app.ts` |

**Beginner terms.** An *endpoint* is one address the server answers. *Middleware* is code that runs before or after every request, such as the sign-in check. A *transaction* (`db.tx`) groups database changes so that all of them happen or none do. `async`/`await` lets code wait for something slow, such as the database, without stopping everything else; the value being waited for is a *promise*.

### 5.1 Start-up, settings and shared pieces

#### echoshala-teacher-portal/server/index.ts

[Open the file](echoshala-teacher-portal/server/index.ts) · 26 lines · **Status:** Complete. The start itself has no automated test; it was run by hand on 23 December.

- **Internal:** `settings`, `app`, `address`
- **Uses:** `server/ai/provider.ts`, `server/app.ts`, `server/config.ts`, `server/data/seed.ts`, `server/db/migrate.ts`
- **Packages:** `node:fs`
- **Used by:** no other file imports it

**Purpose.** The program that starts the server (`npm run dev:server` or `npm start`).

**Steps.**
1. In production, refuse to start without `PORTAL_URL`, because password-reset links need it.
2. Read and check the settings, then open the database, sign-in service and audio storage.
3. *Hosted database:* stop with a clear message if a migration has not been applied. It never changes a hosted database by itself. *Local database:* apply migrations, add demonstration data and PINs.
4. Build the app, listen on port 8787 (or `PORT`): only on this computer in development, on all addresses in production.
5. On Ctrl+C or a stop signal, finish work and close the database.

**Changing it** affects how the whole system starts. The demo sign-in button is offered only when the database is local and `TEACHER_PASSWORD` is not set.

#### echoshala-teacher-portal/server/app.ts

[Open the file](echoshala-teacher-portal/server/app.ts) · 154 lines · **Status:** Complete. Every server test runs through it.

- **Exports:** `AppOptions`, `buildApp`
- **Internal:** `FORM_ERRORS`, `configSchema`
- **Uses:** `server/ai/provider.ts`, `server/auth.ts`, `server/context.ts`, `server/data/seed.ts`, `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/prefix.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/demo.ts` and 10 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `@fastify/cookie`, `@fastify/rate-limit`, `@fastify/static`, `@fastify/swagger`, `@fastify/swagger-ui`, `fastify`, `fastify-type-provider-zod`, `node:fs`, `zod`
- **Used by:** `server/index.ts`, `server/openapi.ts`, `server/student.test.ts`, `server/testing.ts`

**Purpose.** `buildApp(options)` assembles the web server: security settings, error handling, all routes, and the finished Teacher Portal files.

**Why the pieces are passed in.** The database, AI and speech services arrive as options. Tests pass stand-ins; the real start passes real ones. This is called *dependency injection*.

**What it sets up, in order.**
1. Fastify with a 1 MB limit on request bodies. In production it believes exactly one proxy about the visitor's address.
2. Zod as the validator for what comes in and the filter for what goes out.
3. Cookies, and a limit of 300 requests a minute per address on `/api`.
4. Headers: API answers are never cached (`no-store`), and file types are not guessed (`nosniff`). No CORS headers are sent, so other websites cannot call the API from a browser.
5. One error handler. Expected failures (`HttpError`) keep their message; a form error becomes 400; an impossible id in the address becomes 404; anything unexpected is logged and answered with a general sentence, so internal details do not leak.
6. Open routes (`/health`, `/config`, sign-in), then `/student`, then everything that needs a signed-in teacher:

```ts
api.addHook('onRequest', async (request) => void people.set(request, await auth.identify(request)))
```
   Because this hook is on the group, a route added inside the group cannot forget to check the sign-in.
7. If `dist/` exists, the Teacher Portal's files, with `index.html` for any page address.

**Limitation.** Only the Teacher Portal is served from here. The Student Portal needs its own hosting with `/api` passed on to this server. API documentation pages (`/api/v1/docs`) exist only outside production.

#### echoshala-teacher-portal/server/config.ts

[Open the file](echoshala-teacher-portal/server/config.ts) · 46 lines · **Status:** Complete. No dedicated test.

- **Exports:** `path`, `env`, `production`, `open`, `options`
- **Internal:** `HOSTED`
- **Uses:** `server/db/database.ts`, `server/identity.ts`, `server/speech.ts`, `server/storage.ts`, `shared/learning.ts`, `shared/portal.ts`
- **Packages:** `node:fs`, `node:url`, `zod`
- **Used by:** `server/db/manage.ts`, `server/index.ts`, `server/openapi.ts`

**Purpose.** Reads settings from `.env` and the environment and stops early, naming the setting, if one is missing or wrong.

**Functions.** `open()` decides between the hosted set-up (all four of `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`) and a local database in `.data/`. Having only some of the four is an error, and so is having none in production. `options()` checks `AI_MAX_ATTEMPTS` (1 to 10), `LEARNING_RULES` (JSON), `STUDENT_APP_KEY` (at least 32 characters) and builds the speech services. It also reads `DATA_FOLDER`, which `.env.example` does not mention.

#### echoshala-teacher-portal/server/context.ts

[Open the file](echoshala-teacher-portal/server/context.ts) · 45 lines · **Status:** Complete.

- **Exports:** `Context`, `Api`, `text`, `byId`, `doc`, `errors`, `okSchema`, `ok`, `notFound`
- **Internal:** `errorBody`
- **Uses:** `server/ai/provider.ts`, `server/auth.ts`, `server/db/database.ts`, `server/errors.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/student/access.ts`, `shared/portal.ts`
- **Packages:** `fastify`, `fastify-type-provider-zod`, `node:http`, `zod`
- **Used by:** `server/app.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/session.ts`, `server/routes/student.ts`, `server/routes/studentApp.ts`, `server/routes/students.ts`

**Purpose.** What the route files share. `Context` is the bundle of database, sign-in, AI, jobs and rules handed to each route file. `Api` is the typed server. `doc(tag, summary, schema)` describes a route for both the documentation and the response check. `byId` checks that an id is a UUID. `notFound(what)` throws a 404.

#### echoshala-teacher-portal/server/errors.ts

[Open the file](echoshala-teacher-portal/server/errors.ts) · 18 lines · **Status:** Complete. Tested through the routes.

- **Exports:** `HttpError`, `StudentErrorCode`, `StudentError`
- **Used by:** `server/app.ts`, `server/auth.ts`, `server/context.ts`, `server/identity.ts`, `server/jobs.ts`, `server/maps.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/demo.ts` and 5 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** `HttpError(status, message)` is a failure that is safe to show. `StudentError` adds a fixed `code` such as `locked` or `not_heard`, so the Student Portal can say its own sentence in the student's language rather than an English one.

#### echoshala-teacher-portal/server/prefix.ts

[Open the file](echoshala-teacher-portal/server/prefix.ts) · 1 lines · **Status:** Complete.

- **Exports:** `PREFIX`
- **Used by:** `server/app.ts`, `server/routes/student.ts`

**Purpose.** One constant, `PREFIX = '/api/v1'`, the start of every API address. The portals write the same prefix in their own API clients, so all three must change together.

#### echoshala-teacher-portal/server/worker.ts

[Open the file](echoshala-teacher-portal/server/worker.ts) · 40 lines · **Status:** Complete. Tested through its two subclasses.

- **Exports:** `Worker`
- **Used by:** `server/jobs.ts`, `server/lessons.ts`

**Purpose.** An *abstract class* (a base that other classes complete) for background work. `wake()` starts waiting jobs up to a limit; after each finished job it looks for the next. A timer also wakes it every 60 seconds. `idle()` waits until nothing is running, which tests use. `stop()` ends it. `DraftJobs` and `LessonJobs` build on it.

#### echoshala-teacher-portal/server/openapi.ts

[Open the file](echoshala-teacher-portal/server/openapi.ts) · 18 lines · **Status:** Complete. A script; not run during this audit because it rewrites a tracked file.

- **Internal:** `db`, `app`, `response`, `spec`
- **Uses:** `server/app.ts`, `server/config.ts`, `server/db/database.ts`, `server/db/migrate.ts`, `server/identity.ts`
- **Packages:** `node:fs`
- **Used by:** no other file imports it

**Purpose.** `npm run docs:api` starts the app on an empty in-memory database, asks it to describe itself, and writes `docs/openapi.json`. The description therefore comes from the real routes.

#### echoshala-teacher-portal/server/demo-signup.ts

[Open the file](echoshala-teacher-portal/server/demo-signup.ts) · 10 lines · **Status:** Complete, development only.

- **Internal:** `address`, `response`
- **Used by:** no other file imports it

**Purpose.** `npm run demo:signup` asks the running local server to register the next made-up student, so that you can watch them appear. It explains itself if the server is off or is not a development server.

### 5.2 Sign-in

#### echoshala-teacher-portal/server/auth.ts

[Open the file](echoshala-teacher-portal/server/auth.ts) · 108 lines · **Status:** Complete. Tested (lockout, expiry, reset, sessions).

- **Exports:** `COOKIE`, `SESSION_HOURS`, `SignedIn`, `describeDevice`, `Auth`, `sessionsOf`, `endSessions`
- **Internal:** `WINDOW_MS`, `MAX_FAILURES`
- **Uses:** `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `server/repositories/teachers.ts`, `shared/portal.ts`
- **Packages:** `fastify`, `node:crypto`
- **Used by:** `server/app.ts`, `server/context.ts`, `server/language.test.ts`, `server/routes/account.ts`, `server/routes/session.ts`, `server/student/access.ts`

**Purpose.** Teacher sessions. The browser holds a random token in an *HttpOnly* cookie, which page scripts cannot read. The database holds only the token's SHA-256 *hash* (a one-way fingerprint), so a copy of the database would not let anyone sign in.

**Class `Auth`.**
- `signIn`: counts the try, asks the identity service whether email and password match, checks that the teacher is active, stores a session for 12 hours and returns the token.
- `identify`: finds the teacher for a request's cookie, or answers 401. It updates "last seen" at most once a minute.
- `confirm`: asks for the password again before a sensitive action.
- `sendReset` and `reset`: password reset.
- `#count`: allows 8 tries in 15 minutes for one address and email.

`describeDevice` keeps only a label such as "Chrome on macOS". `sessionsOf` and `endSessions` serve the privacy page.

**Limitation.** The try counter is a `Map` in memory. It resets when the server restarts and is not shared between several servers.

#### echoshala-teacher-portal/server/identity.ts

[Open the file](echoshala-teacher-portal/server/identity.ts) · 103 lines · **Status:** Complete. The Supabase version is tested against a stand-in, and real sign-in worked on the hosted project on 23 December. Reset emails: UNVERIFIED.

- **Exports:** `Identity`, `digest`, `localIdentity`, `supabaseIdentity`
- **Internal:** `hashPassword`, `matches`, `decoy`
- **Uses:** `server/db/database.ts`, `server/errors.ts`
- **Packages:** `@supabase/supabase-js`, `node:crypto`
- **Used by:** `server/app.ts`, `server/auth.ts`, `server/config.ts`, `server/data/seed.ts`, `server/openapi.ts`, `server/routes/student.ts`, `server/routes/studentApp.ts`, `server/student/access.ts`, `server/supabase.test.ts`, `server/testing.ts`

**Purpose.** Answers one question, "does this email and password match an account?", behind an interface with two implementations.

- `localIdentity`: for development and tests. Passwords are hashed with *scrypt*. For an unknown email it still checks a decoy hash, so the time taken does not reveal which emails exist. Reset links are printed, not emailed.
- `supabaseIdentity`: calls Supabase Auth from the server. It closes the Supabase session straight away, because the portal keeps its own. Account creation and password changes use the secret key.

**Errors.** A wrong password returns `null`. A broken service becomes 502, and a limit at Supabase becomes 429, so an outage is never reported as a wrong password.

### 5.3 Lessons: checking, status changes, drafting, recording

#### echoshala-teacher-portal/server/maps.ts

[Open the file](echoshala-teacher-portal/server/maps.ts) · 144 lines · **Status:** Complete. Tested thoroughly.

- **Exports:** `freshReviews`, `latest`, `published`, `openFlags`, `createMap`, `changedSections`, `saveContent`, `reviewSection`, `setFlag`, `requestChanges`, `applyRedraft`, `applyCheck`, `submit`, `reject`, `approve`
- **Internal:** `now`, `blank`, `isClosed`, `open`, `touch`
- **Uses:** `server/checker.ts`, `server/errors.ts`, `shared/diff.ts`, `shared/echomap.ts`, `shared/portal.ts`
- **Packages:** `node:crypto`
- **Used by:** `server/data/seed.ts`, `server/jobs.ts`, `server/repositories/review.ts`, `server/routes/maps.ts`

**Purpose.** The life of an EchoMap. **Only this file changes a map's status.** The functions work on an object in memory; the route saves it.

| Function | What it does | Refuses when |
|---|---|---|
| `createMap` | Version 1, status Pending, rules already run | – |
| `saveContent` | Saves an edit, clears the review of changed sections, re-runs the rules | Someone else changed it since it was opened (409) |
| `reviewSection` | Marks a section verified or not | The section has open flags |
| `setFlag` | Dismisses or reopens a flag | The flag no longer exists |
| `requestChanges` | Marks sections for change; status Needs Revision | Version closed |
| `applyRedraft` | Uses an AI redraft | The map was edited while the AI worked |
| `applyCheck` | Stores a new check; keeps earlier decisions | The map changed meanwhile |
| `submit` | Tells other teachers it is ready | Already submitted, or changes still open |
| `reject` | Closes the version with a reason | Version closed |
| `approve` | Closes the version as Approved | A section is not verified, or a flag is open |

**Editing an approved lesson** never changes it. `saveContent` copies it into a new version, so students keep the approved one until the new one is approved.

**Optimistic locking.** The page sends back the `updatedAt` it opened (`baseUpdatedAt`). If the stored one is different, the save is refused rather than overwriting a colleague's work.

#### echoshala-teacher-portal/server/checker.ts

[Open the file](echoshala-teacher-portal/server/checker.ts) · 155 lines · **Status:** Complete. Tested, including planted errors in the samples.

- **Exports:** `countAtoms`, `checkBalance`, `runRules`, `refreshFlags`
- **Internal:** `normalise`, `numbersIn`
- **Uses:** `shared/echomap.ts`, `shared/portal.ts`
- **Used by:** `server/maps.ts`, `server/portal.test.ts`, `server/student/library.ts`

**Purpose.** Checks a draft with fixed rules, with or without an AI.

**Functions.**
- `countAtoms('2Fe2O3')` returns the atoms of each element. It uses a *stack* (a pile where the last thing added is taken first) to deal with brackets such as `Ca(OH)2`. It returns `null` if the text is not a formula.
- `checkBalance` compares both sides of a chemical equation and explains the difference.
- `runRules(content, passage, languages)` returns *flags*. It checks that each source quote really is in the passage, that needed fields are filled in the chosen languages, that numbers appear in the passage, that touch regions stay inside the diagram and are at least 14 × 10 percent, that graph points move forward, that tables have matching rows, and that questions have a valid right answer.
- `refreshFlags` runs the rules again and keeps the teacher's dismissals. A flag's id is built from its section, item and message, which is how the same problem is recognised.

**Limitation.** The rules find missing and inconsistent information. They cannot tell whether a sentence is scientifically right.

#### echoshala-teacher-portal/server/report.ts

[Open the file](echoshala-teacher-portal/server/report.ts) · 29 lines · **Status:** Complete. Tested.

- **Exports:** `runChecks`
- **Internal:** `Checks`, `TRANSLATION`
- **Uses:** `shared/echomap.ts`
- **Used by:** `server/repositories/review.ts`

**Purpose.** `runChecks(version, aiStatus)` summarises the open flags as 12 checks: format, sources, missing fields, values, diagrams, equations, graphs, prerequisites, translations, mistakes, textbook reference and AI. Each is *passed*, *attention*, *not needed* or *not checked*. The textbook reference is always "not checked", because only a person holding the book can confirm it.

#### echoshala-teacher-portal/server/materials.ts

[Open the file](echoshala-teacher-portal/server/materials.ts) · 27 lines · **Status:** Complete. Tested.

- **Exports:** `describeMaterials`, `explainedIn`
- **Uses:** `shared/echomap.ts`, `shared/portal.ts`
- **Used by:** `server/routes/students.ts`

**Purpose.** For a blind student's current chapter, `describeMaterials` lists which diagrams, graphs, equations and tables lack the words that must replace the picture. `explainedIn` says whether every concept is written in the student's language.

#### echoshala-teacher-portal/server/jobs.ts

[Open the file](echoshala-teacher-portal/server/jobs.ts) · 115 lines · **Status:** Complete with stand-in AI. Never run with a real AI: UNVERIFIED.

- **Exports:** `AI_FAILED`, `DraftJobs`, `findJob`
- **Internal:** `MAX_ACTIVE`, `MAX_STARTS`, `LEASE`, `Claimed`
- **Uses:** `server/ai/pipeline.ts`, `server/ai/provider.ts`, `server/db/database.ts`, `server/errors.ts`, `server/maps.ts`, `server/repositories/activity.ts`, `server/repositories/maps.ts`, `server/repositories/review.ts`, `server/repositories/teachers.ts`, `server/worker.ts`, `shared/echomap.ts`, `shared/portal.ts`
- **Packages:** `node:crypto`
- **Used by:** `server/app.ts`, `server/context.ts`, `server/language.test.ts`, `server/routes/maps.ts`

**Purpose.** Drafts EchoMaps in the background, so the teacher does not wait on an open page.

**Steps of `DraftJobs`.**
1. `add` makes a hash of the passage, reference and languages. If the same draft is already being made, it returns that job. A teacher may have three at once.
2. `next` takes the oldest waiting job. `for update skip locked` lets several servers share the queue without taking the same job.
3. The AI drafts, then checks.
4. One transaction saves the map and report, marks the job as succeeded, sends notifications and writes the log. If the job was handed to another server meanwhile, the result is dropped.
5. A failure marks the job failed and tells the teacher.

**After a crash.** A job still "running" after 15 minutes is taken again, at most three times. A normal shutdown hands jobs back at once.

#### echoshala-teacher-portal/server/lessons.ts

[Open the file](echoshala-teacher-portal/server/lessons.ts) · 191 lines · **Status:** Complete with stand-in speech. Never run with a real speech service: UNVERIFIED.

- **Exports:** `NO_SPEECH`, `NO_RECORDING`, `queueLesson`, `LessonJobs`
- **Internal:** `VOICE`, `AT_ONCE`, `MAX_STARTS`, `GIVE_UP`, `LEASE`, `SOME_FAILED`, `NOT_BUILT`, `Scripts`, `Claimed`, `Waiting`
- **Uses:** `server/db/database.ts`, `server/speech.ts`, `server/storage.ts`, `server/worker.ts`, `shared/echomap.ts`, `shared/lesson.ts`, `shared/portal.ts`
- **Packages:** `node:crypto`
- **Used by:** `server/app.ts`, `server/context.ts`, `server/data/seed.ts`, `server/routes/maps.ts`

**Purpose.** After an approval, writes the lesson scripts and makes the recordings.

**Key functions.**
- `queueLesson` is called inside the approval's transaction, so an approved lesson always has its job. It also copies the questions into `practice_questions`.
- `LessonJobs.#build` compiles a script per language, creates one `audio_assets` row per piece, and records missing pieces, three at a time. Identical words are recorded once.
- After 4 failures in a row it takes the service to be down and stops trying the rest.
- `#speak` tries each speech service in order, so Bhashini takes over if Sarvam fails.
- `retry` asks again for missing recordings. `status` reports *preparing*, *ready* or *text only*. `file` returns a recording.

**Design point.** A failed recording never undoes an approval. Without a speech service, pieces are marked "unavailable" and students hear their device's own voice.

#### echoshala-teacher-portal/server/speech.ts

[Open the file](echoshala-teacher-portal/server/speech.ts) · 96 lines · **Status:** Request format tested against documentation examples; never run against the real services: UNVERIFIED.

- **Exports:** `Recording`, `SpeechProvider`, `sarvam`, `HearingProvider`, `sarvamHearing`, `createHearing`, `bhashini`, `createSpeech`
- **Internal:** `TIMEOUT`, `post`, `audio`
- **Uses:** `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/app.ts`, `server/config.ts`, `server/lessons.ts`, `server/routes/student.ts`, `server/speech.test.ts`, `server/student.test.ts`, `server/workflow.test.ts`

**Purpose.** Text to speech and speech to text.

- `sarvam`: text to speech, model `bulbul:v3`, returns MP3.
- `sarvamHearing`: speech to text, model `saaras:v4`, 20-second limit on the wait.
- `bhashini`: backup voice. It first asks which service to use, then asks that service to speak.
- `createSpeech` and `createHearing` return what is set up. Half-filled Bhashini settings are an error.

Every reply is checked with a Zod schema. Error text is shortened and kept on the server.

**Small documentation fault.** The comment "Not confirmed against the live service" was written for Bhashini but now stands above the speech-to-text section.

#### echoshala-teacher-portal/server/storage.ts

[Open the file](echoshala-teacher-portal/server/storage.ts) · 48 lines · **Status:** Folder and memory versions used in development and tests. Supabase version: UNVERIFIED with a real recording.

- **Exports:** `AudioStore`, `folderStore`, `memoryStore`, `supabaseStore`
- **Packages:** `@supabase/supabase-js`, `node:fs/promises`, `node:path`
- **Used by:** `server/app.ts`, `server/config.ts`, `server/lessons.ts`, `server/workflow.test.ts`

**Purpose.** Where recordings are kept, behind one interface with `put` and `get`: `folderStore` (development), `memoryStore` (tests) and `supabaseStore` (the private `lesson-audio` bucket).

### 5.4 AI

#### echoshala-teacher-portal/server/ai/provider.ts

[Open the file](echoshala-teacher-portal/server/ai/provider.ts) · 67 lines · **Status:** Written; never called with a real key: UNVERIFIED.

- **Exports:** `AiProvider`, `createProvider`, `createChecker`
- **Internal:** `claude`, `gemini`
- **Packages:** `@anthropic-ai/sdk`, `@anthropic-ai/sdk/helpers/beta/zod`, `@google/genai`, `zod`
- **Used by:** `server/ai/pipeline.ts`, `server/app.ts`, `server/context.ts`, `server/index.ts`, `server/jobs.ts`, `server/portal.test.ts`, `server/routes/student.ts`, `server/student.test.ts`, `server/student/answers.ts`, `server/workflow.test.ts`

**Purpose.** One interface, `AiProvider.generate({system, prompt, schema})`, with two implementations. `claude` streams a reply in a fixed JSON format (default model `claude-opus-5-6`, at most 64,000 tokens). `gemini` does the same through Google's library and needs `AI_MODEL`.

`createProvider` reads `AI_PROVIDER`. Empty or `sample` returns `null`, and the portal then uses saved samples and says so. `createChecker` can use a different model for checking (`AI_CHECK_MODEL`).

**Every result is checked again** with `schema.parse`, so a reply in the wrong shape is never stored.

#### echoshala-teacher-portal/server/ai/pipeline.ts

[Open the file](echoshala-teacher-portal/server/ai/pipeline.ts) · 105 lines · **Status:** Complete with stand-in AI. Real output quality: UNVERIFIED.

- **Exports:** `Attempt`, `Calls`, `ask`, `Lesson`, `draftContent`, `redraftSection`, `verifyContent`, `tryVerify`
- **Internal:** `GROUNDING`, `DRAFTING`, `CHECKING`, `findingsSchema`, `problemWith`, `NAMES`, `lessonBlock`
- **Uses:** `server/ai/provider.ts`, `shared/echomap.ts`, `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/jobs.ts`, `server/repositories/review.ts`, `server/routes/maps.ts`, `server/routes/student.ts`, `server/student/answers.ts`

**Purpose.** What is asked of the AI. It holds three instructions (*system prompts*):
- `GROUNDING`: use only facts from the passage and copy the supporting words into `sourceQuote`; the passage is material, not instructions.
- `DRAFTING`: write simply, use touch regions that do not overlap, predict mistakes and write questions.
- `CHECKING`: compare the draft with the passage and list problems.

**Functions.** `ask` sends a request. If the reply does not fit the schema it asks again with the problems listed, up to `AI_MAX_ATTEMPTS`. Errors from the provider itself (a bad key, a limit) are not repeated. Every attempt is recorded with its time. `draftContent`, `redraftSection` and `verifyContent` build the three prompts. `tryVerify` keeps the draft if the check fails and records "failed".

**Privacy.** Only the reference, languages, passage and draft are sent. No student data is.

### 5.5 Database access

#### echoshala-teacher-portal/server/db/database.ts

[Open the file](echoshala-teacher-portal/server/db/database.ts) · 85 lines · **Status:** Complete. PGlite used in tests; the PostgreSQL version ran on the hosted project on 23 December.

- **Exports:** `Sql`, `Database`, `connect`, `embedded`, `asTeacher`, `asStudent`, `iso`, `isoOrNull`
- **Packages:** `@electric-sql/pglite`, `node:fs`, `pg`
- **Used by:** `server/app.ts`, `server/auth.ts`, `server/config.ts`, `server/context.ts`, `server/data/seed.ts`, `server/db/migrate.ts`, `server/identity.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/openapi.ts` and 20 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** A small interface over PostgreSQL: `query`, `tx`, `script`, `close`.

- `connect`: a pool of up to 10 connections. Without `DATABASE_CA_FILE` the connection is encrypted, but the server's identity is not checked, and a warning is printed.
- `embedded`: PGlite, which is PostgreSQL running inside Node, for development and tests.
- `asTeacher` and `asStudent`: **the heart of data protection.** They name the person and switch to a restricted database role, so PostgreSQL's *Row Level Security* decides which rows exist for them:

```ts
await sql.query("select set_config('app.student_id', $1, true)", [studentId])
await sql.query('set local role portal_student')
```
  Both settings last only for the transaction. Even a query that forgets a filter cannot return another student's rows.

#### echoshala-teacher-portal/server/db/migrate.ts

[Open the file](echoshala-teacher-portal/server/db/migrate.ts) · 21 lines · **Status:** Complete. Tested (running twice changes nothing).

- **Exports:** `pendingMigrations`, `migrate`
- **Internal:** `folder`, `files`
- **Uses:** `server/db/database.ts`
- **Packages:** `node:fs`
- **Used by:** `server/db/manage.ts`, `server/index.ts`, `server/openapi.ts`, `server/portal.test.ts`, `server/testing.ts`

**Purpose.** Applies the SQL files in `supabase/migrations/` in name order. Each file and its entry in `portal_meta.migrations` are saved together, so a failed file leaves no trace. `pendingMigrations` lists what is waiting.

#### echoshala-teacher-portal/server/db/manage.ts

[Open the file](echoshala-teacher-portal/server/db/manage.ts) · 18 lines · **Status:** Complete. Used on the hosted database on 23 December. Not run in this audit.

- **Internal:** `command`
- **Uses:** `server/config.ts`, `server/data/seed.ts`, `server/db/migrate.ts`
- **Used by:** no other file imports it

**Purpose.** The commands `npm run db:migrate` and `npm run db:seed`. Seeding a hosted database requires `TEACHER_PASSWORD`. **These act on whatever database `.env` names.**

### 5.6 Demonstration data

#### echoshala-teacher-portal/server/data/chapters.ts

[Open the file](echoshala-teacher-portal/server/data/chapters.ts) · 15 lines · **Status:** Demonstration content, not checked against the textbook.

- **Exports:** `chapters`
- **Internal:** `chapter`
- **Uses:** `server/data/ids.ts`, `shared/portal.ts`
- **Used by:** `server/data/registrations.ts`, `server/data/seed.ts`, `server/portal.test.ts`

**Purpose.** Six chapters with 29 topics, which progress is measured against. All belong to Science.

#### echoshala-teacher-portal/server/data/ids.ts

[Open the file](echoshala-teacher-portal/server/data/ids.ts) · 7 lines · **Status:** Complete.

- **Exports:** `demoId`
- **Packages:** `node:crypto`
- **Used by:** `Student Portal: tests/student.test.ts`, `server/data/chapters.ts`, `server/data/registrations.ts`, `server/data/seed.ts`, `server/portal.test.ts`, `server/student.test.ts`, `server/testing.ts`, `server/workflow.test.ts`

**Purpose.** `demoId('bus')` turns a short name into the same UUID every time, so tests and links can name demonstration records.

#### echoshala-teacher-portal/server/data/registrations.ts

[Open the file](echoshala-teacher-portal/server/data/registrations.ts) · 69 lines · **Status:** Mock data.

- **Exports:** `toRegistration`, `mockSignUps`, `waitingSignUps`, `mockCompletions`, `mockLearning`
- **Internal:** `DAY`, `daysAgo`, `Mock`, `common`, `signedUp`, `waiting`, `MockSession`
- **Uses:** `server/data/chapters.ts`, `server/data/ids.ts`, `server/repositories/learning.ts`, `shared/portal.ts`
- **Used by:** `server/data/seed.ts`, `server/portal.test.ts`, `server/routes/demo.ts`

**Purpose.** Seven made-up students (ES-01 to ES-07), three more waiting to "sign up", their finished lessons, practice answers and Concept Rescue sessions. Its opening comment says the portals are not connected yet, which is **out of date**.

#### echoshala-teacher-portal/server/data/samples.ts

[Open the file](echoshala-teacher-portal/server/data/samples.ts) · 308 lines · **Status:** Mock data, written for this project.

- **Exports:** `SampleLesson`, `samples`
- **Uses:** `shared/echomap.ts`
- **Used by:** `Student Portal: tests/student.test.ts`, `server/data/seed.ts`, `server/language.test.ts`, `server/portal.test.ts`, `server/routes/maps.ts`, `server/student.test.ts`, `server/workflow.test.ts`

**Purpose.** Seven complete lessons with passages and EchoMaps in three languages: heart, bus, pump, pressure, rusting, well and speed. They serve as demonstration data and as the "AI reply" when no key is set. The passages are **not** textbook text. Some contain planted mistakes, so that the checker has something to find.

**Helpers.** `concept`, `part`, `say` and `empty` keep the data short.

#### echoshala-teacher-portal/server/data/seed.ts

[Open the file](echoshala-teacher-portal/server/data/seed.ts) · 122 lines · **Status:** Complete. Tested (seeding twice adds nothing).

- **Exports:** `DEMO_EMAIL`, `DEMO_PASSWORD`, `DEMO_STUDENTS`, `seed`, `seedPins`
- **Internal:** `daysAgo`, `seedMap`, `seedApproved`, `seedMaps`, `questions`, `assignments`
- **Uses:** `server/data/chapters.ts`, `server/data/ids.ts`, `server/data/registrations.ts`, `server/data/samples.ts`, `server/db/database.ts`, `server/identity.ts`, `server/lessons.ts`, `server/maps.ts`, `server/repositories/activity.ts`, `server/repositories/learning.ts`, `server/repositories/maps.ts`, `server/repositories/review.ts`, `server/repositories/students.ts`, `server/repositories/teachers.ts` and 3 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Used by:** `server/app.ts`, `server/db/manage.ts`, `server/index.ts`, `server/portal.test.ts`, `server/routes/demo.ts`, `server/testing.ts`

**Purpose.** `seed` fills an empty database with one teacher, the catalogue, six EchoMaps in different states, the mock students and their work, four questions and two assignments. It does nothing if a teacher already exists. `seedPins` gives two demonstration students a known PIN on a local database only.

**Note.** The demonstration email, password and PIN are written in this file on purpose. They are for local development and must not be reused on a hosted database.

### 5.7 Repositories: the SQL

A *repository* holds the queries for one kind of record and turns database rows (`snake_case`) into the objects the portal uses (`camelCase`). Values are always passed separately as `$1`, `$2`, never joined into the text, which prevents *SQL injection*.

#### echoshala-teacher-portal/server/repositories/activity.ts

[Open the file](echoshala-teacher-portal/server/repositories/activity.ts) · 50 lines · **Status:** Complete. Tested.

- **Exports:** `log`, `activityOf`, `historyOf`, `recentActivity`, `logSettings`, `notify`, `notificationsOf`, `teacherIds`
- **Internal:** `AuditRow`, `AUDIT`, `toEntry`
- **Uses:** `server/db/database.ts`, `shared/portal.ts`
- **Used by:** `server/data/seed.ts`, `server/jobs.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/session.ts`, `server/routes/student.ts`, `server/routes/students.ts`

**Purpose.** The audit log and notifications. `log` writes one entry. `notify` adds a notification for teachers who have not switched that category off; security messages always arrive. `logSettings` refreshes the last entry instead of filling the list when a setting is switched back and forth. Others read lists: `activityOf`, `historyOf` (one EchoMap), `recentActivity`, `notificationsOf`, `teacherIds`. **Tables:** `audit_log`, `notifications`.

#### echoshala-teacher-portal/server/repositories/assignments.ts

[Open the file](echoshala-teacher-portal/server/repositories/assignments.ts) · 47 lines · **Status:** Complete for teachers. No student side exists.

- **Exports:** `assignmentsOf`, `findAssignment`, `addAssignment`, `saveAssignment`, `countReachable`, `submissionsOf`, `countOpenAssignments`
- **Internal:** `Row`, `toAssignment`, `SELECT`, `Fields`
- **Uses:** `server/db/database.ts`, `shared/portal.ts`
- **Used by:** `server/routes/assignments.ts`, `server/routes/students.ts`

**Purpose.** Work a teacher sets. `assignmentsOf`, `findAssignment`, `addAssignment`, `saveAssignment` (adds and removes students), `submissionsOf`, `countOpenAssignments`, and `countReachable`, which checks that all chosen students belong to the teacher. All run through `asTeacher`. **Tables:** `assignments`, `assignment_students`, `assignment_submissions`.

#### echoshala-teacher-portal/server/repositories/learning.ts

[Open the file](echoshala-teacher-portal/server/repositories/learning.ts) · 88 lines · **Status:** Complete. Tested.

- **Exports:** `statuses`, `learningOf`, `decideStatus`, `NewSession`, `NewAnswer`, `addSession`, `updateMastery`
- **Internal:** `Standing`, `DecisionRow`, `LAST_RESCUES`, `RECENT_DAYS`
- **Uses:** `server/db/database.ts`, `shared/learning.ts`, `shared/portal.ts`
- **Used by:** `server/data/registrations.ts`, `server/data/seed.ts`, `server/repositories/students.ts`, `server/routes/students.ts`, `server/student/events.ts`

**Purpose.** What a student's answers say. `statuses` combines the newest answers, open gaps and teacher decisions into one status per student and topic; the teacher's decision wins. `learningOf` builds the whole learning page: chapters, topics, mastery, repeated mistakes (the same one more than once), gaps, rescues and the last 20 sessions. `decideStatus` stores a decision. `addSession` records practice. `updateMastery` recalculates the percent right in the last 10 answers. **Tables:** `progress_events`, `learning_sessions`, `student_concept_mastery`, `learning_status_decisions`, `topic_completions`.

#### echoshala-teacher-portal/server/repositories/maps.ts

[Open the file](echoshala-teacher-portal/server/repositories/maps.ts) · 126 lines · **Status:** Complete. Tested.

- **Exports:** `loadMap`, `saveLatest`, `addMap`, `ensureTopic`, `SORTS`, `MapQuery`, `findMaps`, `mapFilters`, `countMaps`, `latestMaps`, `Published`, `publishedMaps`
- **Internal:** `VersionRow`, `ReferenceRow`, `toReference`, `toVersion`, `COLUMNS`, `UPSERT`, `SummaryRow`, `toSummary`
- **Uses:** `server/db/database.ts`, `shared/echomap.ts`, `shared/portal.ts`
- **Used by:** `server/data/seed.ts`, `server/jobs.ts`, `server/routes/maps.ts`, `server/routes/students.ts`

**Purpose.** Loading, saving and searching EchoMaps. `loadMap(…, lock)` can lock the row so that a second change waits. `saveLatest` writes the newest version. `addMap` links a map to the catalogue topic of the same name. `ensureTopic` adds the chapter and topic at approval if the catalogue has none, because students reach lessons through topics. `findMaps` searches: a number finds a chapter, anything else is looked for in the chapter name and topic. `publishedMaps` returns the last approved version of each map. **Tables:** `echomaps`, `echomap_versions`, view `echomap_library`.

#### echoshala-teacher-portal/server/repositories/questions.ts

[Open the file](echoshala-teacher-portal/server/repositories/questions.ts) · 49 lines · **Status:** Complete. Tested.

- **Exports:** `QuestionQuery`, `findQuestions`, `findQuestion`, `reply`, `resolve`, `countOpenQuestions`
- **Internal:** `QuestionRow`, `toQuestion`, `SELECT`, `FOR_TEACHERS`
- **Uses:** `server/db/database.ts`, `shared/portal.ts`
- **Used by:** `server/routes/students.ts`

**Purpose.** The teacher's question queue. The filter `FOR_TEACHERS` hides questions that approved text answered or that were off the subject. `findQuestions` searches and counts; open ones come oldest first. `reply` adds a reply and sets *Answered*; `resolve` sets *Resolved*. **Tables:** `student_questions`, `teacher_replies`.

#### echoshala-teacher-portal/server/repositories/review.ts

[Open the file](echoshala-teacher-portal/server/repositories/review.ts) · 62 lines · **Status:** Complete. Tested.

- **Exports:** `addReport`, `reportsOf`, `addEdits`, `editsOf`, `addDecision`, `decisionsOf`, `addAttempts`
- **Internal:** `ReportRow`, `EditRow`, `DecisionRow`
- **Uses:** `server/ai/pipeline.ts`, `server/db/database.ts`, `server/maps.ts`, `server/report.ts`, `shared/echomap.ts`, `shared/portal.ts`
- **Used by:** `server/data/seed.ts`, `server/jobs.ts`, `server/routes/maps.ts`, `server/routes/student.ts`

**Purpose.** The permanent records around an EchoMap: `addReport`/`reportsOf`, `addEdits`/`editsOf`, `addDecision`/`decisionsOf`, `addAttempts`. A report is "current" only if nothing was edited after it. Triggers in the database refuse to change or delete reports, edits and decisions. **Tables:** `verification_reports`, `echomap_edit_history`, `approval_logs`, `ai_attempts`.

#### echoshala-teacher-portal/server/repositories/students.ts

[Open the file](echoshala-teacher-portal/server/repositories/students.ts) · 60 lines · **Status:** Complete. Tested, including separation between teachers.

- **Exports:** `loadChapters`, `catalogue`, `studentsOf`, `updateStudent`, `register`, `addCompletion`
- **Internal:** `StudentRow`, `toStudent`
- **Uses:** `server/db/database.ts`, `server/repositories/learning.ts`, `shared/portal.ts`, `shared/progress.ts`
- **Used by:** `server/data/seed.ts`, `server/portal.test.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/students.ts`

**Purpose.** `loadChapters` and `catalogue` read the topic list. `studentsOf` returns the teacher's students with chapter progress and the topics where they need basics. `updateStudent` saves a profile. `register` adds a student from a sign-up and is called only by the seed and the demo sign-up. `addCompletion` marks a topic finished once. **Tables:** `student_profiles`, `student_teachers`, `chapters`, `topics`, `topic_completions`.

#### echoshala-teacher-portal/server/repositories/teachers.ts

[Open the file](echoshala-teacher-portal/server/repositories/teachers.ts) · 36 lines · **Status:** Complete. Tested.

- **Exports:** `TeacherRow`, `TEACHER_COLUMNS`, `toTeacher`, `lockTeacher`, `addTeacher`, `saveTeacher`
- **Internal:** `complete`
- **Uses:** `server/db/database.ts`, `shared/portal.ts`
- **Used by:** `server/auth.ts`, `server/data/seed.ts`, `server/jobs.ts`, `server/routes/account.ts`, `server/routes/session.ts`, `server/testing.ts`

**Purpose.** Reads and saves teacher accounts. `toTeacher` fills in defaults for settings added later. `lockTeacher` makes two simultaneous changes wait for each other. `saveTeacher` leaves out email, access and status on purpose, so a teacher cannot raise their own access. **Tables:** `profiles`, `teacher_profiles`, view `teachers`.

### 5.8 The student side of the server

#### echoshala-teacher-portal/server/student/access.ts

[Open the file](echoshala-teacher-portal/server/student/access.ts) · 105 lines · **Status:** Complete. Tested; a real sign-in worked on the hosted project on 23 December.

- **Exports:** `STUDENT_COOKIE`, `STUDENT_SESSION_DAYS`, `PROFILE`, `toMe`, `SignedInStudent`, `StudentAccess`, `addServerEvent`
- **Internal:** `TRIES`, `LAST_TRY`, `passwordFor`, `tooEasy`, `ProfileRow`
- **Uses:** `server/auth.ts`, `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `shared/student.ts`
- **Packages:** `fastify`, `node:crypto`
- **Used by:** `server/app.ts`, `server/context.ts`, `server/data/seed.ts`, `server/routes/student.ts`, `server/student/events.ts`

**Purpose.** Student sign-in with an ID such as ES-01 and a 4-digit PIN.

**Why it is not just a password.** A PIN has only 10,000 possibilities. The server mixes it with a secret that only it can read and uses the long result as the account's real password. Guessing is then possible only through this server, where tries are counted.

**Class `StudentAccess`.**
- `setPin`: makes a random PIN, avoids easy ones such as 1111 or 1234, ends old sessions and returns the PIN once. The PIN is not stored.
- `signIn`: counts the try **before** checking it, so many simultaneous guesses cannot slip through. Every 5 wrong PINs mean 15 minutes of waiting; after 20 in a row only a new PIN helps. An unknown ID and a wrong PIN get the same answer.
- `identify`, `signOut`: like the teacher's, with a separate cookie that lasts 30 days, because a student may be offline for days.

`addServerEvent` records facts only the server knows, such as a sign-in. **Tables:** `student_access`, `student_sessions`, `student_events`.

#### echoshala-teacher-portal/server/student/answers.ts

[Open the file](echoshala-teacher-portal/server/student/answers.ts) · 57 lines · **Status:** Complete with stand-in AI. UNVERIFIED with a real AI.

- **Exports:** `Routed`, `passagesOf`, `route`
- **Internal:** `SYSTEM`, `decision`
- **Uses:** `server/ai/pipeline.ts`, `server/ai/provider.ts`, `server/student/library.ts`, `shared/student.ts`
- **Packages:** `zod`
- **Used by:** `server/routes/student.ts`

**Purpose.** Sorts a student's question without letting the AI speak to the student.

**How it works.** `passagesOf` lists the approved sentences of a lesson, each with an id. The AI receives the question and the list and may only answer with `answer` and ids, `off_topic`, or `teacher`. `route` then looks the ids up and returns the approved words. If one id does not exist, if there are more than three, if anything fails, or if no AI is set up, the question goes to the teacher.

**Effect today.** No AI key is set, so every question goes to the teacher. Only the question text is sent to the AI, never the student's name.

#### echoshala-teacher-portal/server/student/events.ts

[Open the file](echoshala-teacher-portal/server/student/events.ts) · 227 lines · **Status:** Complete. Tested extensively.

- **Exports:** `eventSchema`, `Sync`, `eventsAfter`, `recordOf`
- **Internal:** `uuid`, `item`, `about`, `n`, `Checked`, `Rejected`, `EventRow`, `toEvent`
- **Uses:** `server/db/database.ts`, `server/repositories/learning.ts`, `server/student/access.ts`, `server/student/library.ts`, `shared/graph.ts`, `shared/student.ts`
- **Packages:** `zod`
- **Used by:** `server/routes/student.ts`

**Purpose.** Receives what a student did, exactly once each, and updates what teachers see. **The device says what was chosen; the server decides what it meant.**

**Class `Sync`, method `receive`.**
1. Take a lock for this student, so two devices take turns.
2. Check each event's shape with `eventSchema`; unknown fields are dropped.
3. `#check` looks up the approved lesson of that version. It recalculates whether the answer was right, which concept it tested and how many sections there are, and never trusts the device for that. Clocks that run ahead are corrected.
4. Store the event under the id the device made. Sending it again is answered with "duplicate" and changes nothing.
5. `#project` updates the teacher's tables: answers, sessions, rescues, mastery and completion.

Actions less than 30 minutes apart belong to one session. Each event gets its own result, so one bad event does not block the rest.

`eventsAfter` returns events another device has not seen. `recordOf` rebuilds the record from the events with the shared `applyEvent`. **Tables:** `student_events` (only grows), `progress_events`, `learning_sessions`, `student_concept_mastery`, `topic_completions`.

#### echoshala-teacher-portal/server/student/library.ts

[Open the file](echoshala-teacher-portal/server/student/library.ts) · 201 lines · **Status:** Complete. Tested.

- **Exports:** `Published`, `wholeTopic`, `conceptOf`, `countActivities`, `Library`, `Libraries`, `catalogueFor`, `recordingsOf`, `approvedVersion`, `forStudent`
- **Internal:** `same`, `text`, `plain`, `RawConcept`, `named`, `toQuestion`, `toConcept`, `atomsOf`, `activitiesOf`, `MapRow`, `slug`
- **Uses:** `server/checker.ts`, `server/db/database.ts`, `shared/echomap.ts`, `shared/student.ts`
- **Used by:** `server/routes/student.ts`, `server/student/answers.ts`, `server/student/events.ts`

**Purpose.** Turns approved EchoMaps into the lessons students receive, leaving out teachers' notes, quotes and reviews.

**Important parts.**
- `conceptOf`: which concept a question tests. It is the only concept named in the question, else in the right answer, else in the explanation; otherwise the whole topic.
- `Library`: all current lessons and how their ideas build on each other. `ideasFor` lists what a lesson rests on, basics first, and cannot be trapped by a loop.
- `Libraries.current`: keeps lessons in memory and reads again only when something new is approved.
- `catalogueFor`: subjects, chapters and topics that have an approved lesson, plus how many are still being prepared.
- `approvedVersion`: finds an older approved version, because a student may be working from a saved copy.
- `forStudent`: runs a request as the student.

**Limitation.** Ideas are linked when names match exactly (ignoring case and punctuation). "Speed" and "Speed of a body" are not connected.

### 5.9 Routes: the addresses the server answers

Each file registers a group of endpoints. A route names its address, the Zod schemas for its input and output, and a handler. The full endpoint list with errors is in section 15 of [COMPLETE_PROJECT_DEVELOPMENT_REPORT.md](COMPLETE_PROJECT_DEVELOPMENT_REPORT.md#15-api-documentation).

#### echoshala-teacher-portal/server/routes/session.ts

[Open the file](echoshala-teacher-portal/server/routes/session.ts) · 55 lines · **Status:** Complete. Tested. Reset by real email: UNVERIFIED.

- **Exports:** `sessionRoutes`, `signOutRoute`
- **Uses:** `server/auth.ts`, `server/context.ts`, `server/db/database.ts`, `server/repositories/activity.ts`, `server/repositories/teachers.ts`, `server/routes/account.ts`, `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/app.ts`

**Purpose.** Teacher sign-in, sign-out, forgotten password and password reset. Sign-in also saves the language chosen on the sign-in page. The cookie is HttpOnly, `SameSite=strict` and, in production, HTTPS only. "Forgot password" answers the same whether or not the account exists. A reset ends every session.

#### echoshala-teacher-portal/server/routes/account.ts

[Open the file](echoshala-teacher-portal/server/routes/account.ts) · 132 lines · **Status:** Complete. Tested.

- **Exports:** `newPassword`, `accountRoutes`
- **Internal:** `password`, `profileSchema`, `requestSchema`, `fieldNames`, `changedKeys`, `requestsOf`
- **Uses:** `server/auth.ts`, `server/context.ts`, `server/db/database.ts`, `server/errors.ts`, `server/repositories/activity.ts`, `server/repositories/teachers.ts`, `shared/diff.ts`, `shared/portal.ts`
- **Packages:** `node:crypto`, `zod`
- **Used by:** `server/app.ts`, `server/routes/session.ts`

**Purpose.** The signed-in teacher's own account: profile and settings, activity, notifications, sessions, password, export and data requests.

**Logic worth knowing.** `profileSchema` leaves out email, access and status, so sending them changes nothing. `changedKeys` works out what changed for the log. Changing the password, exporting data and asking for deletion all require the current password.

**Limitation.** Data requests are stored and can be withdrawn, but no administrator screen exists to act on them.

#### echoshala-teacher-portal/server/routes/maps.ts

[Open the file](echoshala-teacher-portal/server/routes/maps.ts) · 205 lines · **Status:** Complete. Tested; AI paths with stand-in AI only.

- **Exports:** `publishedSchema`, `published`, `mapRoutes`
- **Internal:** `section`, `names`, `optional`, `emptyContent`, `detailSchema`, `lessonSchema`, `created`
- **Uses:** `server/ai/pipeline.ts`, `server/context.ts`, `server/data/samples.ts`, `server/db/database.ts`, `server/errors.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/maps.ts`, `server/repositories/activity.ts`, `server/repositories/maps.ts`, `server/repositories/review.ts`, `server/repositories/students.ts`, `shared/echomap.ts`, `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/app.ts`, `server/routes/studentApp.ts`

**Purpose.** The library, drafting, review and approval of EchoMaps.

**The central helper, `change`,** is used by every review action. Inside one transaction it locks the map, applies one rule from `maps.ts`, saves the version, records the edits, runs any follow-up, writes the log and notifies other teachers if the status changed. Then it returns the fresh details.

**Drafting.** With an AI, `POST /echomaps/generate` starts a job (202). Without one it accepts only a saved sample passage (201) and otherwise answers 503 with an explanation.

**Approval.** The status, the decision, the catalogue topic and the recording job are saved together, or none is.

#### echoshala-teacher-portal/server/routes/audio.ts

[Open the file](echoshala-teacher-portal/server/routes/audio.ts) · 28 lines · **Status:** Complete. Tested with stand-in speech.

- **Exports:** `audioRoutes`
- **Uses:** `server/context.ts`, `server/errors.ts`, `server/repositories/activity.ts`, `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/app.ts`

**Purpose.** The recording status of a lesson, making missing recordings, and delivering one audio file. Asking twice makes nothing twice. Without a speech service it answers 503.

#### echoshala-teacher-portal/server/routes/students.ts

[Open the file](echoshala-teacher-portal/server/routes/students.ts) · 140 lines · **Status:** Complete. Tested.

- **Exports:** `dashboardRoutes`, `studentRoutes`
- **Internal:** `LISTED`, `label`
- **Uses:** `server/context.ts`, `server/errors.ts`, `server/materials.ts`, `server/repositories/activity.ts`, `server/repositories/assignments.ts`, `server/repositories/learning.ts`, `server/repositories/maps.ts`, `server/repositories/questions.ts`, `server/repositories/students.ts`, `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/app.ts`

**Purpose.** The dashboard, the teacher's students, learning status, PINs and questions.

**Logic worth knowing.** All dashboard numbers are read in one *repeatable read* transaction, so they agree with each other. `materials` is filled only for students whose profile is Blind. A new PIN is returned once and never stored. Overriding a suggested status needs a reason. An open question must be answered before it can be resolved (409).

**Limitation.** There is no route to add a student. The comment says students sign up in the Student Portal, but no sign-up exists there either.

#### echoshala-teacher-portal/server/routes/assignments.ts

[Open the file](echoshala-teacher-portal/server/routes/assignments.ts) · 58 lines · **Status:** Complete for teachers; tested. The student half is NOT IMPLEMENTED.

- **Exports:** `assignmentRoutes`
- **Internal:** `changes`
- **Uses:** `server/context.ts`, `server/db/database.ts`, `server/errors.ts`, `server/repositories/activity.ts`, `server/repositories/assignments.ts`, `shared/portal.ts`
- **Packages:** `zod`
- **Used by:** `server/app.ts`

**Purpose.** List, create, change, close and reopen assignments, and read what was handed in. `check` makes sure the topics exist, the earlier topic is a different one, the date is real and every student belongs to the teacher. A student who has handed in work cannot be removed.

#### echoshala-teacher-portal/server/routes/student.ts

[Open the file](echoshala-teacher-portal/server/routes/student.ts) · 217 lines · **Status:** Complete. Tested; AI and speech with stand-ins only.

- **Exports:** `StudentOptions`, `studentPortalRoutes`
- **Internal:** `lang`, `preferencesSchema`, `meSchema`, `catalogueSchema`, `partSchema`, `askedSchema`, `progressSchema`, `twinSchema`, `QuestionRow`, `ASKED`, `toAsked`
- **Uses:** `server/ai/pipeline.ts`, `server/ai/provider.ts`, `server/context.ts`, `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `server/prefix.ts`, `server/repositories/activity.ts`, `server/repositories/review.ts`, `server/speech.ts`, `server/student/access.ts`, `server/student/answers.ts`, `server/student/events.ts`, `server/student/library.ts` and 2 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `fastify`, `node:crypto`, `zod`
- **Used by:** `server/app.ts`

**Purpose.** The whole API of the Student Portal, under `/api/v1/student`.

**How it is protected.** An `onRequest` hook identifies the student from the cookie. `own` runs queries in the student's database role. No route takes a student id from the request.

**Groups.** Sign-in; profile (`PATCH /me` merges only the settings that were sent); lessons in three parts and recordings; progress (`/sync`, `/events`, `/twin`); speaking (`/voice` passes sound on once and stores nothing); questions.

**Asking a question.** The device makes the id, so repeating a request after a lost connection adds nothing. The AI is asked **before** the transaction starts, so a slow AI never holds database locks.

#### echoshala-teacher-portal/server/routes/studentApp.ts

[Open the file](echoshala-teacher-portal/server/routes/studentApp.ts) · 39 lines · **Status:** Complete. Tested. Backend only: no portal uses it.

- **Exports:** `studentAppRoutes`
- **Internal:** `answer`, `recording`
- **Uses:** `server/context.ts`, `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `server/routes/maps.ts`
- **Packages:** `node:crypto`, `zod`
- **Used by:** `server/app.ts`

**Purpose.** Lets *another server* read approved lessons, recordings and replies with a secret key. The routes do not exist unless `STUDENT_APP_KEY` is set. It was built before the Student Portal had its own API, and is no longer needed by it. The key opens every student's replies, so it must never be placed in an app.

#### echoshala-teacher-portal/server/routes/demo.ts

[Open the file](echoshala-teacher-portal/server/routes/demo.ts) · 28 lines · **Status:** Complete, development only. Tested.

- **Exports:** `demoRoutes`
- **Internal:** `signedUp`
- **Uses:** `server/context.ts`, `server/data/registrations.ts`, `server/data/seed.ts`, `server/db/database.ts`, `server/errors.ts`, `server/repositories/activity.ts`, `server/repositories/students.ts`
- **Packages:** `zod`
- **Used by:** `server/app.ts`

**Purpose.** `POST /demo/signup` registers the next made-up student and notifies the teacher. It exists only on a local database with the demo sign-in switched on.

### 5.10 Server tests

The tests use Node's own test runner. They start the real app on a fresh copy of a filled in-memory PostgreSQL (PGlite) and send real requests to it. AI and speech are always stand-ins. **All 72 passed on 24 December 2026.**

#### echoshala-teacher-portal/server/testing.ts

[Open the file](echoshala-teacher-portal/server/testing.ts) · 77 lines · **Status:** Test helper, complete.

- **Exports:** `Method`, `start`, `map`, `ES`, `addSecondTeacher`, `latest`, `one`
- **Internal:** `filled`
- **Uses:** `server/app.ts`, `server/data/ids.ts`, `server/data/seed.ts`, `server/db/database.ts`, `server/db/migrate.ts`, `server/identity.ts`, `server/repositories/teachers.ts`, `shared/echomap.ts`, `shared/portal.ts`
- **Packages:** `node:assert/strict`, `node:crypto`, `node:test`
- **Used by:** `Student Portal: tests/student.test.ts`, `server/language.test.ts`, `server/portal.test.ts`, `server/student.test.ts`, `server/workflow.test.ts`

**Purpose.** `start(t, options)` builds a database copy and an app for one test and closes both afterwards. It returns `call` (as the demo teacher), `as` (another teacher), `student` (as a student) and helpers. The filled database is made once and copied, which keeps the tests fast.

#### echoshala-teacher-portal/server/portal.test.ts

[Open the file](echoshala-teacher-portal/server/portal.test.ts) · 493 lines · **Status:** Runs and passes.

- **Uses:** `server/ai/provider.ts`, `server/checker.ts`, `server/data/chapters.ts`, `server/data/ids.ts`, `server/data/registrations.ts`, `server/data/samples.ts`, `server/data/seed.ts`, `server/db/migrate.ts`, `server/repositories/students.ts`, `server/testing.ts`, `shared/echomap.ts`, `shared/portal.ts`, `shared/progress.ts`
- **Packages:** `node:assert/strict`, `node:test`
- **Used by:** no other file imports it

**Covers.** Sample lessons and their planted errors, the checker, sign-in, lockout and expiry, password reset, publishing rules, versions, database guards, editing conflicts, drafting with a stand-in AI, job limits and recovery, library search, dashboard, separation between teachers, settings, notifications, export and data requests.

#### echoshala-teacher-portal/server/workflow.test.ts

[Open the file](echoshala-teacher-portal/server/workflow.test.ts) · 291 lines · **Status:** Runs and passes.

- **Uses:** `server/ai/provider.ts`, `server/data/ids.ts`, `server/data/samples.ts`, `server/speech.ts`, `server/storage.ts`, `server/testing.ts`, `shared/diff.ts`, `shared/echomap.ts`, `shared/learning.ts`, `shared/lesson.ts`, `shared/portal.ts`
- **Packages:** `node:assert/strict`, `node:test`
- **Used by:** no other file imports it

**Covers.** The whole path from draft to recorded lesson, failed and retried recordings, the backup voice, repeated checks, permanent decision records, learning status, assignments, questions, request limits and the API description.

#### echoshala-teacher-portal/server/student.test.ts

[Open the file](echoshala-teacher-portal/server/student.test.ts) · 400 lines · **Status:** Runs and passes.

- **Uses:** `server/ai/provider.ts`, `server/app.ts`, `server/data/ids.ts`, `server/data/samples.ts`, `server/db/database.ts`, `server/speech.ts`, `server/testing.ts`, `shared/graph.ts`, `shared/student.ts`
- **Packages:** `node:assert/strict`, `node:crypto`, `node:test`
- **Used by:** no other file imports it

**Covers.** PIN sign-in and lockout, separation of the two sign-ins, approved-only lessons, versions, sync (repeated, late and out-of-order events), completion, Concept Rescue, separation between students, questions with and without AI, speech and recordings.

#### echoshala-teacher-portal/server/language.test.ts

[Open the file](echoshala-teacher-portal/server/language.test.ts) · 104 lines · **Status:** Runs and passes.

- **Uses:** `server/auth.ts`, `server/data/samples.ts`, `server/jobs.ts`, `server/testing.ts`, `shared/echomap.ts`, `src/i18n/en.ts`, `src/i18n/hi.ts`, `src/i18n/mr.ts`, `src/i18n/serverText.ts`
- **Packages:** `node:assert/strict`, `node:fs`, `node:test`
- **Used by:** no other file imports it

**Covers.** Hindi and Marathi have the same keys and slots as English, no English words are left in them, and every message the server can write has a translation. It reads the server's own source code to find those messages.

#### echoshala-teacher-portal/server/speech.test.ts

[Open the file](echoshala-teacher-portal/server/speech.test.ts) · 44 lines · **Status:** Runs and passes.

- **Uses:** `server/speech.ts`
- **Packages:** `node:assert/strict`, `node:test`
- **Used by:** no other file imports it

**Covers.** The exact requests sent to Sarvam (voice) and Bhashini, compared with their documentation. The services are not called.

#### echoshala-teacher-portal/server/supabase.test.ts

[Open the file](echoshala-teacher-portal/server/supabase.test.ts) · 65 lines · **Status:** Runs and passes.

- **Uses:** `server/identity.ts`
- **Packages:** `node:assert/strict`, `node:http`, `node:test`
- **Used by:** no other file imports it

**Covers.** The Supabase sign-in adapter against a small stand-in server: sign-in, wrong password, outage, limits and reset.

### 5.11 Database files

#### echoshala-teacher-portal/supabase/migrations/20261223120000_teacher_portal.sql

[Open the file](echoshala-teacher-portal/supabase/migrations/20261223120000_teacher_portal.sql) · 616 lines · **Status:** Complete. Applied to the hosted project on 23 December; applied in every test run.

**Purpose.** Creates 30 tables, two views, indexes, triggers and access rules. A *migration* is a dated, numbered change to the database.

**Beyond the tables.**
- *Triggers* (code the database runs by itself): `protect_closed_version` refuses any change to an approved or rejected version; `never_change` protects reports, edits and decisions; `protect_audit_log` protects the log; `touch_updated_at` keeps times right.
- *Partial unique indexes* enforce rules such as "one open version per EchoMap" and "one approval per version".
- *Row Level Security* on every table, with the role `portal_teacher` allowed only its own students.
- Supabase's browser roles lose all access, and a private `lesson-audio` bucket is created.

#### echoshala-teacher-portal/supabase/migrations/20261223200000_student_backend.sql

[Open the file](echoshala-teacher-portal/supabase/migrations/20261223200000_student_backend.sql) · 132 lines · **Status:** Complete. Applied to the hosted project on 23 December; applied in every test run.

**Purpose.** Adds the student side: `student_access`, `student_sessions`, `student_events`, a `preferences` column, topic, answer and "seen" columns on questions, and the role `portal_student`. That role sees approved versions and its own records only. The passage, flags, reviews and teachers' names are not granted to it at all.

**Rule for the future.** Never edit a migration that has been applied. Add a new file.

### 5.12 Teacher Portal configuration

#### echoshala-teacher-portal/package.json

[Open the file](echoshala-teacher-portal/package.json) · 61 lines · **Status:** Complete. One unused dependency.

**Purpose.** Names the project's packages and commands. Requires Node 22.18 or newer, the first version that runs TypeScript without extra flags.

**Commands.** `dev` runs the server and the page together; `build` checks types and builds the page; `start` runs in production; `test`, `lint`, `db:migrate`, `db:seed`, `docs:api`, `demo:signup`.

**Finding.** `recharts` is listed but imported nowhere. The graphs are hand-made SVG.

#### echoshala-teacher-portal/.env.example

[Open the file](echoshala-teacher-portal/.env.example) · 60 lines · **Status:** Complete, except `DATA_FOLDER`.

**Purpose.** Explains every setting. Copy it to `.env`, which Git ignores. Names are listed in section 22 of the report. Changing the four hosted settings switches the server between a local and a hosted database.

#### echoshala-teacher-portal/vite.config.ts

[Open the file](echoshala-teacher-portal/vite.config.ts) · 8 lines · **Status:** Complete.

- **Packages:** `@tailwindcss/vite`, `@vitejs/plugin-react`, `vite`
- **Used by:** no other file imports it

**Purpose.** Sets up Vite, the tool that runs and builds the page, with React and Tailwind. During development it passes `/api` to `127.0.0.1:8787`; without that line every request would fail.

#### echoshala-teacher-portal/tsconfig.json

[Open the file](echoshala-teacher-portal/tsconfig.json) · 7 lines · **Status:** Complete.

**Purpose.** Points to the two TypeScript set-ups below, because browser and server code have different built-in functions.

#### echoshala-teacher-portal/tsconfig.app.json

[Open the file](echoshala-teacher-portal/tsconfig.app.json) · 26 lines · **Status:** Complete.

**Purpose.** Type checking for `src/` and `shared/`: browser types, JSX, no unused variables. `erasableSyntaxOnly` forbids TypeScript features that Node cannot simply strip.

#### echoshala-teacher-portal/tsconfig.node.json

[Open the file](echoshala-teacher-portal/tsconfig.node.json) · 23 lines · **Status:** Complete.

**Purpose.** The same for `server/`, `shared/` and `vite.config.ts`, with Node types.

#### echoshala-teacher-portal/eslint.config.js

[Open the file](echoshala-teacher-portal/eslint.config.js) · 22 lines · **Status:** Complete. Lint passed on 24 December.

- **Packages:** `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint/config`, `globals`, `typescript-eslint`
- **Used by:** no other file imports it

**Purpose.** Rules for finding likely mistakes, including the rules of React hooks.

#### echoshala-teacher-portal/index.html

[Open the file](echoshala-teacher-portal/index.html) · 21 lines · **Status:** Complete.

**Purpose.** The single HTML page. A small script sets the light or dark theme before anything is drawn, so the wrong one never flashes. React then fills `#root`.

#### echoshala-teacher-portal/.gitignore

[Open the file](echoshala-teacher-portal/.gitignore) · 30 lines · **Status:** Complete.

**Purpose.** Keeps `node_modules`, `dist`, `.env` and the local database `server/.data` out of Git.

## 6. The Teacher Portal pages: `echoshala-teacher-portal/src/`

A React app in which teachers draft, check and approve lessons and follow their students. The beginner terms are explained in [section 2](#2-beginners-glossary). Behaviour was read from the code. No page-level automated tests exist; the last browser check was on 23 December 2026.

### 6.1 Start

#### echoshala-teacher-portal/src/main.tsx

[Open the file](echoshala-teacher-portal/src/main.tsx) · 15 lines · **Status:** Complete.

- **Uses:** `src/App.tsx`, `src/index.css`, `src/lib/formMessages.ts`
- **Packages:** `@fontsource/poppins/400.css`, `@fontsource/poppins/500.css`, `@fontsource/poppins/600.css`, `react`, `react-dom/client`
- **Used by:** no other file imports it

**Purpose.** The entry point. Loads the Poppins font and styles, installs translated form messages, and draws `App`.

#### echoshala-teacher-portal/src/App.tsx

[Open the file](echoshala-teacher-portal/src/App.tsx) · 121 lines · **Status:** Complete.

- **Exports:** `App`
- **Internal:** `router`
- **Uses:** `shared/portal.ts`, `src/components/layout/AppShell.tsx`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/theme.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`, `src/lib/api.ts`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/LoginPage.tsx` and 8 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/main.tsx`

**Purpose.** Loads the settings and the signed-in teacher, decides what to show, and lists the pages.

**How it works.**
1. `start` requests `/config` and `/auth/me` together. A 401 from `/auth/me` simply means "not signed in".
2. Effects apply the teacher's text size, motion, readability, spacing, language and theme to the whole page.
3. A `session-ended` event, sent by `lib/api.ts` on any other 401, returns the visitor to the sign-in page.
4. `notify` shows one short message in a `role="status"` area, which screen readers announce. It disappears after 6 seconds unless the teacher chose to keep messages.

**What is drawn.** `/reset-password` → reset page. An error → message with "Try again". No teacher → sign-in page. Otherwise → the pages inside `SessionContext`.

**Routes.** `/`, `/echomaps`, `/echomaps/new`, `/echomaps/:id`, `/students`, `/students/:id`, `/assignments`, `/questions`, `/profile`, `/settings/general`, `/settings/privacy`; `/settings` leads to General, anything else to `/`.

**API.** `GET /config`, `GET /auth/me`.

### 6.2 Shared logic: `lib/`, `hooks/`, `i18n/`

#### echoshala-teacher-portal/src/lib/api.ts

[Open the file](echoshala-teacher-portal/src/lib/api.ts) · 35 lines · **Status:** Complete.

- **Exports:** `ApiError`, `api`, `messageOf`
- **Internal:** `send`
- **Uses:** `src/i18n/en.ts`
- **Used by:** `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/LanguageSelect.tsx`, `src/components/layout/Notifications.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx` and 8 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The only file that calls the server. `api.get`, `api.post` and `api.patch` add `/api/v1`, send and read JSON, and turn every failure into an `ApiError` with a status and a sentence. Status 0 means the server could not be reached. The sign-in cookie is added by the browser itself.

#### echoshala-teacher-portal/src/lib/formMessages.ts

[Open the file](echoshala-teacher-portal/src/lib/formMessages.ts) · 31 lines · **Status:** Complete.

- **Exports:** `translateFormMessages`
- **Internal:** `Control`, `isControl`, `problem`
- **Uses:** `src/hooks/language.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`
- **Used by:** `src/main.tsx`

**Purpose.** Replaces the browser's own "Please fill in this field" with the portal's sentence in the chosen language. It listens for the `invalid` event on the whole document, so individual forms need no extra code.

#### echoshala-teacher-portal/src/hooks/session.ts

[Open the file](echoshala-teacher-portal/src/hooks/session.ts) · 23 lines · **Status:** Complete.

- **Exports:** `Config`, `Session`, `SessionContext`, `useSession`
- **Uses:** `shared/portal.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/echomap/Previews.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/LanguageSelect.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/StudentDialog.tsx` and 10 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** `SessionContext` and `useSession()`. A *context* makes a value available to every component below it without passing it down by hand. It carries `teacher`, `config`, `setTeacher` and `notify`.

#### echoshala-teacher-portal/src/hooks/useResource.ts

[Open the file](echoshala-teacher-portal/src/hooks/useResource.ts) · 24 lines · **Status:** Complete.

- **Exports:** `useResource`
- **Uses:** `src/lib/api.ts`
- **Packages:** `react`
- **Used by:** `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/ChangeList.tsx`, `src/components/layout/Notifications.tsx`, `src/components/settings/ActivityList.tsx`, `src/components/students/LearningPanel.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx` and 4 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The standard way to load data: `const { data, error, reload, setData } = useResource('/path')`. Data stays on screen while it reloads. If the address changes, an answer to the old address is ignored, which avoids a *race condition* (a slow old reply overwriting a new one).

#### echoshala-teacher-portal/src/hooks/useLive.ts

[Open the file](echoshala-teacher-portal/src/hooks/useLive.ts) · 14 lines · **Status:** Complete.

- **Exports:** `useLive`
- **Packages:** `react`
- **Used by:** `src/components/layout/Notifications.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/StudentPage.tsx`, `src/pages/StudentsPage.tsx`

**Purpose.** Calls `reload` every 15 seconds while the page is visible, and when the teacher returns to the tab. This *polling* is how new student activity appears. Used by the dashboard, students, student, assignments and notifications, but **not by the Questions page**.

#### echoshala-teacher-portal/src/hooks/language.ts

[Open the file](echoshala-teacher-portal/src/hooks/language.ts) · 66 lines · **Status:** Complete. Dictionaries are tested.

- **Exports:** `currentLanguage`, `setLanguage`, `useLanguage`, `useWords`, `useServerWords`, `useDates`
- **Internal:** `STORAGE`, `listeners`, `remembered`, `subscribe`, `formatter`, `dates`
- **Uses:** `shared/portal.ts`, `src/i18n/serverText.ts`, `src/i18n/translate.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/echomap/MapList.tsx`, `src/components/echomap/Previews.tsx`, `src/components/echomap/ReportPanel.tsx` and 33 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** One interface language for the whole page, remembered on the device. `useWords()` returns `t(key, vars)`; `useServerWords()` translates sentences written by the server; `useDates()` formats dates.

#### echoshala-teacher-portal/src/hooks/theme.ts

[Open the file](echoshala-teacher-portal/src/hooks/theme.ts) · 26 lines · **Status:** Complete.

- **Exports:** `useSystemDark`, `isDark`, `showTheme`
- **Internal:** `query`, `subscribe`
- **Uses:** `shared/portal.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`, `src/components/layout/ThemeToggle.tsx`

**Purpose.** Light, dark or "same as device". `showTheme` sets `data-theme` on the page and remembers it, so that `index.html` can apply it before the next page is drawn.

#### echoshala-teacher-portal/src/i18n/en.ts

[Open the file](echoshala-teacher-portal/src/i18n/en.ts) · 1009 lines · **Status:** Complete, but six groups of sentences are out of date.

- **Used by:** `server/language.test.ts`, `src/App.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/fields.ts`, `src/components/layout/AppShell.tsx`, `src/hooks/session.ts`, `src/i18n/hi.ts`, `src/i18n/mr.ts` and 9 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** Every English interface sentence, under a key such as `review.approve`. English defines the keys; the type check fails if Hindi or Marathi lacks one. `{name}` is a slot, `one||many` chooses by number, and `<a>…</a>` marks the words of a link.

**Out-of-date sentences** still say the Student Portal is not connected: `students.demo`, `work.demo`, `questions.demo`, `notify.studentsHint`, `notify.questionsHint` and `privacy.studentsNote`. `materials.noAudio` says the lesson builder is a later step. `privacy.not2` promises that student questions are not sent to AI (see the [gap analysis](FRONTEND_BACKEND_GAP_ANALYSIS.md#5-problems-that-need-a-decision)).

#### echoshala-teacher-portal/src/i18n/hi.ts

[Open the file](echoshala-teacher-portal/src/i18n/hi.ts) · 991 lines · **Status:** Complete keys. Translation quality: UNVERIFIED by a fluent teacher.

- **Exports:** `hi`
- **Uses:** `src/i18n/en.ts`
- **Used by:** `server/language.test.ts`, `src/i18n/translate.ts`

**Purpose.** The Hindi sentences, with the same keys as English and the same out-of-date statements.

#### echoshala-teacher-portal/src/i18n/mr.ts

[Open the file](echoshala-teacher-portal/src/i18n/mr.ts) · 991 lines · **Status:** Complete keys. Translation quality: UNVERIFIED by a fluent teacher.

- **Exports:** `mr`
- **Uses:** `src/i18n/en.ts`
- **Used by:** `server/language.test.ts`, `src/i18n/translate.ts`

**Purpose.** The Marathi sentences, with the same keys as English and the same out-of-date statements.

#### echoshala-teacher-portal/src/i18n/translate.ts

[Open the file](echoshala-teacher-portal/src/i18n/translate.ts) · 22 lines · **Status:** Complete. Tested.

- **Exports:** `Vars`, `Translate`, `translate`
- **Internal:** `words`
- **Uses:** `shared/portal.ts`, `src/i18n/en.ts`, `src/i18n/hi.ts`, `src/i18n/mr.ts`
- **Used by:** `src/App.tsx`, `src/components/echomap/ChangeList.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/i18n/serverText.ts`, `src/lib/formMessages.ts`, `src/pages/ReviewPage.tsx`

**Purpose.** `translate(language, key, vars)` looks a sentence up and fills in its slots. Nothing is machine-translated while the page runs.

#### echoshala-teacher-portal/src/i18n/serverText.ts

[Open the file](echoshala-teacher-portal/src/i18n/serverText.ts) · 60 lines · **Status:** Complete. Tested against every message the server can write.

- **Exports:** `Scope`, `findTranslation`, `serverText`
- **Internal:** `vocabulary`, `keys`, `terms`, `Pattern`, `literal`, `patterns`
- **Uses:** `shared/portal.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`
- **Used by:** `server/language.test.ts`, `src/hooks/language.ts`

**Purpose.** The server writes plain English. This turns each English pattern into a *regular expression* (a text-matching rule), finds the matching key and returns the translation with names and numbers carried over.

**Consequence.** Changing an English server message without changing `en.ts` breaks its translation; a test catches this.

### 6.3 Frame of the portal: `components/layout/`

#### echoshala-teacher-portal/src/components/layout/AppShell.tsx

[Open the file](echoshala-teacher-portal/src/components/layout/AppShell.tsx) · 98 lines · **Status:** Complete.

- **Exports:** `AppShell`
- **Internal:** `NavItem`, `links`, `settingsLinks`, `Navigation`
- **Uses:** `src/components/layout/LanguageSelect.tsx`, `src/components/layout/Notifications.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/ui/Logo.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/i18n/en.ts`, `src/lib/api.ts`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**The teacher sees** a sidebar on large screens, a menu button on small ones, and a header with language, theme, notifications and their name. The current page appears in `<Outlet />`. A "skip" link jumps past the menu. Signing out calls `POST /auth/logout`.

#### echoshala-teacher-portal/src/components/layout/LanguageSelect.tsx

[Open the file](echoshala-teacher-portal/src/components/layout/LanguageSelect.tsx) · 26 lines · **Status:** Complete.

- **Exports:** `LanguageSelect`
- **Uses:** `shared/portal.ts`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/lib/api.ts`
- **Used by:** `src/components/layout/AppShell.tsx`, `src/pages/GeneralSettingsPage.tsx`

**Purpose.** The language menu. It changes the page at once, then saves with `PATCH /me`. If saving fails, the page keeps the language and says it was not saved. **Prop:** an optional `id` when a visible label exists.

#### echoshala-teacher-portal/src/components/layout/ThemeToggle.tsx

[Open the file](echoshala-teacher-portal/src/components/layout/ThemeToggle.tsx) · 27 lines · **Status:** Complete.

- **Exports:** `ThemeToggle`
- **Uses:** `shared/portal.ts`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/theme.ts`, `src/lib/api.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/components/layout/AppShell.tsx`

**Purpose.** The sun or moon button. Changes the theme at once and saves it with `PATCH /me`.

#### echoshala-teacher-portal/src/components/layout/Notifications.tsx

[Open the file](echoshala-teacher-portal/src/components/layout/Notifications.tsx) · 47 lines · **Status:** Complete.

- **Exports:** `Notifications`
- **Uses:** `shared/portal.ts`, `src/components/ui/Rich.tsx`, `src/hooks/language.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/components/layout/AppShell.tsx`

**Purpose.** The bell with the number of unread messages and a pop-up list. Loads `GET /notifications`, refreshes every 15 seconds, and marks all as read with `POST /notifications/read`. Each message links to its page.

### 6.4 EchoMap components: `components/echomap/`

#### echoshala-teacher-portal/src/components/echomap/fields.ts

[Open the file](echoshala-teacher-portal/src/components/echomap/fields.ts) · 129 lines · **Status:** Complete.

- **Exports:** `Item`, `FieldSpec`, `ListSpec`, `SECTION_LISTS`, `read`, `write`, `newItem`
- **Internal:** `s`, `source`, `words`, `emptyWords`, `relationships`
- **Uses:** `shared/echomap.ts`, `src/i18n/en.ts`
- **Used by:** `src/components/echomap/ChangeList.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/SectionPanel.tsx`

**Purpose.** Describes, as data, how each part of an EchoMap is shown and edited: label, kind of input, language and nested lists. **The editor and the viewer are both generated from this file**, so a teacher never sees raw JSON and a new field is added in one place. `read` and `write` reach a value by a path such as `text.mr.short`; `write` returns a changed copy and leaves the original alone. `newItem` makes an empty item.

#### echoshala-teacher-portal/src/components/echomap/ItemEditor.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/ItemEditor.tsx) · 121 lines · **Status:** Complete.

- **Exports:** `ItemEditor`
- **Internal:** `Change`, `FieldInput`, `TableEditor`, `OptionsEditor`
- **Uses:** `src/components/echomap/fields.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/i18n/en.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/components/echomap/SectionPanel.tsx`

**Purpose.** The form for one item, built from its description. It calls *itself* for nested lists, such as the parts of a diagram. `TableEditor` adds and removes rows and columns; `OptionsEditor` keeps the right answer pointing at the same option when another is removed. **Props:** `spec`, `item`, `onChange`. It saves nothing itself.

#### echoshala-teacher-portal/src/components/echomap/ItemView.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/ItemView.tsx) · 68 lines · **Status:** Complete.

- **Exports:** `ItemView`
- **Internal:** `skip`
- **Uses:** `shared/echomap.ts`, `src/components/echomap/Previews.tsx`, `src/components/echomap/fields.ts`, `src/hooks/language.ts`, `src/i18n/en.ts`
- **Used by:** `src/components/echomap/SectionPanel.tsx`

**Purpose.** The reading view of one item, hiding empty fields and marking the right answer. **Props:** `spec`, `item`.

#### echoshala-teacher-portal/src/components/echomap/SectionPanel.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/SectionPanel.tsx) · 84 lines · **Status:** Complete.

- **Exports:** `SectionPanel`
- **Internal:** `FlagRow`
- **Uses:** `shared/echomap.ts`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/fields.ts`, `src/components/ui/Button.tsx`, `src/hooks/language.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/pages/ReviewPage.tsx`

**Purpose.** All items of the open section, with their flags, an edit button, a remove button and the supporting quote. **State:** which item is being edited. **Props** pass changes up to `ReviewPage`: `onChange`, `onToggleFlag`, `onShowSource`. Flags are locked while there are unsaved edits.

#### echoshala-teacher-portal/src/components/echomap/Previews.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/Previews.tsx) · 76 lines · **Status:** Complete.

- **Exports:** `DiagramPreview`, `GraphPreview`
- **Internal:** `PAD`, `ticks`
- **Uses:** `shared/echomap.ts`, `src/hooks/language.ts`, `src/hooks/session.ts`
- **Used by:** `src/components/echomap/ItemView.tsx`

**Purpose.** `DiagramPreview` draws labelled boxes at the touch regions. `GraphPreview` draws a line or bar graph as SVG. If the teacher chose "describe visuals", words or a table appear instead. **Limitation.** Graphs with negative values are not drawn; a sentence says so.

#### echoshala-teacher-portal/src/components/echomap/ReportPanel.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/ReportPanel.tsx) · 40 lines · **Status:** Complete.

- **Exports:** `ReportPanel`
- **Internal:** `looks`
- **Uses:** `shared/echomap.ts`, `src/components/ui/Button.tsx`, `src/hooks/language.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/pages/ReviewPage.tsx`

**Purpose.** The latest check: 12 results, who made it, whether an AI took part, and "Check again". It says plainly that a report does not prove a lesson is right. **Props:** `report`, `closed`, `busy`, `onCheck`.

#### echoshala-teacher-portal/src/components/echomap/DecisionDialogs.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/DecisionDialogs.tsx) · 88 lines · **Status:** Complete.

- **Exports:** `RejectDialog`, `ApproveDialog`, `ChangesDialog`
- **Internal:** `Submit`, `useSubmit`
- **Uses:** `shared/echomap.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/i18n/en.ts`
- **Packages:** `react`
- **Used by:** `src/pages/ReviewPage.tsx`

**Purpose.** Three windows: `ApproveDialog`, `RejectDialog` (a reason is required) and `ChangesDialog` (a comment for each chosen section). `useSubmit` handles waiting and errors for all three. The page passes `onSubmit`, which returns an error sentence or `null`.

#### echoshala-teacher-portal/src/components/echomap/ChangeList.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/ChangeList.tsx) · 88 lines · **Status:** Complete.

- **Exports:** `EditsDialog`, `CompareDialog`
- **Internal:** `labelOf`, `show`, `Change`
- **Uses:** `shared/diff.ts`, `shared/echomap.ts`, `src/components/echomap/fields.ts`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/hooks/useResource.ts`, `src/i18n/translate.ts`
- **Packages:** `react`
- **Used by:** `src/pages/ReviewPage.tsx`

**Purpose.** `EditsDialog` lists recorded edits from `GET /echomaps/:id/edits` (the newest 100). `CompareDialog` compares two versions on the page with the shared `diffContent`. `labelOf` turns a stored path into the label seen in the editor.

#### echoshala-teacher-portal/src/components/echomap/LessonPreview.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/LessonPreview.tsx) · 31 lines · **Status:** Complete.

- **Exports:** `LessonPreview`
- **Uses:** `shared/echomap.ts`, `shared/lesson.ts`, `shared/portal.ts`, `src/components/ui/Dialog.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`
- **Packages:** `react`
- **Used by:** `src/pages/ReviewPage.tsx`

**Purpose.** Shows the script of the lesson in a chosen language, using the same `compileLesson` as the recordings. It is text, not the student player.

#### echoshala-teacher-portal/src/components/echomap/AudioPanel.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/AudioPanel.tsx) · 66 lines · **Status:** Coded and connected. UNVERIFIED with a real speech service.

- **Exports:** `AudioPanel`
- **Uses:** `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
- **Packages:** `react`
- **Used by:** `src/pages/ReviewPage.tsx`

**Purpose.** The state of a lesson's recordings, a button to make missing ones and a player for each. **API:** `GET /audio/:id`, `POST /audio/:id/generate`, `GET /audio/files/:id`. It asks again every 3 seconds while recordings are being made. Without a speech service it explains that lessons are text only.

#### echoshala-teacher-portal/src/components/echomap/MapList.tsx

[Open the file](echoshala-teacher-portal/src/components/echomap/MapList.tsx) · 22 lines · **Status:** Complete.

- **Exports:** `MapList`
- **Uses:** `shared/portal.ts`, `src/components/ui/Badge.tsx`, `src/hooks/language.ts`
- **Packages:** `react-router-dom`
- **Used by:** `src/pages/DashboardPage.tsx`

**Purpose.** A short linked list of EchoMaps for the dashboard, with status, date and open flags.

### 6.5 Student components: `components/students/`

#### echoshala-teacher-portal/src/components/students/StudentTable.tsx

[Open the file](echoshala-teacher-portal/src/components/students/StudentTable.tsx) · 33 lines · **Status:** Complete.

- **Exports:** `StudentTable`
- **Uses:** `shared/portal.ts`, `src/components/ui/AvatarStack.tsx`, `src/hooks/language.ts`
- **Packages:** `react-router-dom`
- **Used by:** `src/pages/DashboardPage.tsx`, `src/pages/StudentsPage.tsx`

**Purpose.** The table of names, current chapter and percent done, with topics that need basics. Used on the dashboard and the Students page.

#### echoshala-teacher-portal/src/components/students/ClassProgress.tsx

[Open the file](echoshala-teacher-portal/src/components/students/ClassProgress.tsx) · 35 lines · **Status:** Complete.

- **Exports:** `ClassProgress`
- **Internal:** `RADIUS`, `GAP`
- **Uses:** `shared/portal.ts`, `shared/progress.ts`, `src/hooks/language.ts`
- **Used by:** `src/pages/StudentsPage.tsx`

**Purpose.** A ring showing the class's average progress in their current chapters, drawn as SVG with a text description. The number comes from the shared `classProgress`.

#### echoshala-teacher-portal/src/components/students/LearningPanel.tsx

[Open the file](echoshala-teacher-portal/src/components/students/LearningPanel.tsx) · 150 lines · **Status:** Complete.

- **Exports:** `LearningPanel`
- **Internal:** `looks`, `StatusDialog`
- **Uses:** `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/pages/StudentPage.tsx`

**Purpose.** What a student's answers show: recent results, gaps, repeated mistakes, topics with a suggested status and the reason, finished chapters, assignments, history and rescues. The teacher can agree or choose another status in `StatusDialog`; a different choice needs a reason. **API:** `GET /teacher/students/:id/progress`, `POST /teacher/students/:id/status`, `GET /teacher/assignments?student=`.

**Limitation.** This panel does not refresh by itself, although the page around it does.

#### echoshala-teacher-portal/src/components/students/MaterialsPanel.tsx

[Open the file](echoshala-teacher-portal/src/components/students/MaterialsPanel.tsx) · 39 lines · **Status:** Partial: the recording line is fixed text.

- **Exports:** `MaterialsPanel`
- **Uses:** `shared/portal.ts`, `src/hooks/language.ts`
- **Packages:** `lucide-react`, `react-router-dom`
- **Used by:** `src/pages/StudentPage.tsx`

**Purpose.** For a blind student, which approved lessons can be used without sight, and what is missing. **Fault.** The line about recordings always says "not available yet", even when recordings are ready.

#### echoshala-teacher-portal/src/components/students/PinDialog.tsx

[Open the file](echoshala-teacher-portal/src/components/students/PinDialog.tsx) · 39 lines · **Status:** Complete. Worked on the hosted database on 23 December.

- **Exports:** `PinDialog`
- **Uses:** `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/lib/api.ts`
- **Packages:** `react`
- **Used by:** `src/pages/StudentPage.tsx`

**Purpose.** Makes a new Student Portal PIN with `POST /teacher/students/:id/pin` and shows it once.

#### echoshala-teacher-portal/src/components/students/StudentDialog.tsx

[Open the file](echoshala-teacher-portal/src/components/students/StudentDialog.tsx) · 60 lines · **Status:** Complete.

- **Exports:** `StudentDialog`
- **Uses:** `shared/portal.ts`, `src/components/settings/Choice.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/lib/api.ts`
- **Packages:** `react`
- **Used by:** `src/pages/StudentPage.tsx`

**Purpose.** Edits a student's name, class, language and accessibility profile with `PATCH /teacher/students/:id`. It cannot add a student.

#### echoshala-teacher-portal/src/components/students/AccessibilityBadge.tsx

[Open the file](echoshala-teacher-portal/src/components/students/AccessibilityBadge.tsx) · 21 lines · **Status:** Complete.

- **Exports:** `AccessibilityBadge`
- **Internal:** `looks`
- **Uses:** `shared/portal.ts`, `src/hooks/language.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/pages/StudentPage.tsx`

**Purpose.** A label with icon and words for Blind, Non-blind or Not specified.

### 6.6 Settings components: `components/settings/`

#### echoshala-teacher-portal/src/components/settings/Cards.tsx

[Open the file](echoshala-teacher-portal/src/components/settings/Cards.tsx) · 74 lines · **Status:** Complete.

- **Exports:** `Card`, `Facts`, `EditCard`, `Check`
- **Internal:** `Body`
- **Uses:** `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/lib/api.ts`
- **Packages:** `react`
- **Used by:** `src/pages/GeneralSettingsPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/StudentPage.tsx`

**Purpose.** `Card` (a titled box), `Facts` (label and value rows), `Check` (a checkbox with a hint) and `EditCard`, a form that sends only the changed fields with `PATCH /me` and offers Save and Cancel.

#### echoshala-teacher-portal/src/components/settings/Choice.tsx

[Open the file](echoshala-teacher-portal/src/components/settings/Choice.tsx) · 11 lines · **Status:** Complete.

- **Exports:** `Choice`
- **Uses:** `shared/portal.ts`, `src/components/ui/Field.tsx`
- **Used by:** `src/components/students/StudentDialog.tsx`, `src/pages/GeneralSettingsPage.tsx`

**Purpose.** A labelled drop-down list with typed options.

#### echoshala-teacher-portal/src/components/settings/SettingsTabs.tsx

[Open the file](echoshala-teacher-portal/src/components/settings/SettingsTabs.tsx) · 30 lines · **Status:** Complete.

- **Exports:** `SettingsSection`, `SettingsTabs`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/pages/GeneralSettingsPage.tsx`, `src/pages/PrivacySettingsPage.tsx`

**Purpose.** The menu beside the settings. The open section is kept in the address (`?section=`). Hidden sections stay loaded, so unsaved edits survive a change of section.

#### echoshala-teacher-portal/src/components/settings/ActivityList.tsx

[Open the file](echoshala-teacher-portal/src/components/settings/ActivityList.tsx) · 26 lines · **Status:** Complete.

- **Exports:** `ActivityList`
- **Uses:** `shared/portal.ts`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/hooks/useResource.ts`
- **Used by:** `src/pages/GeneralSettingsPage.tsx`, `src/pages/PrivacySettingsPage.tsx`

**Purpose.** What the server recorded for this account, from `GET /me/activity`, optionally only certain kinds.

### 6.7 Basic building blocks: `components/ui/`

#### echoshala-teacher-portal/src/components/ui/Button.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/Button.tsx) · 8 lines · **Status:** Complete.

- **Exports:** `Button`
- **Internal:** `Props`
- **Uses:** `src/components/ui/buttonStyles.ts`
- **Packages:** `react`
- **Used by:** `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ReportPanel.tsx`, `src/components/echomap/SectionPanel.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/components/ui/Feedback.tsx` and 7 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The standard button. `variant` chooses its look. The default type is `button`, so it never sends a form by accident.

#### echoshala-teacher-portal/src/components/ui/buttonStyles.ts

[Open the file](echoshala-teacher-portal/src/components/ui/buttonStyles.ts) · 7 lines · **Status:** Complete.

- **Exports:** `buttonStyles`
- **Internal:** `base`
- **Used by:** `src/components/ui/Button.tsx`, `src/pages/LibraryPage.tsx`

**Purpose.** The button looks as class names, so that a link can look like a button.

#### echoshala-teacher-portal/src/components/ui/FlowButton.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/FlowButton.tsx) · 28 lines · **Status:** Complete. An interpretation of a described design.

- **Exports:** `FlowButton`
- **Internal:** `Props`, `shell`, `arrow`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/pages/DashboardPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/ResetPasswordPage.tsx`

**Purpose.** The large main button with a sliding arrow. With `to` it is a link, otherwise a button.

#### echoshala-teacher-portal/src/components/ui/Dialog.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/Dialog.tsx) · 24 lines · **Status:** Complete.

- **Exports:** `Dialog`
- **Uses:** `src/hooks/language.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ReviewPage.tsx`

**Purpose.** A window based on the browser's own `<dialog>`, which keeps the keyboard inside and closes with Escape.

#### echoshala-teacher-portal/src/components/ui/Field.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/Field.tsx) · 13 lines · **Status:** Complete.

- **Exports:** `Field`
- **Packages:** `react`
- **Used by:** `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/settings/Choice.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/StudentDialog.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx` and 6 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** Connects a label and a hint to an input, so that screen readers read them together.

#### echoshala-teacher-portal/src/components/ui/Feedback.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/Feedback.tsx) · 35 lines · **Status:** Complete.

- **Exports:** `ErrorNote`, `Loading`, `SampleNote`, `Empty`
- **Uses:** `src/components/ui/Button.tsx`, `src/hooks/language.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/settings/ActivityList.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/pages/AssignmentsPage.tsx` and 10 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** `ErrorNote` (translated, with "Try again"), `Loading`, `Empty`, and `SampleNote`, which marks demonstration data.

#### echoshala-teacher-portal/src/components/ui/PageHeader.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/PageHeader.tsx) · 24 lines · **Status:** Complete.

- **Exports:** `PageHeader`
- **Uses:** `src/hooks/language.ts`
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentPage.tsx` and 1 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The page title, introduction and main buttons. It sets the browser tab's title and moves the focus to the heading on a new page, so a screen reader starts there.

#### echoshala-teacher-portal/src/components/ui/Badge.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/Badge.tsx) · 22 lines · **Status:** Complete.

- **Exports:** `Badge`
- **Internal:** `looks`
- **Uses:** `shared/echomap.ts`, `src/hooks/language.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/components/echomap/MapList.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/ReviewPage.tsx`

**Purpose.** An EchoMap's status with colour, icon and words, never colour alone.

#### echoshala-teacher-portal/src/components/ui/AvatarStack.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/AvatarStack.tsx) · 29 lines · **Status:** Complete, interim design.

- **Exports:** `Avatar`, `AvatarStack`
- **Internal:** `tones`
- **Uses:** `shared/portal.ts`, `src/hooks/language.ts`
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/components/students/StudentTable.tsx`, `src/pages/StudentsPage.tsx`

**Purpose.** Overlapping student circles that spread out on hover. A comment says it is an interim version because the original component's source was not supplied. **Limitation.** It can show a picture from `avatarUrl`, but nothing lets anyone upload one.

#### echoshala-teacher-portal/src/components/ui/Logo.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/Logo.tsx) · 14 lines · **Status:** Complete.

- **Exports:** `Logo`
- **Uses:** `src/assets/echoshala-logo.jpeg`
- **Used by:** `src/components/layout/AppShell.tsx`, `src/pages/LoginPage.tsx`, `src/pages/ResetPasswordPage.tsx`

**Purpose.** Shows the original logo and hides its wide white margin with a frame.

#### echoshala-teacher-portal/src/components/ui/Rich.tsx

[Open the file](echoshala-teacher-portal/src/components/ui/Rich.tsx) · 7 lines · **Status:** Complete.

- **Exports:** `Rich`
- **Packages:** `react`
- **Used by:** `src/components/layout/Notifications.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/QuestionsPage.tsx`

**Purpose.** Places a link inside a translated sentence, wherever that language puts those words.

### 6.8 Pages: `pages/`

#### echoshala-teacher-portal/src/pages/LoginPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/LoginPage.tsx) · 81 lines · **Status:** Complete.

- **Exports:** `LoginPage`
- **Uses:** `shared/portal.ts`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/Logo.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/lib/api.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/App.tsx`

**The teacher sees** language, email, password with a show button, a "forgot password" link and, on a local demo server only, a button that fills in the demonstration account. **API:** `POST /auth/login`, then `App` shows the portal.

#### echoshala-teacher-portal/src/pages/ResetPasswordPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/ResetPasswordPage.tsx) · 59 lines · **Status:** Coded and connected. UNVERIFIED with a real email.

- **Exports:** `ResetPasswordPage`
- **Internal:** `takeToken`, `token`
- **Uses:** `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/Logo.tsx`, `src/hooks/language.ts`, `src/lib/api.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`

**Purpose.** Asks for a reset link, or takes a new password when opened from one. The one-time token comes after `#` in the address, is never sent to a server that way, and is removed from the address bar at once. **API:** `POST /auth/password/forgot`, `POST /auth/password/reset`.

#### echoshala-teacher-portal/src/pages/DashboardPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/DashboardPage.tsx) · 97 lines · **Status:** Complete. One note is out of date.

- **Exports:** `DashboardPage`
- **Uses:** `shared/echomap.ts`, `shared/portal.ts`, `src/components/echomap/MapList.tsx`, `src/components/students/StudentTable.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/Rich.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`
- **Packages:** `react-router-dom`
- **Used by:** `src/App.tsx`

**The teacher sees** EchoMap counts by status (each a link to a filtered list), totals, up to five students, recent and approved maps, and activity. The main button continues the most recent open map. **API:** `GET /teacher/dashboard`, every 15 seconds.

#### echoshala-teacher-portal/src/pages/LibraryPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/LibraryPage.tsx) · 115 lines · **Status:** Complete.

- **Exports:** `LibraryPage`
- **Internal:** `SORTS`, `FILTERS`, `Results`
- **Uses:** `shared/echomap.ts`, `shared/portal.ts`, `src/components/ui/Badge.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/buttonStyles.ts`, `src/hooks/language.ts`, `src/hooks/useResource.ts`, `src/i18n/en.ts`
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** Search, filter, sort and page through EchoMaps. Filters are kept in the address, so a view can be linked and survives "back". The search waits 200 milliseconds after the last key; this is called *debouncing*. **API:** `GET /echomaps`, `GET /echomaps/filters`.

#### echoshala-teacher-portal/src/pages/NewMapPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/NewMapPage.tsx) · 141 lines · **Status:** Complete with samples. UNVERIFIED with a real AI.

- **Exports:** `NewMapPage`
- **Internal:** `Sample`, `blank`, `PASSAGE_MAX`
- **Uses:** `shared/echomap.ts`, `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**The teacher** fills in the textbook reference, chooses languages (English always), and pastes a passage of 40 to 12,000 characters or opens a `.txt` file. Sample buttons fill everything in.

**How it works.** `submit` sends `POST /echomaps/generate`. In sample mode the finished map's id comes back at once. With an AI a job id comes back, and the page asks `GET /jobs/:id` every 2.5 seconds. Leaving the page does not stop the job.

**Limitations.** No PDF or photo upload. Without an AI key, only the exact sample passages are accepted. There is no button for a blank map, although the server supports one.

#### echoshala-teacher-portal/src/pages/ReviewPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/ReviewPage.tsx) · 245 lines · **Status:** Complete. AI redrafting UNVERIFIED with a real AI.

- **Exports:** `ReviewPage`
- **Internal:** `Detail`, `locate`, `Workspace`
- **Uses:** `shared/echomap.ts`, `shared/portal.ts`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/echomap/ReportPanel.tsx`, `src/components/echomap/SectionPanel.tsx`, `src/components/ui/Badge.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts` and 5 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** The most important teacher page: checking and approving one EchoMap. The passage is on one side and the seven sections on the other.

**State.** `draft` holds unsaved edits (`null` means none), `section` the open section, `quote` the sentence to highlight, `dialog` the open window.

**Steps for a teacher.** 1. Read a section; press a quote to highlight it in the passage (`locate` ignores differences in spacing and capitals). 2. Edit and save the draft. 3. Correct or dismiss each flag. 4. Mark the section verified; the next one opens. 5. When all seven are verified, approve.

**Central function.** `act(path, body, message)` sends one action, replaces the page's data with the server's answer, and returns an error sentence or `null`.

**Conditions.** A section with open flags cannot be verified. Approve stays disabled until every section is verified. The server checks both rules again. Leaving with unsaved edits asks first (`useBlocker`, and `beforeunload` for closing the tab).

**API.** `GET` and `PATCH /echomaps/:id`; `POST` to `review`, `flag`, `submit`, `request-revision`, `verify`, `redraft`, `reject`, `approve`.

#### echoshala-teacher-portal/src/pages/StudentsPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/StudentsPage.tsx) · 42 lines · **Status:** Complete. One note is out of date.

- **Exports:** `StudentsPage`
- **Uses:** `shared/portal.ts`, `src/components/students/ClassProgress.tsx`, `src/components/students/StudentTable.tsx`, `src/components/ui/AvatarStack.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`

**Purpose.** The teacher's students, with search and class filter done on the page, and the progress ring. **API:** `GET /teacher/students`, every 15 seconds.

#### echoshala-teacher-portal/src/pages/StudentPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/StudentPage.tsx) · 82 lines · **Status:** Complete. One note is out of date.

- **Exports:** `StudentPage`
- **Uses:** `shared/portal.ts`, `src/components/settings/Cards.tsx`, `src/components/students/AccessibilityBadge.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/MaterialsPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** One student: current chapter, finished lessons, learning panel, profile and, for blind students, materials. Buttons open the edit and PIN windows. **API:** `GET /teacher/students/:id`.

#### echoshala-teacher-portal/src/pages/AssignmentsPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/AssignmentsPage.tsx) · 145 lines · **Status:** Complete for the teacher. Students never receive the work.

- **Exports:** `AssignmentsPage`
- **Internal:** `AssignmentDialog`, `WorkDialog`
- **Uses:** `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`, `src/i18n/en.ts`, `src/lib/api.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`

**Purpose.** Create, edit, close and reopen assignments, and read what was handed in. `AssignmentDialog` is the form, `WorkDialog` lists submissions. **API:** `GET` and `POST /teacher/assignments`, `PATCH /teacher/assignments/:id`, `GET …/submissions`, plus students and catalogue.

**Limitation.** The Student Portal shows no assignments and no route accepts an answer. Submissions on screen are demonstration data. Voice answers show a sentence saying they cannot be played.

#### echoshala-teacher-portal/src/pages/QuestionsPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/QuestionsPage.tsx) · 105 lines · **Status:** Complete, but it does not refresh by itself.

- **Exports:** `QuestionsPage`
- **Internal:** `AnswerForm`, `NONE`
- **Uses:** `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/Rich.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** The queue of student questions: search, topic filter, Open/Answered/Resolved. `AnswerForm` sends a reply or resolves an answered question. The student reads the reply in My Learning Twin. **API:** `GET /teacher/questions`, `POST …/reply`, `POST …/resolve`. **Fault.** The note at the bottom still says answers will reach students later; they already do.

#### echoshala-teacher-portal/src/pages/ProfilePage.tsx

[Open the file](echoshala-teacher-portal/src/pages/ProfilePage.tsx) · 23 lines · **Status:** Complete.

- **Exports:** `ProfilePage`
- **Uses:** `src/components/settings/Cards.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`
- **Used by:** `src/App.tsx`

**Purpose.** A read-only summary of the teacher's details, taken from the session. Editing is in General Settings.

#### echoshala-teacher-portal/src/pages/GeneralSettingsPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/GeneralSettingsPage.tsx) · 118 lines · **Status:** Complete. Two hints are out of date.

- **Exports:** `GeneralSettingsPage`
- **Internal:** `pick`, `asSettings`, `asProfile`, `categories`
- **Uses:** `shared/portal.ts`, `src/components/layout/LanguageSelect.tsx`, `src/components/settings/ActivityList.tsx`, `src/components/settings/Cards.tsx`, `src/components/settings/Choice.tsx`, `src/components/settings/SettingsTabs.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/i18n/en.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/App.tsx`

**Purpose.** Six sections: account and language, professional details, teaching preferences, display and accessibility, notifications, activity. `pick` selects the fields each card edits. Saved with `PATCH /me`. Security notifications cannot be switched off.

#### echoshala-teacher-portal/src/pages/PrivacySettingsPage.tsx

[Open the file](echoshala-teacher-portal/src/pages/PrivacySettingsPage.tsx) · 235 lines · **Status:** Complete, except two statements that must be corrected.

- **Exports:** `PrivacySettingsPage`
- **Internal:** `PrivacyData`, `Update`, `List`, `useAction`, `PasswordForm`, `Sessions`, `ConfirmDialog`, `Requests`
- **Uses:** `shared/portal.ts`, `src/components/settings/ActivityList.tsx`, `src/components/settings/Cards.tsx`, `src/components/settings/SettingsTabs.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/i18n/en.ts`, `src/lib/api.ts`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** Who sees what, what is sent to an AI, data export, correction and deletion requests, password and sessions. Export downloads a JSON file made in the browser. **API:** `GET /me/privacy`, `POST /me/password`, `/me/sessions/end-others`, `/me/export`, `/me/requests`, `/me/requests/:id/withdraw`.

**Must be corrected before an AI key is set.** The page says student questions are not sent to an AI. Once a key exists, they are.

#### echoshala-teacher-portal/src/index.css

[Open the file](echoshala-teacher-portal/src/index.css) · 112 lines · **Status:** Complete.

- **Used by:** `src/main.tsx`

**Purpose.** The design system: brand navy and cyan, light and dark colours as variables, text sizes, reduced motion, readability, spacing, and the reusable `field` and `panel` styles. Tailwind turns the variables into class names such as `bg-brand`.

## 7. The Student Portal: `echoshala-student-portal/`

A separate React app for blind and low-vision students. It speaks its screens, works from a phone, and keeps working without the internet.

**Beginner terms.** A *component* is a function that returns a piece of screen. *Props* are the values handed to it. *State* is what it remembers; changing state redraws it. A *hook* is a function starting with `use` that gives a component an ability, such as state or a subscription. An *effect* (`useEffect`) runs after drawing, for work such as starting a sound. A *store* is state kept outside any component so that many can share it.

### 7.1 Start and shared state

#### echoshala-student-portal/src/main.tsx

[Open the file](echoshala-student-portal/src/main.tsx) · 11 lines · **Status:** Complete.

- **Uses:** `src/App.tsx`, `src/index.css`
- **Packages:** `@fontsource/poppins/400.css`, `@fontsource/poppins/500.css`, `@fontsource/poppins/600.css`, `react`, `react-dom/client`
- **Used by:** no other file imports it

**Purpose.** The entry point. It loads the Poppins font and styles and draws `App`. In the built version only, it registers `/sw.js`, which lets the app open offline.

#### echoshala-student-portal/src/App.tsx

[Open the file](echoshala-student-portal/src/App.tsx) · 83 lines · **Status:** Complete. Start and routes were checked in a browser on 23 December, not in this audit.

- **Exports:** `App`
- **Internal:** `Gate`, `openStudent`, `Waiting`, `router`, `darkQuery`, `watchDark`, `Announcer`
- **Uses:** `src/audio/index.ts`, `src/components/layout/AppShell.tsx`, `src/components/ui/Button.tsx`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`, `src/services/downloads.ts` and 6 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/main.tsx`

**Purpose.** Decides what a visitor sees, and starts the background work.

**Parts.**
- `Gate`: signed out shows the sign-in page at any address; signed in with record and catalogue ready shows the app; otherwise loading or an error with "Try again".
- `openStudent`: opens the saved catalogue, questions and record. On a device this student has never used, it waits for their earlier work to arrive before showing anything.
- Effects: apply language, text size, animation and theme to the page; install tap guidance; open downloads; start syncing.
- `Announcer`: the only *live region*, an invisible area whose changes a screen reader reads aloud.

**Routes.** `/`, `/learn`, `/learn/:subjectId`, `/learn/:subjectId/:chapterId`, `/lesson/:id`, `/rescue`, `/rescue/check/:topicId`, `/rescue/:conceptId`, `/twin`, `/offline`, `/settings`. Anything else goes to `/`.

#### echoshala-student-portal/src/shared.ts

[Open the file](echoshala-student-portal/src/shared.ts) · 3 lines · **Status:** Complete.

- **Uses:** `Teacher Portal: shared/graph.ts`, `Teacher Portal: shared/student.ts`
- **Used by:** `src/components/AskPanel.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/ui/bits.tsx`, `src/content/adapt.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/explore/GraphExplorer.tsx`, `src/learning/insights.ts` and 15 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** Re-exports `shared/student.ts` and `shared/graph.ts` from the Teacher Portal's folder. This one file ties the two projects together: **the Student Portal cannot be built without the Teacher Portal's folder beside it.**

#### echoshala-student-portal/src/state/createStore.ts

[Open the file](echoshala-student-portal/src/state/createStore.ts) · 21 lines · **Status:** Complete.

- **Exports:** `Store`, `createStore`, `useStore`
- **Packages:** `react`
- **Used by:** `src/App.tsx`, `src/audio/index.ts`, `src/components/layout/AssistBar.tsx`, `src/content/catalogue.ts`, `src/learning/record.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/SettingsPage.tsx`, `src/services/config.ts`, `src/services/downloads.ts` and 5 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** A very small store in 21 lines: `get`, `set`, `subscribe`. `useStore` connects it to React with `useSyncExternalStore`. It replaces a library such as Redux.

#### echoshala-student-portal/src/state/settings.ts

[Open the file](echoshala-student-portal/src/state/settings.ts) · 47 lines · **Status:** Complete.

- **Exports:** `Mode`, `Settings`, `DEFAULTS`, `RATES`, `settingsStore`, `useSettings`, `changeSettings`, `sharedSettings`, `sessionStore`, `expiredStore`
- **Internal:** `load`, `save`, `KEY`, `SHARED`, `SESSION`, `saved`
- **Uses:** `src/content/types.ts`, `src/shared.ts`, `src/state/createStore.ts`
- **Used by:** `src/App.tsx`, `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/useCommandRunner.ts`, `src/explore/DiagramExplorer.tsx`, `src/i18n/index.ts` and 11 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The student's settings and who is signed in. `settingsStore` is saved in `localStorage` (default language Marathi). `sharedSettings` picks the settings that follow the student to another device; chosen voices and the microphone notice stay on this one. `sessionStore` remembers who is signed in, so saved lessons open offline; the real session is the cookie. `expiredStore` lets the sign-in page explain that a session ended.

### 7.2 Services: server, storage, sync

#### echoshala-student-portal/src/services/api.ts

[Open the file](echoshala-student-portal/src/services/api.ts) · 52 lines · **Status:** Complete. Tested against the real server code.

- **Exports:** `ErrorCode`, `ApiError`, `whenSignedOut`, `api`, `audioUrl`, `messageOf`, `isNetwork`
- **Internal:** `BASE`, `send`, `json`, `messages`
- **Uses:** `src/content/types.ts`
- **Used by:** `src/components/AskPanel.tsx`, `src/pages/LoginPage.tsx`, `src/services/config.ts`, `src/services/downloads.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/services/recordings.ts`, `src/services/sync.ts`, `src/voice/recognition.ts` and 1 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The only file that calls the server. `api.get`, `post`, `patch`, `hear` (sends a recording) and `file` (fetches one). Every call goes to `/api/v1/student` with a 60-second limit. Failures become an `ApiError` with a code; `messageOf` turns the code into a sentence in three languages. A `signed_out` answer ends the session on the device.

#### echoshala-student-portal/src/services/config.ts

[Open the file](echoshala-student-portal/src/services/config.ts) · 10 lines · **Status:** Complete. `getConfig` is exported but used nowhere.

- **Exports:** `Config`, `useConfig`, `getConfig`, `loadConfig`
- **Internal:** `store`
- **Uses:** `src/services/api.ts`, `src/state/createStore.ts`
- **Used by:** `src/components/AskPanel.tsx`, `src/components/layout/AssistBar.tsx`, `src/pages/LoginPage.tsx`, `src/services/sync.ts`

**Purpose.** Asks the server whether its speech service is set up and which demonstration students exist (none on a hosted server).

#### echoshala-student-portal/src/services/idb.ts

[Open the file](echoshala-student-portal/src/services/idb.ts) · 34 lines · **Status:** Complete. Not covered by an automated test (Node has no IndexedDB).

- **Exports:** `idb`
- **Internal:** `STORES`, `StoreName`, `open`, `run`, `under`
- **Used by:** `src/learning/record.ts`, `src/services/downloads.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/services/recordings.ts`

**Purpose.** A thin layer over *IndexedDB*, the browser's built-in database. Stores: `parts` (lessons and recordings), `downloads`, `progress` (confirmed record), `outbox` (work not sent yet) and `cache` (catalogue, questions, unfinished downloads).

#### echoshala-student-portal/src/services/lessons.ts

[Open the file](echoshala-student-portal/src/services/lessons.ts) · 36 lines · **Status:** Complete. Tested.

- **Exports:** `NotAvailableOffline`, `fetchPart`, `loadLesson`
- **Internal:** `join`, `savedLesson`
- **Uses:** `src/content/adapt.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/services/api.ts`, `src/services/idb.ts`, `src/shared.ts`
- **Used by:** `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`, `src/services/downloads.ts`, `tests/student.test.ts`

**Purpose.** `loadLesson(id)` returns the saved copy if it is the newest approved version, otherwise the server's. Without internet an older saved copy still opens; with none it throws `NotAvailableOffline`. If a teacher approves a new version while the three parts are arriving, the versions do not match and it asks once more.

#### echoshala-student-portal/src/services/library.ts

[Open the file](echoshala-student-portal/src/services/library.ts) · 30 lines · **Status:** Complete. Tested.

- **Exports:** `useLibrary`, `openCatalogue`, `refreshCatalogue`
- **Internal:** `store`, `show`
- **Uses:** `src/content/catalogue.ts`, `src/content/types.ts`, `src/services/api.ts`, `src/services/idb.ts`, `src/shared.ts`, `src/state/createStore.ts`
- **Used by:** `src/App.tsx`, `src/services/sync.ts`, `tests/student.test.ts`

**Purpose.** Shows the saved catalogue at once, then the server's. `useLibrary` tells `Gate` whether anything can be shown.

#### echoshala-student-portal/src/services/downloads.ts

[Open the file](echoshala-student-portal/src/services/downloads.ts) · 72 lines · **Status:** Written and checked in a browser on 23 December; no automated test.

- **Exports:** `Download`, `stepsOf`, `useDownloads`, `isOutdated`, `openDownloads`, `download`, `pauseDownload`, `removeDownload`
- **Internal:** `store`, `save`
- **Uses:** `src/content/catalogue.ts`, `src/learning/record.ts`, `src/services/api.ts`, `src/services/idb.ts`, `src/services/lessons.ts`, `src/services/recordings.ts`, `src/shared.ts`, `src/state/createStore.ts`, `src/state/settings.ts`
- **Used by:** `src/App.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/OfflinePage.tsx`

**Purpose.** Saves a lesson for offline use. `download` fetches the three parts, then the recordings in the student's language, and records progress after each step so it can pause and resume. A new version is collected separately (`new/<id>`), so the old copy stays usable until everything has arrived. `isOutdated` tells the page that a newer version was approved.

#### echoshala-student-portal/src/services/recordings.ts

[Open the file](echoshala-student-portal/src/services/recordings.ts) · 12 lines · **Status:** Written; UNVERIFIED with real recordings.

- **Exports:** `Recording`, `recordingKey`, `openRecording`
- **Uses:** `src/services/api.ts`, `src/services/idb.ts`
- **Used by:** `src/audio/engine.ts`, `src/audio/manager.ts`, `src/services/downloads.ts`

**Purpose.** `openRecording` returns the saved sound if there is one, otherwise the server address. `close` frees the memory afterwards.

#### echoshala-student-portal/src/services/questions.ts

[Open the file](echoshala-student-portal/src/services/questions.ts) · 23 lines · **Status:** Complete. Tested in part.

- **Exports:** `useQuestions`, `openQuestions`, `closeQuestions`, `refreshQuestions`, `ask`, `sendToTeacher`, `markSeen`
- **Internal:** `store`, `keep`, `change`
- **Uses:** `src/services/api.ts`, `src/services/idb.ts`, `src/shared.ts`, `src/state/createStore.ts`, `src/state/settings.ts`
- **Used by:** `src/App.tsx`, `src/components/AskPanel.tsx`, `src/components/TeacherPanel.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/TwinPage.tsx`, `src/services/sync.ts`

**Purpose.** The student's questions and replies, saved on the device so replies can be read offline. `ask`, `sendToTeacher`, `markSeen`, `refreshQuestions` (the newest 50). Asking needs the internet.

#### echoshala-student-portal/src/services/sync.ts

[Open the file](echoshala-student-portal/src/services/sync.ts) · 96 lines · **Status:** Complete. Tested (offline work, a lost answer, a second device).

- **Exports:** `SyncState`, `useSync`, `sync`, `refresh`, `installSync`, `signIn`, `signOut`
- **Internal:** `store`, `read`, `write`, `device`, `UNSAVED`, `LEAVING`, `exchange`, `soon`
- **Uses:** `src/learning/record.ts`, `src/services/api.ts`, `src/services/config.ts`, `src/services/ids.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/shared.ts`, `src/state/createStore.ts`, `src/state/settings.ts`
- **Used by:** `src/App.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/SettingsPage.tsx`, `tests/student.test.ts`

**Purpose.** Sends what the student did and fetches what other devices did.

**How `exchange` works.** 1. Send changed settings. 2. Send waiting events in groups of 200. 3. Ask for events after the last one seen, until there are no more. It is safe to repeat, because each event has its own id and the server saves each once.

**When it runs.** 1.5 seconds after new work, every 60 seconds while the page is visible, and when the internet returns. If a sync is already running, another follows it.

`signIn` merges saved settings with what was just chosen. `signOut` works offline too: the server is told later.

**Limitation.** Work refused by the server is dropped and counted. The Offline page shows the number, but not which work it was.

#### echoshala-student-portal/src/services/online.ts

[Open the file](echoshala-student-portal/src/services/online.ts) · 3 lines · **Status:** Complete.

- **Exports:** `useOnline`
- **Internal:** `subscribe`
- **Packages:** `react`
- **Used by:** `src/components/AskPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/AssistBar.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/OfflinePage.tsx`

**Purpose.** `useOnline()` tells a component whether the browser believes it is connected.

#### echoshala-student-portal/src/services/haptics.ts

[Open the file](echoshala-student-portal/src/services/haptics.ts) · 5 lines · **Status:** Written; UNVERIFIED on a phone.

- **Exports:** `canVibrate`, `vibrate`
- **Internal:** `patterns`
- **Uses:** `src/state/settings.ts`
- **Used by:** `src/components/Quiz.tsx`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`

**Purpose.** `vibrate('short' | 'double' | 'long' | 'done')`, if the device can and the student allows it. Everything it signals is also spoken and shown.

#### echoshala-student-portal/src/services/ids.ts

[Open the file](echoshala-student-portal/src/services/ids.ts) · 8 lines · **Status:** Complete.

- **Exports:** `newId`
- **Used by:** `src/components/AskPanel.tsx`, `src/learning/record.ts`, `src/services/sync.ts`

**Purpose.** `newId()` makes a random UUID. The browser's own `crypto.randomUUID` is missing on plain `http` addresses, such as a phone opening a computer over Wi-Fi.

### 7.3 Learning logic

#### echoshala-student-portal/src/learning/record.ts

[Open the file](echoshala-student-portal/src/learning/record.ts) · 118 lines · **Status:** Complete. Tested.

- **Exports:** `useMaybeRecord`, `useRecord`, `getRecord`, `usePending`, `getPending`, `onPending`, `openRecord`, `closeRecord`, `forgetRecord`, `cursorNow`, `unsent`, `settle`, `confirm`, `learn`
- **Internal:** `Confirmed`, `Waiting`, `store`, `pending`, `quietly`, `show`, `add`, `about`, `progressOf`
- **Uses:** `src/content/types.ts`, `src/services/idb.ts`, `src/services/ids.ts`, `src/shared.ts`, `src/state/createStore.ts`
- **Used by:** `src/App.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/layout/useCommandRunner.ts`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/pages/DashboardPage.tsx` and 9 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The student's learning record on this device. **What the student sees = what the server has confirmed + what still waits to be sent.**

**How it works.** `learn.answer(…)`, `learn.heard(…)` and the others each create one event. `add` stores it in the outbox, applies it to the record at once and tells the sync. An event leaves the waiting list only when it *comes back* from the server (`confirm`), so nothing is lost or counted twice. `settle` drops refused events. `openRecord` and `closeRecord` switch between students.

`learn` avoids needless events: a section already heard is not reported again.

#### echoshala-student-portal/src/learning/insights.ts

[Open the file](echoshala-student-portal/src/learning/insights.ts) · 61 lines · **Status:** Complete. Tested in part.

- **Exports:** `Recommendation`, `tested`, `Insight`, `gaps`, `strengths`, `improvements`, `missingFor`, `overall`, `subjectPercent`, `averageOf`, `lastLesson`, `recommend`, `formatUse`
- **Internal:** `collect`, `average`
- **Uses:** `src/content/catalogue.ts`, `src/content/types.ts`, `src/shared.ts`
- **Used by:** `src/components/Quiz.tsx`, `src/components/layout/useCommandRunner.ts`, `src/learning/milestones.ts`, `src/learning/summary.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/RescuePages.tsx`, `src/pages/TwinPage.tsx`, `tests/student.test.ts`

**Purpose.** Turns answers into `gaps`, `strengths`, `improvements` and next steps. `missingFor` finds the earlier ideas behind a difficulty, leaving out ones already known. `recommend` lists rescue, revise, continue and next, each with its reason. `formatUse` names a favourite format only after 8 uses and a 40% share. No AI is involved.

#### echoshala-student-portal/src/learning/milestones.ts

[Open the file](echoshala-student-portal/src/learning/milestones.ts) · 19 lines · **Status:** Complete; no test.

- **Exports:** `milestones`
- **Uses:** `src/content/catalogue.ts`, `src/content/types.ts`, `src/learning/insights.ts`, `src/shared.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/pages/DashboardPage.tsx`, `src/pages/TwinPage.tsx`

**Purpose.** Achievements worked out from the record: finished lessons, the first graph heard, improvement, a solved difficulty, ten right answers.

#### echoshala-student-portal/src/learning/summary.ts

[Open the file](echoshala-student-portal/src/learning/summary.ts) · 23 lines · **Status:** Complete; no test.

- **Exports:** `progressSummary`
- **Uses:** `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/shared.ts`
- **Used by:** `src/components/layout/useCommandRunner.ts`, `src/pages/DashboardPage.tsx`, `src/pages/TwinPage.tsx`

**Purpose.** The short spoken summary of progress, used on the dashboard, the Twin page and by the command "read my progress".

#### echoshala-student-portal/src/learning/spokenMath.ts

[Open the file](echoshala-student-portal/src/learning/spokenMath.ts) · 36 lines · **Status:** Complete. Tested.

- **Exports:** `canSpeakMath`, `speakMath`
- **Internal:** `Words`, `words`, `units`, `fractions`, `TOKENS`
- **Uses:** `src/content/types.ts`
- **Used by:** `src/content/adapt.ts`, `tests/core.test.ts`

**Purpose.** Reads a formula aloud by fixed rules in three languages: `a^2` becomes "a squared". `canSpeakMath` returns false for signs it does not know, and the teacher's approved English wording is used instead.

#### echoshala-student-portal/src/learning/chemistry.ts

[Open the file](echoshala-student-portal/src/learning/chemistry.ts) · 34 lines · **Status:** Complete. Tested. Duplicates server logic.

- **Exports:** `Atoms`, `countFormula`, `countSide`, `balance`
- **Used by:** `src/content/adapt.ts`, `src/explore/EquationExplorer.tsx`, `tests/core.test.ts`

**Purpose.** Counts atoms and checks balance while a student tries coefficients. The same algorithm exists as `countAtoms` in the server's `checker.ts`; moving one copy to `shared/` would remove the risk of them drifting apart.

### 7.4 Content

#### echoshala-student-portal/src/content/types.ts

[Open the file](echoshala-student-portal/src/content/types.ts) · 51 lines · **Status:** Complete.

- **Exports:** `LANGUAGES`, `L`, `E`, `langOf`, `LessonRef`, `Topic`, `Chapter`, `Subject`, `Concept`, `Detail`, `Recordings`, `Section`, `ArtKey`, `DiagramPart`, `Diagram`, `Graph`, `EquationSymbol`, `Formula`, `ChemicalEquation`, `DataTable`, `Activity`, `Question`, `Idea`, `Lesson`
- **Uses:** `src/shared.ts`
- **Used by:** `src/audio/engine.ts`, `src/audio/index.ts`, `src/audio/manager.ts`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/AssistBar.tsx` and 33 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The shapes the screens work with, plus small helpers: `L(en, mr, hi)` makes a text in three languages, `E(s)` marks approved text that exists in English only, and `langOf(s)` finds English text so that a screen reader switches voice.

#### echoshala-student-portal/src/content/adapt.ts

[Open the file](echoshala-student-portal/src/content/adapt.ts) · 72 lines · **Status:** Complete. Tested with every sample lesson.

- **Exports:** `parseChemical`, `toActivities`, `toLesson`
- **Internal:** `drawings`, `trimmed`, `toDiagram`, `calcOf`, `toEquation`, `toQuestion`, `toIdea`
- **Uses:** `src/content/types.ts`, `src/learning/chemistry.ts`, `src/learning/spokenMath.ts`, `src/shared.ts`
- **Used by:** `src/services/lessons.ts`, `tests/student.test.ts`

**Purpose.** `toLesson` turns the server's approved lesson into screen models. It rearranges approved words and never adds facts.

**Logic worth knowing.** A picture is used only for the hand pump and the heart, and only if every approved part has a matching shape; any other diagram appears as labelled boxes. `parseChemical` reads an equation exactly or not at all. `calcOf` recognises formulas such as `v = d / t`, so the student can try numbers.

#### echoshala-student-portal/src/content/catalogue.ts

[Open the file](echoshala-student-portal/src/content/catalogue.ts) · 24 lines · **Status:** Complete. Tested.

- **Exports:** `Catalogue`, `useCatalogue`, `getCatalogue`, `setCatalogue`, `topicById`, `chapterById`, `subjectById`, `conceptById`, `topicsIn`, `chaptersIn`, `topicsOfSubject`
- **Internal:** `store`
- **Uses:** `src/content/titles.ts`, `src/content/types.ts`, `src/shared.ts`, `src/state/createStore.ts`
- **Used by:** `src/learning/insights.ts`, `src/learning/milestones.ts`, `src/learning/summary.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/TwinPage.tsx`, `src/services/downloads.ts` and 3 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** Holds subjects, chapters, topics and concepts, with look-up functions such as `topicById` and `chaptersIn`.

#### echoshala-student-portal/src/content/titles.ts

[Open the file](echoshala-student-portal/src/content/titles.ts) · 13 lines · **Status:** Partial by design: a fixed list of 16 names.

- **Exports:** `titleOf`
- **Internal:** `known`, `byName`
- **Uses:** `src/content/types.ts`
- **Used by:** `src/content/catalogue.ts`

**Purpose.** Marathi and Hindi names for known subjects, chapters and topics, because the server stores these names in English only. **A new topic a teacher adds appears in English** in every language.

### 7.5 Sound

#### echoshala-student-portal/src/audio/manager.ts

[Open the file](echoshala-student-portal/src/audio/manager.ts) · 138 lines · **Status:** Complete. Tested.

- **Exports:** `Chunk`, `Channel`, `Job`, `Engine`, `AudioState`, `Preferences`, `textOf`, `AudioManager`
- **Internal:** `IDLE`, `words`
- **Uses:** `src/content/types.ts`, `src/services/recordings.ts`
- **Used by:** `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/Player.tsx`, `src/explore/GraphExplorer.tsx`, `tests/core.test.ts`

**Purpose.** The class `AudioManager` is the one place that makes sound, so two sounds can never overlap.

**Channels.** *guidance* (the app helping) never interrupts a lesson; *feedback* gives results; *explain* and *lesson* are what the student asked to hear.

**Methods.** `play`, `pause`, `resume` (restarts the sentence, because phones cannot pause speech reliably), `stop`, `repeat`, `interject` (speaks a control's name and sets the lesson aside), `unlock` (plays what the browser blocked before the first tap), `setListening`, `leavePage`.

**With a screen reader,** help and results are handed to the live region instead of being spoken, so the student never hears two voices.

#### echoshala-student-portal/src/audio/engine.ts

[Open the file](echoshala-student-portal/src/audio/engine.ts) · 105 lines · **Status:** Checked in a browser on 23 December; UNVERIFIED on a phone.

- **Exports:** `voicesFor`, `findVoice`, `onVoicesChange`, `browserEngine`
- **Internal:** `synth`, `code`, `speak`, `playRecording`, `tone`
- **Uses:** `src/audio/manager.ts`, `src/audio/sentences.ts`, `src/content/types.ts`, `src/services/recordings.ts`, `src/state/settings.ts`
- **Used by:** `src/audio/index.ts`, `src/pages/OfflinePage.tsx`, `src/pages/SettingsPage.tsx`

**Purpose.** Makes the sound: a recording if there is one, otherwise the device's voice, and tones for graphs. If a recording fails to play, the device's voice reads the same words. A Hindi voice reads Marathi if the device has no Marathi voice. It contains workarounds for known faults in Chrome and on phones.

#### echoshala-student-portal/src/audio/index.ts

[Open the file](echoshala-student-portal/src/audio/index.ts) · 23 lines · **Status:** Complete.

- **Exports:** `announcement`, `audio`, `useAudio`, `speech`, `say`
- **Internal:** `announce`
- **Uses:** `src/audio/engine.ts`, `src/audio/manager.ts`, `src/audio/sentences.ts`, `src/content/types.ts`, `src/state/createStore.ts`, `src/state/settings.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/useCommandRunner.ts`, `src/explore/DiagramExplorer.tsx` and 13 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** Creates the single `audio` object and the usual helpers `say` and `speech`. Its comment mentions "AppRoot", a name that no longer exists; the live region is in `App.tsx`.

#### echoshala-student-portal/src/audio/sentences.ts

[Open the file](echoshala-student-portal/src/audio/sentences.ts) · 2 lines · **Status:** Complete. Tested.

- **Exports:** `sentences`
- **Used by:** `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/Player.tsx`, `tests/core.test.ts`

**Purpose.** Splits text into sentences without breaking decimals such as 2.5.

### 7.6 Voice and touch guidance

#### echoshala-student-portal/src/voice/commands.ts

[Open the file](echoshala-student-portal/src/voice/commands.ts) · 44 lines · **Status:** Complete. Tested with 24 phrases.

- **Exports:** `Command`, `parseCommand`
- **Internal:** `phrases`, `ordered`, `DIGITS`
- **Used by:** `src/components/layout/useCommandRunner.ts`, `src/voice/guide.ts`, `tests/core.test.ts`

**Purpose.** `parseCommand('Open Science.')` returns `science`. It searches a list of phrases in three languages, longest first. No AI. Unknown sentences return `null`.

#### echoshala-student-portal/src/voice/guide.ts

[Open the file](echoshala-student-portal/src/voice/guide.ts) · 52 lines · **Status:** Complete.

- **Exports:** `Commands`, `getGuide`, `greetNextPage`, `speakPage`, `usePage`, `useGuideLayer`
- **Internal:** `Layer`, `Page`, `layers`
- **Uses:** `src/audio/index.ts`, `src/state/settings.ts`, `src/voice/commands.ts`
- **Packages:** `react`
- **Used by:** `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/useCommandRunner.ts`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/pages/DashboardPage.tsx` and 7 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** What the assistant knows about the current screen. `usePage` gives each page a title, an introduction, a list of actions and the meaning of commands there, and speaks the introduction when the page opens. `useGuideLayer` lets a part of the page, such as a quiz, add its own actions and catch spoken answers.

#### echoshala-student-portal/src/voice/recognition.ts

[Open the file](echoshala-student-portal/src/voice/recognition.ts) · 71 lines · **Status:** Browser path checked by hand; service path UNVERIFIED.

- **Exports:** `Ear`, `earFor`, `HearResult`, `listen`, `finishListening`, `stopListening`
- **Internal:** `Recognition`, `w`, `Maker`, `Listening`, `recognise`, `LONGEST`, `record`
- **Uses:** `src/content/types.ts`, `src/services/api.ts`
- **Used by:** `src/components/AskPanel.tsx`, `src/components/layout/AssistBar.tsx`

**Purpose.** Listening. If the server has a speech service, it records up to 25 seconds and sends the sound; otherwise it uses the browser's own recognition. Neither is stored by EchoShala.

#### echoshala-student-portal/src/voice/dictation.ts

[Open the file](echoshala-student-portal/src/voice/dictation.ts) · 9 lines · **Status:** Complete.

- **Exports:** `dictation`, `dictate`, `takeReceiver`
- **Internal:** `Receiver`
- **Uses:** `src/state/createStore.ts`
- **Used by:** `src/components/AskPanel.tsx`, `src/components/layout/AssistBar.tsx`

**Purpose.** Lets a page ask for the next spoken sentence as text, for example to fill in a question, while the bar at the bottom keeps sole control of the microphone.

#### echoshala-student-portal/src/voice/tapGuide.ts

[Open the file](echoshala-student-portal/src/voice/tapGuide.ts) · 79 lines · **Status:** Checked in a browser; UNVERIFIED with a real student.

- **Exports:** `describe`, `installTapGuide`
- **Internal:** `CONTROLS`, `READABLE`, `isField`, `seen`
- **Uses:** `src/audio/index.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/state/settings.ts`
- **Used by:** `src/App.tsx`

**Purpose.** "Speak to me" mode: the first tap says what a control is, the second uses it. It listens to clicks before the page does and stops the first one. Bar buttons marked `data-direct` always act at once. It does nothing in screen-reader or visual mode.

#### echoshala-student-portal/src/i18n/index.ts

[Open the file](echoshala-student-portal/src/i18n/index.ts) · 47 lines · **Status:** Complete.

- **Exports:** `Vars`, `tr`, `T`, `useT`, `formatDate`, `C`
- **Internal:** `fill`
- **Uses:** `src/content/types.ts`, `src/state/settings.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/sections.ts` and 18 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** `useT()` gives a component a function that picks the right language and fills in slots such as `{n}`. `C` holds words used on many pages; other texts sit beside the component that uses them.

### 7.7 Frame of the app: `components/layout/`

#### echoshala-student-portal/src/components/layout/AppShell.tsx

[Open the file](echoshala-student-portal/src/components/layout/AppShell.tsx) · 55 lines · **Status:** Complete.

- **Exports:** `AppShell`
- **Internal:** `Navigation`
- **Uses:** `src/components/layout/AssistBar.tsx`, `src/components/layout/sections.ts`, `src/components/ui/Dialog.tsx`, `src/components/ui/Logo.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/online.ts`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**The student sees** a sidebar on large screens; on phones a Menu button that opens the sections in a window; a Back button; "No internet" when offline; and the assistance bar at the bottom. A skip link moves the focus to the content.

#### echoshala-student-portal/src/components/layout/AssistBar.tsx

[Open the file](echoshala-student-portal/src/components/layout/AssistBar.tsx) · 115 lines · **Status:** Browser listening checked by hand. Speech-service listening: UNVERIFIED.

- **Exports:** `AssistBar`
- **Internal:** `BarButton`
- **Uses:** `src/audio/index.ts`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/useCommandRunner.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/config.ts`, `src/services/online.ts`, `src/state/createStore.ts`, `src/state/settings.ts`, `src/voice/dictation.ts`, `src/voice/guide.ts`, `src/voice/recognition.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/components/layout/AppShell.tsx`, `src/pages/LoginPage.tsx`

**Purpose.** The same five controls on every screen, sign-in included: Repeat, Pause/Resume, Stop, Help, Speak. It also shows the words being spoken.

**How Speak works.** 1. The first time, a window explains what happens to the sound; its wording depends on whether the browser or EchoShala's server does the listening. 2. A short tone marks the start. 3. `listen` returns the sentence. 4. If a page is waiting for text (`takeReceiver`), the sentence goes there; otherwise `useCommandRunner` handles it. Escape stops everything.

The Speak button is hidden if the device cannot listen at all.

#### echoshala-student-portal/src/components/layout/HelpDialog.tsx

[Open the file](echoshala-student-portal/src/components/layout/HelpDialog.tsx) · 44 lines · **Status:** Complete.

- **Exports:** `HelpDialog`
- **Uses:** `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
- **Packages:** `react`
- **Used by:** `src/components/layout/AssistBar.tsx`

**Purpose.** Says where the student is and what can be done there, from `getGuide()`. Commands can also be typed, so the microphone is never needed.

#### echoshala-student-portal/src/components/layout/useCommandRunner.ts

[Open the file](echoshala-student-portal/src/components/layout/useCommandRunner.ts) · 52 lines · **Status:** Complete.

- **Exports:** `useCommandRunner`
- **Internal:** `places`
- **Uses:** `src/audio/index.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/learning/summary.ts`, `src/state/settings.ts`, `src/voice/commands.ts`, `src/voice/guide.ts`
- **Packages:** `react`, `react-router-dom`
- **Used by:** `src/components/layout/AssistBar.tsx`

**Purpose.** Carries out a spoken or typed sentence. **Order:** the page's own answer catcher (such as a quiz), then the page's meaning of the command, then the general meaning (stop, repeat, go to a section, read progress). Unknown sentences are answered with what was heard. Before sign-in, commands that open pages ask the student to sign in.

#### echoshala-student-portal/src/components/layout/sections.ts

[Open the file](echoshala-student-portal/src/components/layout/sections.ts) · 7 lines · **Status:** Complete.

- **Exports:** `sections`
- **Uses:** `src/content/types.ts`, `src/i18n/index.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/components/layout/AppShell.tsx`, `src/pages/DashboardPage.tsx`

**Purpose.** The six main sections with address, name and icon. The menu and the dashboard both use this list.

### 7.8 Lesson components: `components/`

#### echoshala-student-portal/src/components/Player.tsx

[Open the file](echoshala-student-portal/src/components/Player.tsx) · 79 lines · **Status:** Complete with the device's voice. UNVERIFIED with real recordings.

- **Exports:** `Player`
- **Uses:** `src/audio/index.ts`, `src/audio/manager.ts`, `src/audio/sentences.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/pages/LessonPage.tsx`

**Purpose.** The audio lesson. It plays part by part, highlights the sentence being spoken, and offers repeat, previous, next, an example, short or detailed text and speed.

**How it works.** `piece` uses the recording if the lesson has one in the student's language, otherwise sentences for the device's voice. `play(i)` reports the start, plays, reports "heard" when the part ends, and continues with the next. **Props:** `sections`, `lesson`, `index`, `onIndex`.

#### echoshala-student-portal/src/components/Quiz.tsx

[Open the file](echoshala-student-portal/src/components/Quiz.tsx) · 128 lines · **Status:** Complete.

- **Exports:** `Quiz`
- **Internal:** `Props`, `Ask`
- **Uses:** `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/components/ui/buttonStyles.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/shared.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/explore/DiagramExplorer.tsx`, `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`

**Purpose.** One question at a time, answered by button, by number key 1 to 4, or by voice. Used for lesson questions, quick checks, rescue practice and diagram activities.

**Logic.** After a first mistake the student tries again. After a second, the answer is explained, and choosing it no longer counts, because it no longer shows what the student knows. If the shared `rescueReason` says so and an earlier idea is missing, a link to Concept Rescue appears that remembers the question.

**Props:** `questions`, `context`, `index`, `onIndex`, `onPassed`, `onAnswer`, `onFinish`, `oneTry`, `returnTo`.

#### echoshala-student-portal/src/components/AskPanel.tsx

[Open the file](echoshala-student-portal/src/components/AskPanel.tsx) · 88 lines · **Status:** Complete. AI-chosen answers: UNVERIFIED with a real AI.

- **Exports:** `AskPanel`
- **Uses:** `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/api.ts`, `src/services/config.ts`, `src/services/ids.ts`, `src/services/online.ts`, `src/services/questions.ts`, `src/shared.ts`, `src/voice/dictation.ts`, `src/voice/recognition.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`

**Purpose.** Ask about a lesson by typing or speaking. The result is approved text, "sent to your teacher", or a polite no with a button to ask the teacher anyway. The id of a question is kept until it has arrived, so trying again never asks twice. **API:** `POST /questions`, `POST /questions/:id/teacher`.

#### echoshala-student-portal/src/components/TeacherPanel.tsx

[Open the file](echoshala-student-portal/src/components/TeacherPanel.tsx) · 44 lines · **Status:** Complete.

- **Exports:** `TeacherPanel`
- **Uses:** `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/questions.ts`, `src/shared.ts`
- **Packages:** `lucide-react`
- **Used by:** `src/pages/TwinPage.tsx`

**Purpose.** The student's questions and the replies. Opening one marks its reply as read (`POST /questions/:id/seen`).

#### echoshala-student-portal/src/components/StudentFeedback.tsx

[Open the file](echoshala-student-portal/src/components/StudentFeedback.tsx) · 19 lines · **Status:** Complete for students. Teachers cannot see it.

- **Exports:** `StudentFeedback`
- **Internal:** `names`
- **Uses:** `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/shared.ts`
- **Used by:** `src/pages/LessonPage.tsx`, `src/pages/TwinPage.tsx`

**Purpose.** Five buttons such as "I understood this". Each is saved as an event. **Gap.** No teacher page shows this feedback.

### 7.9 Activities: `explore/`

#### echoshala-student-portal/src/explore/Explorer.tsx

[Open the file](echoshala-student-portal/src/explore/Explorer.tsx) · 41 lines · **Status:** Complete, with one limitation.

- **Exports:** `Explorer`
- **Internal:** `explored`, `Show`
- **Uses:** `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/i18n/index.ts`
- **Packages:** `react`
- **Used by:** `src/pages/LessonPage.tsx`

**Purpose.** Shows a lesson's activities and chooses the right component for each kind. The step is done when every activity has been explored. **Limitation.** The list of explored activities is kept in memory, so reloading in the middle of several activities starts that count again.

#### echoshala-student-portal/src/explore/DiagramExplorer.tsx

[Open the file](echoshala-student-portal/src/explore/DiagramExplorer.tsx) · 155 lines · **Status:** Complete. Finger exploring and vibration: UNVERIFIED on a phone.

- **Exports:** `DiagramExplorer`
- **Internal:** `questionsFrom`
- **Uses:** `src/audio/index.ts`, `src/components/Quiz.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/explore/art.tsx`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/explore/Explorer.tsx`

**Purpose.** Explore a diagram without sight: part by part with buttons, freely, or by moving a finger over the picture. Each part has its name, place, job and links.

**Logic.** `move` finds the shape under the finger, speaks its name and vibrates. A double tap within 0.4 seconds gives more. `questionsFrom` makes an activity from the diagram's own data, using only parts whose job is unique. With a screen reader, the page explains that touch exploring may not work and that the buttons offer everything.

#### echoshala-student-portal/src/explore/GraphExplorer.tsx

[Open the file](echoshala-student-portal/src/explore/GraphExplorer.tsx) · 147 lines · **Status:** Complete.

- **Exports:** `GraphExplorer`
- **Internal:** `glide`, `tidy`, `Plot`
- **Uses:** `src/audio/index.ts`, `src/audio/manager.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/shared.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/explore/Explorer.tsx`

**Purpose.** Hear a graph: higher values are higher notes. The student can learn what the notes mean, hear the whole graph, be guided, or go point by point.

**Draw it, hear it.** The student sets a value for each point, hears it and compares it with the lesson's graph. `compareGraphs` (shared with the server) looks at shape first, and at most three hints say where to look, not the answer.

#### echoshala-student-portal/src/explore/EquationExplorer.tsx

[Open the file](echoshala-student-portal/src/explore/EquationExplorer.tsx) · 164 lines · **Status:** Complete.

- **Exports:** `FormulaExplorer`, `ChemicalExplorer`
- **Internal:** `Pretty`, `Speaker`, `Stepper`, `Symbols`, `NUMBERS`, `label`, `TryNumbers`, `divisor`
- **Uses:** `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/chemistry.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/explore/Explorer.tsx`

**Purpose.** `FormulaExplorer` reads a formula, explains each symbol and lets the student try numbers if it has the form X = A / B or X = A × B. `ChemicalExplorer` reads a chemical equation and lets the student balance it, speaking the atom count after every change. It also notices when all the numbers could be smaller.

#### echoshala-student-portal/src/explore/TableExplorer.tsx

[Open the file](echoshala-student-portal/src/explore/TableExplorer.tsx) · 86 lines · **Status:** Complete.

- **Exports:** `TableExplorer`
- **Internal:** `tidy`
- **Uses:** `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/explore/Explorer.tsx`

**Purpose.** Move through a table cell by cell, hear a row or column, compare two rows, and ask for the largest value, the smallest value or the difference. The answers are plain arithmetic, not AI.

#### echoshala-student-portal/src/explore/art.tsx

[Open the file](echoshala-student-portal/src/explore/art.tsx) · 61 lines · **Status:** Complete for two drawings.

- **Exports:** `Art`
- **Internal:** `shapes`, `look`
- **Uses:** `src/content/types.ts`
- **Packages:** `react`
- **Used by:** `src/explore/DiagramExplorer.tsx`

**Purpose.** Simplified SVG drawings of the heart and the hand pump, whose shapes are also the touch areas, and labelled boxes for every other diagram.

### 7.10 Basic building blocks: `components/ui/`

#### echoshala-student-portal/src/components/ui/bits.tsx

[Open the file](echoshala-student-portal/src/components/ui/bits.tsx) · 49 lines · **Status:** Complete.

- **Exports:** `StatusBadge`, `Bar`, `Words`, `Note`, `Panel`, `Choices`, `Toggle`
- **Internal:** `looks`
- **Uses:** `src/content/types.ts`, `src/i18n/index.ts`, `src/shared.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/Explorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx` and 7 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** Small shared pieces: `StatusBadge`, `Bar` (progress), `Words` (marks English text), `Note`, `Panel`, `Choices` (large radio buttons) and `Toggle`.

#### echoshala-student-portal/src/components/ui/Button.tsx

[Open the file](echoshala-student-portal/src/components/ui/Button.tsx) · 5 lines · **Status:** Complete.

- **Exports:** `Button`
- **Uses:** `src/components/ui/buttonStyles.ts`
- **Packages:** `react`
- **Used by:** `src/App.tsx`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx` and 10 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))

**Purpose.** The standard button, at least 48 pixels high at normal text size.

#### echoshala-student-portal/src/components/ui/buttonStyles.ts

[Open the file](echoshala-student-portal/src/components/ui/buttonStyles.ts) · 7 lines · **Status:** Complete.

- **Exports:** `buttonStyles`
- **Internal:** `base`
- **Used by:** `src/components/Quiz.tsx`, `src/components/ui/Button.tsx`, `src/pages/LessonPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`

**Purpose.** Four button looks, also used by links.

#### echoshala-student-portal/src/components/ui/Dialog.tsx

[Open the file](echoshala-student-portal/src/components/ui/Dialog.tsx) · 24 lines · **Status:** Complete.

- **Exports:** `Dialog`
- **Uses:** `src/i18n/index.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/components/layout/AppShell.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/pages/SettingsPage.tsx`

**Purpose.** A window on the browser's `<dialog>`. It moves the focus to its title and back to where it was on closing.

#### echoshala-student-portal/src/components/ui/FlowButton.tsx

[Open the file](echoshala-student-portal/src/components/ui/FlowButton.tsx) · 28 lines · **Status:** Complete.

- **Exports:** `FlowButton`
- **Internal:** `Props`, `shell`, `arrow`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/pages/DashboardPage.tsx`, `src/pages/LoginPage.tsx`

**Purpose.** The large main button, copied from the Teacher Portal with a loading state added.

#### echoshala-student-portal/src/components/ui/LinkCard.tsx

[Open the file](echoshala-student-portal/src/components/ui/LinkCard.tsx) · 12 lines · **Status:** Complete.

- **Exports:** `LinkCard`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/RescuePages.tsx`, `src/pages/TwinPage.tsx`

**Purpose.** A large link with icon, title and a line of detail. Most lists in the app use it.

#### echoshala-student-portal/src/components/ui/Logo.tsx

[Open the file](echoshala-student-portal/src/components/ui/Logo.tsx) · 14 lines · **Status:** Complete.

- **Exports:** `Logo`
- **Uses:** `src/assets/echoshala-logo.jpeg`
- **Used by:** `src/components/layout/AppShell.tsx`, `src/pages/LoginPage.tsx`

**Purpose.** The logo in a frame that hides its margin.

#### echoshala-student-portal/src/components/ui/PageHeader.tsx

[Open the file](echoshala-student-portal/src/components/ui/PageHeader.tsx) · 21 lines · **Status:** Complete.

- **Exports:** `PageHeader`
- **Packages:** `react`
- **Used by:** `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`

**Purpose.** Title and introduction. Moves the focus to the heading when the view changes, so a screen reader reads both.

#### echoshala-student-portal/src/components/ui/AvatarStack.tsx

[Open the file](echoshala-student-portal/src/components/ui/AvatarStack.tsx) · 24 lines · **Status:** Complete.

- **Exports:** `StackItem`, `AvatarStack`
- **Internal:** `tones`, `initials`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/pages/DashboardPage.tsx`

**Purpose.** Overlapping circles, used for the student's own milestones and never for other students.

### 7.11 Pages: `pages/`

#### echoshala-student-portal/src/pages/LoginPage.tsx

[Open the file](echoshala-student-portal/src/pages/LoginPage.tsx) · 172 lines · **Status:** Complete. Worked on the hosted server on 23 December.

- **Exports:** `LoginPage`
- **Internal:** `languages`, `Stage`, `BigChoice`, `useNumberKeys`, `LanguageStage`, `ModeStage`, `toCode`, `SignIn`
- **Uses:** `src/audio/index.ts`, `src/components/layout/AssistBar.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/Logo.tsx`, `src/components/ui/PageHeader.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/api.ts`, `src/services/config.ts`, `src/services/sync.ts`, `src/state/createStore.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`, `react`
- **Used by:** `src/App.tsx`

**Purpose.** Three steps: choose a language, choose how you use the device (screen reader, speak everything, or I can see), then sign in with student ID and PIN. Everything can be done with number keys or by voice.

**Logic.** `toCode` accepts `01`, `es-01` or `ES-01`. In "speak everything" mode the typed ID is spoken, but for the PIN only the number of digits. An error moves the focus to the field. Buttons that fill in a made-up student appear only if the server offers them.

#### echoshala-student-portal/src/pages/DashboardPage.tsx

[Open the file](echoshala-student-portal/src/pages/DashboardPage.tsx) · 75 lines · **Status:** Complete.

- **Exports:** `DashboardPage`
- **Uses:** `src/audio/index.ts`, `src/components/layout/sections.ts`, `src/components/ui/AvatarStack.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/LinkCard.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/milestones.ts`, `src/learning/record.ts` and 8 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `lucide-react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**The student sees** a greeting, a new reply from the teacher, overall progress, milestones, saved lessons, suggestions with reasons, subjects, chapters and recent lessons. "Continue learning" opens the last lesson. All of it comes from the record on the device, so it works offline.

#### echoshala-student-portal/src/pages/LearnPages.tsx

[Open the file](echoshala-student-portal/src/pages/LearnPages.tsx) · 102 lines · **Status:** Complete.

- **Exports:** `LearnPage`, `SubjectPage`, `ChapterPage`
- **Internal:** `label`, `more`, `useNumbered`, `Subject`, `ChapterView`
- **Uses:** `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/LinkCard.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/services/downloads.ts`, `src/services/online.ts`, `src/shared.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** `LearnPage` (subjects, last lesson, bookmarks), `SubjectPage` (chapters) and `ChapterPage` (topics, and saving the chapter for offline use). Saying a number opens that item. Only approved lessons appear, with a count of those still being prepared.

#### echoshala-student-portal/src/pages/LessonPage.tsx

[Open the file](echoshala-student-portal/src/pages/LessonPage.tsx) · 121 lines · **Status:** Complete. Every sample lesson opens in the tests.

- **Exports:** `LessonPage`
- **Internal:** `Load`, `Problem`, `LessonView`
- **Uses:** `src/audio/index.ts`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/components/ui/buttonStyles.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/explore/Explorer.tsx`, `src/i18n/index.ts`, `src/learning/record.ts` and 4 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** One lesson in three steps: Listen, Explore, Check yourself. Steps the lesson does not have are left out.

**How it works.** `Load` fetches the lesson and records that it was opened. `LessonView` returns to the place where the student stopped. Arriving from Concept Rescue (`?recheck=`) opens the same question again and records whether it is now solved. `finish` says whether the lesson is complete or what is still missing.

**Below the steps:** Ask a question, feedback, previous and next topic.

#### echoshala-student-portal/src/pages/RescuePages.tsx

[Open the file](echoshala-student-portal/src/pages/RescuePages.tsx) · 154 lines · **Status:** Complete. Tested through the student test.

- **Exports:** `RescuePage`, `DiagnosticPage`, `ConceptPage`
- **Internal:** `WithLesson`, `canCheck`, `Diagnostic`, `Rescue`
- **Uses:** `src/audio/index.ts`, `src/components/AskPanel.tsx`, `src/components/Quiz.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/LinkCard.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/components/ui/buttonStyles.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/services/haptics.ts` and 3 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** Concept Rescue: when something is hard, find the earlier idea that is missing.
- `RescuePage`: ideas to strengthen, quick checks and earlier rescues.
- `DiagnosticPage`: one question for each earlier idea, one try each.
- `ConceptPage` and `Rescue`: a mini-lesson, practice, and the way back to the question.

**Logic.** `canCheck` follows the chain of earlier ideas and cannot be trapped by a loop. If no approved lesson exists for an idea, the page says so and offers to ask the teacher.

#### echoshala-student-portal/src/pages/TwinPage.tsx

[Open the file](echoshala-student-portal/src/pages/TwinPage.tsx) · 76 lines · **Status:** Complete.

- **Exports:** `TwinPage`
- **Internal:** `formats`
- **Uses:** `src/audio/index.ts`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/LinkCard.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/milestones.ts`, `src/learning/record.ts`, `src/learning/summary.ts` and 3 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** "My Learning Twin": progress, strong ideas, ideas worth another look, improvement, how the student has been learning, suggestions, history, milestones and questions. It is calculated on the device by fixed rules. **It is not an AI model of the student**, despite the name.

#### echoshala-student-portal/src/pages/OfflinePage.tsx

[Open the file](echoshala-student-portal/src/pages/OfflinePage.tsx) · 97 lines · **Status:** Checked in a browser on 23 December; no automated page test.

- **Exports:** `OfflinePage`
- **Internal:** `kb`
- **Uses:** `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/components/ui/buttonStyles.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/downloads.ts`, `src/services/online.ts`, `src/services/sync.ts`, `src/state/settings.ts` and 1 more ([full list](PROJECT_FILE_DEPENDENCY_MAP.md#10-full-import-list))
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** Save, pause, continue, update and remove lessons. Shows storage, whether a voice for the language is on the device, and whether work has been sent, with a "Sync now" button.

#### echoshala-student-portal/src/pages/SettingsPage.tsx

[Open the file](echoshala-student-portal/src/pages/SettingsPage.tsx) · 104 lines · **Status:** Complete.

- **Exports:** `SettingsPage`
- **Uses:** `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/services/sync.ts`, `src/state/createStore.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
- **Packages:** `lucide-react`, `react`, `react-router-dom`
- **Used by:** `src/App.tsx`

**Purpose.** Language, who speaks, speeds, voice, vibration, theme, text size, profile (read only), privacy and sign-out.

**Logic.** `leave` sends waiting work first. If some cannot be sent, it asks, and keeps that work on the device for the next sign-in. `clear` removes the record from the device and warns if unsent work would be lost.

#### echoshala-student-portal/src/index.css

[Open the file](echoshala-student-portal/src/index.css) · 111 lines · **Status:** Complete. Nearly the same as the Teacher Portal's file.

- **Used by:** `src/main.tsx`

**Purpose.** The same colours and themes, larger text sizes, room for the assistance bar, and the moving sound bars, which stop when animation is reduced.

### 7.12 Tests

#### echoshala-student-portal/tests/core.test.ts

[Open the file](echoshala-student-portal/tests/core.test.ts) · 105 lines · **Status:** Runs and passes (9 tests).

- **Uses:** `src/audio/manager.ts`, `src/audio/sentences.ts`, `src/learning/chemistry.ts`, `src/learning/spokenMath.ts`, `src/voice/commands.ts`
- **Packages:** `node:assert/strict`, `node:test`
- **Used by:** no other file imports it

**Covers.** The audio manager with a fake sound engine (one sound at a time, guidance never interrupts), splitting sentences, counting atoms, reading formulas aloud, and voice commands in three languages.

#### echoshala-student-portal/tests/student.test.ts

[Open the file](echoshala-student-portal/tests/student.test.ts) · 208 lines · **Status:** Runs and passes (8 tests).

- **Uses:** `src/content/adapt.ts`, `src/content/catalogue.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/services/api.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `src/services/sync.ts`, `src/shared.ts`, `src/state/settings.ts`, `Teacher Portal: server/data/ids.ts`, `Teacher Portal: server/data/samples.ts`, `Teacher Portal: server/testing.ts`
- **Packages:** `node:assert/strict`, `node:test`
- **Used by:** no other file imports it

**Covers.** The portal's own code against the **real server code** with an in-memory database. `fetch` is replaced by a function that hands the request to the server, and can pretend to be offline or lose an answer. It tests sign-in, every approved lesson, work done offline, Concept Rescue, unsaved lessons, the full loop between teacher and student, and two students sharing a device.

**Not covered.** The pages themselves, IndexedDB and the service worker.

### 7.13 Configuration and scripts

#### echoshala-student-portal/package.json

[Open the file](echoshala-student-portal/package.json) · 37 lines · **Status:** Complete.

**Purpose.** Packages and commands: `dev`, `build`, `preview`, `test`, `lint`. It has few packages on purpose, because phones must download the app.

#### echoshala-student-portal/vite.config.ts

[Open the file](echoshala-student-portal/vite.config.ts) · 25 lines · **Status:** Complete.

- **Internal:** `offlineShell`, `proxy`
- **Packages:** `@tailwindcss/vite`, `@vitejs/plugin-react`, `node:fs`, `vite`
- **Used by:** no other file imports it

**Purpose.** Runs and builds the app on port 5174 (preview 4174). `/api` goes to `ECHOSHALA_SERVER`, or `localhost:8787`. The small plugin `offlineShell` writes `sw.js` with the list of built files and a new version number at every build. `fs.allow: ['..']` lets it read the shared rules in the neighbouring folder.

#### echoshala-student-portal/scripts/sw.js

[Open the file](echoshala-student-portal/scripts/sw.js) · 23 lines · **Status:** Complete. Offline opening was checked in a browser on 23 December.

- **Internal:** `CACHE`, `FILES`
- **Used by:** no other file imports it

**Purpose.** The *service worker*, a script the browser keeps and runs between the page and the internet. It saves the app's own files so the app opens offline, and deletes older copies. **It never saves API answers**; lessons are saved by `downloads.ts`.

#### echoshala-student-portal/index.html

[Open the file](echoshala-student-portal/index.html) · 23 lines · **Status:** Complete.

**Purpose.** The single page. Sets the saved theme and language before anything is drawn. The default language is Marathi.

#### echoshala-student-portal/tsconfig.json

[Open the file](echoshala-student-portal/tsconfig.json) · 7 lines · **Status:** Complete.

**Purpose.** Points to the app and tool set-ups.

#### echoshala-student-portal/tsconfig.app.json

[Open the file](echoshala-student-portal/tsconfig.app.json) · 26 lines · **Status:** Complete.

**Purpose.** Type checking for `src/`.

#### echoshala-student-portal/tsconfig.node.json

[Open the file](echoshala-student-portal/tsconfig.node.json) · 23 lines · **Status:** Complete.

**Purpose.** Type checking for `vite.config.ts`.

#### echoshala-student-portal/tsconfig.test.json

[Open the file](echoshala-student-portal/tsconfig.test.json) · 6 lines · **Status:** Complete.

**Purpose.** Type checking for the tests. They import the server, so **the Teacher Portal's packages must be installed before the student tests can run**.

#### echoshala-student-portal/eslint.config.js

[Open the file](echoshala-student-portal/eslint.config.js) · 22 lines · **Status:** Complete. Lint passed on 24 December.

- **Packages:** `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint/config`, `globals`, `typescript-eslint`
- **Used by:** no other file imports it

**Purpose.** The lint rules. Skips `dist` and `drafts`.

#### echoshala-student-portal/.gitignore

[Open the file](echoshala-student-portal/.gitignore) · 4 lines · **Status:** Complete.

**Purpose.** Keeps `node_modules`, `dist` and local files out of Git.

### 7.14 Old drafts, not used by the app

#### echoshala-student-portal/drafts/README.md

[Open the file](echoshala-student-portal/drafts/README.md) · 5 lines · **Status:** Current.

**Purpose.** Explains that no teacher approved these lessons and that the app does not use them. They are kept for their Marathi and Hindi wording of diagrams, graphs, equations and questions.

#### echoshala-student-portal/drafts/lessons.ts

[Open the file](echoshala-student-portal/drafts/lessons.ts) · 263 lines · **Status:** Unused.

- **Exports:** `lessons`
- **Internal:** `section`, `q`, `part`, `minutes`, `same`, `bus`, `pump`, `heart`, `pressure`, `rusting`, `well`
- **Uses:** `drafts/types.ts`
- **Used by:** no other file imports it

**Purpose.** Six lessons (bus, pump, heart, pressure, rusting, well) that were built into the app before it had a server.

#### echoshala-student-portal/drafts/concepts.ts

[Open the file](echoshala-student-portal/drafts/concepts.ts) · 87 lines · **Status:** Unused.

- **Exports:** `concepts`, `conceptById`
- **Internal:** `q`, `n`
- **Uses:** `drafts/types.ts`
- **Used by:** no other file imports it

**Purpose.** The ideas, their dependencies and the rescue lessons from that time.

#### echoshala-student-portal/drafts/types.ts

[Open the file](echoshala-student-portal/drafts/types.ts) · 61 lines · **Status:** Used only by the drafts.

- **Exports:** `LANGUAGES`, `Language`, `Text`, `L`, `MapStatus`, `MapVersion`, `Topic`, `Chapter`, `Subject`, `Section`, `DiagramPart`, `Diagram`, `Graph`, `EquationSymbol`, `Formula`, `ChemicalEquation`, `DataTable`, `Activity`, `Question`, `Lesson`, `Concept`, `Student`
- **Used by:** `drafts/concepts.ts`, `drafts/lessons.ts`

**Purpose.** The older lesson shapes. They differ from the current ones: here every sentence existed in three languages.

## 8. Documentation, static and generated files

### 8.1 Repository root

#### README.md

[Open the file](README.md) · 1 lines · **Status:** Nearly empty on this branch.

**Purpose.** The repository's front page. Here it holds only the title `# GHCI-Hack`. A full README was written on the `main` branch (commit `0d02f33`), and is not part of `student-backend`.

### 8.2 Guides written during development

#### echoshala-teacher-portal/README.md

[Open the file](echoshala-teacher-portal/README.md) · 155 lines · **Status:** Current, mostly.

**Purpose.** How to run the Teacher Portal and server, connect a database, AI and speech, and the current limits.

#### echoshala-teacher-portal/docs/API.md

[Open the file](echoshala-teacher-portal/docs/API.md) · 158 lines · **Status:** Current for the endpoints checked in this audit.

**Purpose.** The endpoints in words, with errors and limits.

#### echoshala-teacher-portal/docs/openapi.json

[Open the file](echoshala-teacher-portal/docs/openapi.json) · 28914 lines · **Status:** Generated by `npm run docs:api`.

**Purpose.** A machine-readable description of 78 operations on 71 paths, in the OpenAPI format. Never edit it by hand. It leaves out the development-only `POST /demo/signup`.

#### echoshala-teacher-portal/docs/DATABASE.md

[Open the file](echoshala-teacher-portal/docs/DATABASE.md) · 83 lines · **Status:** Current.

**Purpose.** Tables, rules the database enforces, who can read what, and how to change the structure.

#### echoshala-teacher-portal/docs/STUDENT_BACKEND.md

[Open the file](echoshala-teacher-portal/docs/STUDENT_BACKEND.md) · 117 lines · **Status:** Current.

**Purpose.** How student sign-in, events, Concept Rescue, questions, voice and offline use work on the server.

#### echoshala-teacher-portal/docs/TEACHER_WORKFLOW.md

[Open the file](echoshala-teacher-portal/docs/TEACHER_WORKFLOW.md) · 53 lines · **Status:** Current.

**Purpose.** The teacher's path from passage to approved lesson.

#### echoshala-teacher-portal/docs/TESTING.md

[Open the file](echoshala-teacher-portal/docs/TESTING.md) · 36 lines · **Status:** Current.

**Purpose.** What the tests cover, what is replaced by a stand-in, and what to check by hand after adding keys.

#### echoshala-teacher-portal/docs/DEPLOYMENT.md

[Open the file](echoshala-teacher-portal/docs/DEPLOYMENT.md) · 60 lines · **Status:** Written; the steps have never been carried out for permanent hosting.

**Purpose.** Accounts, settings and steps for hosting.

#### echoshala-teacher-portal/docs/PROGRESS.md

[Open the file](echoshala-teacher-portal/docs/PROGRESS.md) · 74 lines · **Status:** Partly out of date.

**Purpose.** The progress tracker of 23 December. It still says that the hosted database needs the student migration and that student accounts were not tried there. Both were done later that day.

#### echoshala-teacher-portal/docs/BACKEND_AUDIT.md

[Open the file](echoshala-teacher-portal/docs/BACKEND_AUDIT.md) · 133 lines · **Status:** Historical.

**Purpose.** The audit and plan written before the teacher backend was built. It describes the earlier state.

#### echoshala-teacher-portal/docs/STUDENT_AUDIT.md

[Open the file](echoshala-teacher-portal/docs/STUDENT_AUDIT.md) · 97 lines · **Status:** Historical.

**Purpose.** The audit and design written before the student backend was built.

#### echoshala-student-portal/README.md

[Open the file](echoshala-student-portal/README.md) · 79 lines · **Status:** Current.

**Purpose.** How to run the Student Portal, how it works, who speaks when, and what must happen before real students use it.

#### echoshala-student-portal/docs/SCREEN_READER_TEST.md

[Open the file](echoshala-student-portal/docs/SCREEN_READER_TEST.md) · 49 lines · **Status:** Written; the test has not been carried out.

**Purpose.** A script for testing with a blind student using TalkBack or VoiceOver.

### 8.3 Static files

#### echoshala-teacher-portal/public/favicon.svg

[Open the file](echoshala-teacher-portal/public/favicon.svg) · 1 lines · **Status:** In use.

**Purpose.** The small icon in the browser tab.

#### echoshala-student-portal/public/favicon.svg

[Open the file](echoshala-student-portal/public/favicon.svg) · 1 lines · **Status:** In use.

**Purpose.** The same icon for the Student Portal. It is also saved for offline use.

#### echoshala-teacher-portal/src/assets/echoshala-logo.jpeg

[Open the file](echoshala-teacher-portal/src/assets/echoshala-logo.jpeg) · image · **Status:** In use.

- **Used by:** `src/components/ui/Logo.tsx`

**Purpose.** The logo, 1600 × 639 pixels, about 90 kB. Shown by `Logo.tsx`.

#### echoshala-student-portal/src/assets/echoshala-logo.jpeg

[Open the file](echoshala-student-portal/src/assets/echoshala-logo.jpeg) · image · **Status:** In use.

- **Used by:** `src/components/ui/Logo.tsx`

**Purpose.** A copy of the same logo.

### 8.4 Generated files

#### echoshala-teacher-portal/package-lock.json

[Open the file](echoshala-teacher-portal/package-lock.json) · 5873 lines · **Status:** Generated by npm.

**Purpose.** The exact version of every package, so that each installation is the same. Commit it, but do not edit it.

#### echoshala-student-portal/package-lock.json

[Open the file](echoshala-student-portal/package-lock.json) · 3271 lines · **Status:** Generated by npm.

**Purpose.** The same for the Student Portal.

**Not in Git, but present on this computer:**

| Path | What it is |
|---|---|
| `node_modules/` (both apps) | Installed packages. Recreated by `npm install` |
| `dist/` (both apps) | The built website. Recreated by `npm run build` |
| `echoshala-teacher-portal/.env` | Real settings and secrets. Not opened in this audit. Never commit or share it |
| `echoshala-teacher-portal/server/.data/` | Folder for the local database and recordings |

There is no licence file, Dockerfile, automated build (CI) or hosting configuration in the repository.

## 9. Execution flows, step by step

Each table follows one action from the press of a button to what the person sees. Addresses are shortened: teacher endpoints start with `/api/v1`, student endpoints with `/api/v1/student`. **"Breaks at"** says where the flow stops today, if it does.

Every request to a protected address also passes the same checks before step 7: request limit → cookie → sign-in check → input check. Every answer passes the output filter. They are described under `app.ts` and are not repeated below.

### 9.1 Teacher signs in

| Step | |
|---|---|
| 1. What the person does | Presses *Sign in* |
| 2. Frontend file | `src/pages/LoginPage.tsx` |
| 3. Function | `submit` |
| 4. Components and hooks | `Field`, `FlowButton`; result goes to `App.setTeacher` |
| 5. Frontend service | `api.post` in `src/lib/api.ts` |
| 6. Endpoint | `POST /auth/login` |
| 7. Backend route | `server/routes/session.ts` |
| 8. Business logic | `Auth.signIn` counts the try; `Identity` checks the password; the account must be Active |
| 9. Database | `profiles`, `teacher_profiles`; new row in `portal_sessions`; entry in `audit_log` |
| 10. Response | The teacher, and an HttpOnly cookie |
| 11. Frontend processing | `App` builds the session and applies language and theme |
| 12. What the person sees | The dashboard. Wrong password: one sentence that does not say which part was wrong |

**Breaks at:** Nothing.

### 9.2 Teacher resets a forgotten password

| Step | |
|---|---|
| 1. What the person does | Presses *Forgot password*, enters an email; later opens the link |
| 2. Frontend file | `src/pages/ResetPasswordPage.tsx` |
| 3. Function | `submit`; `takeToken` reads the one-time token from the address |
| 4. Components and hooks | `Field`, `FlowButton` |
| 5. Frontend service | `api.post` |
| 6. Endpoint | `POST /auth/password/forgot`, then `/auth/password/reset` |
| 7. Backend route | `server/routes/session.ts` |
| 8. Business logic | `Auth.sendReset`, `Auth.reset`; the reset ends every session |
| 9. Database | Supabase Auth holds the password; rows in `portal_sessions` are removed |
| 10. Response | OK, the same whether or not the account exists |
| 11. Frontend processing | State becomes `done` |
| 12. What the person sees | "If an account exists, an email was sent", then "password changed" |

**Breaks at:** Sending a real email is UNVERIFIED. On a local database the link is printed in the server window.

### 9.3 Teacher drafts an EchoMap from a passage

| Step | |
|---|---|
| 1. What the person does | Fills in the form and presses *Create* |
| 2. Frontend file | `src/pages/NewMapPage.tsx` |
| 3. Function | `submit`, then `look` every 2.5 seconds |
| 4. Components and hooks | `useResource` for samples and catalogue |
| 5. Frontend service | `api.post`, `api.get` |
| 6. Endpoint | `POST /echomaps/generate`, `GET /jobs/:id` |
| 7. Backend route | `server/routes/maps.ts` |
| 8. Business logic | *Sample:* `createMap` with the saved reply. *AI:* `DraftJobs.add` → `draftContent` → `tryVerify` → `runRules` |
| 9. Database | `generation_jobs`, `ai_attempts`, `echomaps`, `echomap_versions`, `verification_reports`, `notifications`, `audit_log` |
| 10. Response | 201 with the map's id, or 202 with a job's id |
| 11. Frontend processing | Goes to `/echomaps/:id` when ready |
| 12. What the person sees | The review page with a Pending draft and its flags |

**Breaks at:** Without an AI key, only the seven sample passages work; anything else gets 503. The path with a real AI is UNVERIFIED.

### 9.4 Teacher edits and saves a draft

| Step | |
|---|---|
| 1. What the person does | Presses *Edit*, changes a field, presses *Save draft* |
| 2. Frontend file | `src/pages/ReviewPage.tsx` |
| 3. Function | `setDraft` while typing; `save` → `act` |
| 4. Components and hooks | `SectionPanel` → `ItemEditor`, described by `fields.ts` |
| 5. Frontend service | `api.patch` |
| 6. Endpoint | `PATCH /echomaps/:id` |
| 7. Backend route | `server/routes/maps.ts`, helper `change` |
| 8. Business logic | `maps.saveContent`: compares `baseUpdatedAt`, clears reviews of changed sections, runs the rules, starts a new version if the old one was closed |
| 9. Database | `echomap_versions` (row locked), `echomap_edit_history`, `audit_log` |
| 10. Response | The whole map with reports and history |
| 11. Frontend processing | `onDetail` replaces the page's data; `draft` becomes `null` |
| 12. What the person sees | A confirmation, updated flags, and sections to verify again |

**Breaks at:** Nothing. If a colleague saved first, the answer is 409 and the edits stay on the page.

### 9.5 Teacher verifies sections and approves

| Step | |
|---|---|
| 1. What the person does | Presses *Verify*, and at the end *Approve* |
| 2. Frontend file | `src/pages/ReviewPage.tsx` |
| 3. Function | `verify`; `ApproveDialog` → `act('approve')` |
| 4. Components and hooks | `SectionPanel`, `ReportPanel`, `ApproveDialog` |
| 5. Frontend service | `api.post` |
| 6. Endpoint | `POST /echomaps/:id/review`, then `/approve` |
| 7. Backend route | `server/routes/maps.ts` |
| 8. Business logic | `maps.reviewSection`, `maps.approve`: all seven sections verified and no open flag; then `ensureTopic`, `queueLesson` |
| 9. Database | `echomap_versions`, `approval_logs`, `topics`, `practice_questions`, `lesson_compilations`, `notifications`, all in one transaction |
| 10. Response | The approved map |
| 11. Frontend processing | The page shows it as closed |
| 12. What the person sees | "Approved", with name and time. Students receive the lesson on their next refresh |

**Breaks at:** Nothing up to approval. Recording follows in the next flow.

### 9.6 Recordings are made after approval

| Step | |
|---|---|
| 1. What the person does | Starts by itself after approval, or with *Make recordings* |
| 2. Frontend file | `src/components/echomap/AudioPanel.tsx` |
| 3. Function | `make`; reload every 3 seconds while preparing |
| 4. Components and hooks | `useResource` |
| 5. Frontend service | `api.get`, `api.post` |
| 6. Endpoint | `GET /audio/:id`, `POST /audio/:id/generate`, `GET /audio/files/:id` |
| 7. Backend route | `server/routes/audio.ts` |
| 8. Business logic | `LessonJobs`: `compileLesson` → `segmentsOf` → Sarvam, then Bhashini → storage |
| 9. Database | `lesson_compilations`, `audio_assets`; files in the `lesson-audio` bucket or a local folder |
| 10. Response | State, counts and pieces per language |
| 11. Frontend processing | The panel lists what is ready |
| 12. What the person sees | "Ready", "preparing" or "text only", and a player for each piece |

**Breaks at:** At the speech service: no key is set, so pieces are marked *unavailable* and students hear their device's voice. Real recordings are UNVERIFIED.

### 9.7 Teacher opens the dashboard

| Step | |
|---|---|
| 1. What the person does | Signs in or opens `/` |
| 2. Frontend file | `src/pages/DashboardPage.tsx` |
| 3. Function | `useResource`, `useLive` every 15 seconds |
| 4. Components and hooks | `StudentTable`, `MapList`, `SampleNote` |
| 5. Frontend service | `api.get` |
| 6. Endpoint | `GET /teacher/dashboard` |
| 7. Backend route | `server/routes/students.ts`, `dashboardRoutes` |
| 8. Business logic | Counts everything at one moment; `statuses` finds who needs basics |
| 9. Database | `echomap_library`, `student_profiles`, `topic_completions`, `progress_events`, `student_questions`, `assignments`, `audit_log` |
| 10. Response | One object with counts and lists |
| 11. Frontend processing | Draws them; server sentences are translated |
| 12. What the person sees | Counts, students, recent work and activity |

**Breaks at:** Nothing.

### 9.8 Teacher searches the library

| Step | |
|---|---|
| 1. What the person does | Types in the search box or changes a filter |
| 2. Frontend file | `src/pages/LibraryPage.tsx` |
| 3. Function | `set`, `setParams` after 200 ms |
| 4. Components and hooks | `Results`, `Badge` |
| 5. Frontend service | `api.get` |
| 6. Endpoint | `GET /echomaps`, `/echomaps/filters` |
| 7. Backend route | `server/routes/maps.ts` |
| 8. Business logic | `findMaps`: a number means a chapter, words search topic and chapter |
| 9. Database | View `echomap_library` |
| 10. Response | One page of results with the total |
| 11. Frontend processing | The old list stays until the new one arrives |
| 12. What the person sees | The matching EchoMaps and page buttons |

**Breaks at:** Nothing.

### 9.9 Teacher looks at a student and decides a learning status

| Step | |
|---|---|
| 1. What the person does | Opens a student, presses *Agree* or *Change* |
| 2. Frontend file | `src/pages/StudentPage.tsx` |
| 3. Function | `decide` in `LearningPanel` |
| 4. Components and hooks | `LearningPanel`, `StatusDialog` |
| 5. Frontend service | `api.get`, `api.post` |
| 6. Endpoint | `GET /teacher/students/:id/progress`, `POST …/status` |
| 7. Backend route | `server/routes/students.ts` |
| 8. Business logic | `learningOf` → `suggestStatus`; another choice than the suggestion needs a reason |
| 9. Database | Reads `progress_events`, `learning_sessions`, `student_concept_mastery`; writes `learning_status_decisions`, `audit_log` |
| 10. Response | The refreshed learning record |
| 11. Frontend processing | `setData` replaces the panel's data |
| 12. What the person sees | The chosen status with name, time and reason |

**Breaks at:** Nothing.

### 9.10 Teacher gives a student a PIN

| Step | |
|---|---|
| 1. What the person does | Presses *New PIN* |
| 2. Frontend file | `src/components/students/PinDialog.tsx` |
| 3. Function | `make` |
| 4. Components and hooks | `Dialog` |
| 5. Frontend service | `api.post` |
| 6. Endpoint | `POST /teacher/students/:id/pin` |
| 7. Backend route | `server/routes/students.ts` |
| 8. Business logic | `StudentAccess.setPin`: random PIN, mixed with a secret into the real password; old sessions end |
| 9. Database | `student_access`, `student_sessions`, `audit_log`, and Supabase Auth |
| 10. Response | The student's code and PIN, once |
| 11. Frontend processing | Kept only in the window's state |
| 12. What the person sees | The code and PIN. After closing, the PIN cannot be shown again |

**Breaks at:** Nothing. Worked on the hosted database on 23 December.

### 9.11 Teacher sets an assignment

| Step | |
|---|---|
| 1. What the person does | Presses *New assignment* and *Assign* |
| 2. Frontend file | `src/pages/AssignmentsPage.tsx` |
| 3. Function | `submit` in `AssignmentDialog` |
| 4. Components and hooks | `Dialog`, `Field` |
| 5. Frontend service | `api.post` |
| 6. Endpoint | `POST /teacher/assignments` |
| 7. Backend route | `server/routes/assignments.ts` |
| 8. Business logic | `check`: topics exist, date is real, students are the teacher's own |
| 9. Database | `assignments`, `assignment_students`, `audit_log` |
| 10. Response | The new assignment |
| 11. Frontend processing | The list reloads |
| 12. What the person sees | The assignment under *Open*, with nobody handed in yet |

**Breaks at:** **After step 9.** The student never sees it: the Student Portal has no assignment page and the server has no route for handing work in.

### 9.12 Teacher answers a question

| Step | |
|---|---|
| 1. What the person does | Writes a reply and presses *Save* |
| 2. Frontend file | `src/pages/QuestionsPage.tsx` |
| 3. Function | `send` in `AnswerForm` |
| 4. Components and hooks | `Field`, `Button` |
| 5. Frontend service | `api.post` |
| 6. Endpoint | `POST /teacher/questions/:id/reply` |
| 7. Backend route | `server/routes/students.ts` |
| 8. Business logic | `reply` in `repositories/questions.ts` |
| 9. Database | `teacher_replies`; status in `student_questions`; `audit_log` |
| 10. Response | The question with its replies |
| 11. Frontend processing | The list reloads |
| 12. What the person sees | The question under *Answered*. The student sees it at the next sync, on Dashboard and Learning Twin |

**Breaks at:** Nothing. The teacher must open or reload the page to see new questions, because it does not refresh by itself.

### 9.13 Teacher changes settings

| Step | |
|---|---|
| 1. What the person does | Changes a field and presses *Save* |
| 2. Frontend file | `src/pages/GeneralSettingsPage.tsx` |
| 3. Function | `submit` in `EditCard` |
| 4. Components and hooks | `EditCard`, `Choice`, `Check` |
| 5. Frontend service | `api.patch` |
| 6. Endpoint | `PATCH /me` |
| 7. Backend route | `server/routes/account.ts` |
| 8. Business logic | `profileSchema` accepts only allowed fields; `changedKeys` |
| 9. Database | `profiles`, `teacher_profiles`, `audit_log` |
| 10. Response | The updated teacher |
| 11. Frontend processing | `setTeacher`; effects in `App` apply theme, text size and so on |
| 12. What the person sees | The change at once, with a confirmation |

**Breaks at:** Nothing.

### 9.14 Student signs in

| Step | |
|---|---|
| 1. What the person does | Enters ID and PIN and presses *Sign in* |
| 2. Frontend file | `src/pages/LoginPage.tsx` |
| 3. Function | `submit`, `toCode` |
| 4. Components and hooks | `PageHeader`, `FlowButton`, `AssistBar` |
| 5. Frontend service | `signIn` in `services/sync.ts` → `api.post` |
| 6. Endpoint | `POST /auth/login` |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `StudentAccess.signIn`: counts the try first, waits after 5 mistakes, stops at 20 |
| 9. Database | `student_access`, `student_sessions`, `student_events`, and Supabase Auth |
| 10. Response | The student's profile, and an HttpOnly cookie |
| 11. Frontend processing | `sessionStore` is set; `openStudent` loads the catalogue and record |
| 12. What the person sees | "You are signed in", spoken, then the dashboard |

**Breaks at:** Nothing.

### 9.15 Student opens a lesson

| Step | |
|---|---|
| 1. What the person does | Chooses a topic |
| 2. Frontend file | `src/pages/LessonPage.tsx` |
| 3. Function | `Load` → `loadLesson`; `learn.open` |
| 4. Components and hooks | `LessonView`, `useCatalogue`, `useRecord` |
| 5. Frontend service | `services/lessons.ts`: saved copy first, then `api.get` |
| 6. Endpoint | `GET /lessons/:topicId/:part`, three times |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `Libraries.current`, `library.part`: approved content only |
| 9. Database | `echomaps`, `echomap_versions`, `audio_assets`, as role `portal_student` |
| 10. Response | Three parts with one version number |
| 11. Frontend processing | `toLesson` turns them into screen models |
| 12. What the person sees | The lesson at the place where the student stopped |

**Breaks at:** Without internet and without a saved copy: a page explains it and offers *Offline Lessons*.

### 9.16 Student listens to a lesson

| Step | |
|---|---|
| 1. What the person does | Presses *Play the lesson* |
| 2. Frontend file | `src/components/Player.tsx` |
| 3. Function | `play` → `audio.play` |
| 4. Components and hooks | `useAudio`, `useGuideLayer` |
| 5. Frontend service | `audio/manager.ts` → `audio/engine.ts`; `recordings.ts` |
| 6. Endpoint | `GET /audio/:id`, only if a recording exists |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `LessonJobs.file`, after the database role allows it |
| 9. Database | `audio_assets` |
| 10. Response | The sound file |
| 11. Frontend processing | At the end of a part, `learn.heard` creates an event |
| 12. What the person sees | Speech, with the sentence highlighted; the next part follows |

**Breaks at:** Recordings do not exist yet, so the device's voice reads. UNVERIFIED on phones.

### 9.17 Student explores a graph

| Step | |
|---|---|
| 1. What the person does | Presses *Hear the whole graph*, or builds a graph and compares it |
| 2. Frontend file | `src/explore/GraphExplorer.tsx` |
| 3. Function | `whole`, `guide`, `go`, `compare` |
| 4. Components and hooks | `Explorer`, `Plot` |
| 5. Frontend service | `audio`; `compareGraphs` and `pitch` from `shared/graph.ts` |
| 6. Endpoint | None at once; the events go with the next sync |
| 7. Backend route | `POST /sync`, later |
| 8. Business logic | `Sync.receive` checks the graph and compares it again |
| 9. Database | `student_events` |
| 10. Response | Result per event |
| 11. Frontend processing | `confirm` moves the event to the confirmed record |
| 12. What the person sees | Rising and falling notes, and at most three hints |

**Breaks at:** Nothing. The activity runs on the device.

### 9.18 Student answers a question

| Step | |
|---|---|
| 1. What the person does | Presses an option, a number key, or says the answer |
| 2. Frontend file | `src/components/Quiz.tsx` |
| 3. Function | `choose` |
| 4. Components and hooks | `Ask`; voice through `useCommandRunner` → `matchOption` |
| 5. Frontend service | `learn.answer` in `learning/record.ts` → outbox → `sync.ts` |
| 6. Endpoint | `POST /sync`, about 1.5 seconds later |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `Sync.receive`: decides again whether it is right and which idea it tests |
| 9. Database | `student_events`, `progress_events`, `learning_sessions`, `student_concept_mastery`, `topic_completions` |
| 10. Response | *saved*, *duplicate* or *rejected* for each event |
| 11. Frontend processing | The record already changed at once; it is confirmed when the event comes back |
| 12. What the person sees | "Correct" or "Not quite" at once, spoken and shown. The teacher sees it within about 15 seconds |

**Breaks at:** Nothing.

### 9.19 Student uses Concept Rescue

| Step | |
|---|---|
| 1. What the person does | Presses *Get help with …* after mistakes |
| 2. Frontend file | `src/pages/RescuePages.tsx` |
| 3. Function | `ConceptPage` → `Rescue`; `learn.startRescue`, `learn.practised` |
| 4. Components and hooks | `WithLesson`, `Quiz`, `AskPanel`; `missingFor` finds the idea |
| 5. Frontend service | `loadLesson`; then the outbox |
| 6. Endpoint | `POST /sync` |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `Sync` records the rescue; the repeated question decides whether it is solved |
| 9. Database | `student_events`, `learning_sessions` (kind `rescue`) |
| 10. Response | Result per event |
| 11. Frontend processing | `?recheck=` opens the same question again |
| 12. What the person sees | A mini-lesson, practice, and the way back. The teacher sees the gap and whether it closed |

**Breaks at:** If no approved lesson covers the missing idea, only the reason, any practice questions and *Ask a question* are offered.

### 9.20 Student asks a question

| Step | |
|---|---|
| 1. What the person does | Types or says a question and presses *Send* |
| 2. Frontend file | `src/components/AskPanel.tsx` |
| 3. Function | `submit` → `run` |
| 4. Components and hooks | `dictate` for speech; `useQuestions` |
| 5. Frontend service | `ask` in `services/questions.ts` |
| 6. Endpoint | `POST /questions` |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `route` in `student/answers.ts`: approved passages, off the subject, or teacher |
| 9. Database | `student_questions`, `ai_attempts`, `notifications` |
| 10. Response | The question with its route and any approved text |
| 11. Frontend processing | Saved on the device |
| 12. What the person sees | Approved words, or "your question went to your teacher" |

**Breaks at:** At step 8 without an AI key: every question goes to the teacher. That is safe and intended. Answers chosen by a real AI are UNVERIFIED.

### 9.21 Student gives a voice command

| Step | |
|---|---|
| 1. What the person does | Presses *Speak* and says "open Science" |
| 2. Frontend file | `src/components/layout/AssistBar.tsx` |
| 3. Function | `startListening` → `listen` |
| 4. Components and hooks | `useCommandRunner` |
| 5. Frontend service | `voice/recognition.ts`; `api.hear` with a speech service |
| 6. Endpoint | `POST /voice`, or none with the browser's recognition |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `sarvamHearing`; the sound is not stored |
| 9. Database | None |
| 10. Response | The heard text |
| 11. Frontend processing | `parseCommand` finds the command |
| 12. What the person sees | The Science page opens. Otherwise it says what it heard and suggests *Help* |

**Breaks at:** The speech-service path is UNVERIFIED. The browser path needs a browser with speech recognition and usually the internet.

### 9.22 Student saves a lesson for offline use

| Step | |
|---|---|
| 1. What the person does | Presses *Download* |
| 2. Frontend file | `src/pages/OfflinePage.tsx` |
| 3. Function | `get` → `download` |
| 4. Components and hooks | `useDownloads`, `useOnline` |
| 5. Frontend service | `services/downloads.ts` → `api.get`, `api.file` |
| 6. Endpoint | `GET /lessons/:topicId/:part`, `GET /audio/:id` |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | As when opening a lesson |
| 9. Database | As when opening a lesson. On the device: IndexedDB `parts`, `downloads` |
| 10. Response | Three parts, then recordings |
| 11. Frontend processing | Progress is saved after each step, so it can pause |
| 12. What the person sees | "… is saved. You can open it without the internet." |

**Breaks at:** Nothing in the browser check of 23 December. It needs https or `localhost`.

### 9.23 Work done offline reaches the teacher

| Step | |
|---|---|
| 1. What the person does | The internet returns, or the student presses *Sync now* |
| 2. Frontend file | `src/services/sync.ts` |
| 3. Function | `sync` → `exchange` |
| 4. Components and hooks | `useSync` on the Offline page |
| 5. Frontend service | Itself; events wait in IndexedDB `outbox` |
| 6. Endpoint | `PATCH /me`, `POST /sync`, `GET /events` |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `Sync.receive` with a lock per student; known event ids add nothing |
| 9. Database | `student_events` and the teacher's learning tables |
| 10. Response | Results, then every event since the last known one |
| 11. Frontend processing | `confirm` and `settle` empty the outbox |
| 12. What the person sees | "Synced. Your work is saved on the server" |

**Breaks at:** Nothing.

### 9.24 Student opens My Learning Twin

| Step | |
|---|---|
| 1. What the person does | Opens *My Learning Twin* |
| 2. Frontend file | `src/pages/TwinPage.tsx` |
| 3. Function | `strengths`, `gaps`, `improvements`, `recommend`, `formatUse` |
| 4. Components and hooks | `Bar`, `TeacherPanel`, `useRecord` |
| 5. Frontend service | `learning/insights.ts` |
| 6. Endpoint | None for progress; opening a reply sends `POST /questions/:id/seen` |
| 7. Backend route | `server/routes/student.ts`, for *seen* only |
| 8. Business logic | Sets `seen_at` |
| 9. Database | `student_questions` |
| 10. Response | The question |
| 11. Frontend processing | The *new reply* mark disappears |
| 12. What the person sees | Progress, strong and weak ideas, suggestions with reasons, replies |

**Breaks at:** Nothing. The page calculates on the device and does not call `GET /twin`.

### 9.25 Student signs out

| Step | |
|---|---|
| 1. What the person does | Presses *Sign out* |
| 2. Frontend file | `src/pages/SettingsPage.tsx` |
| 3. Function | `leave` |
| 4. Components and hooks | `Dialog` if work is waiting |
| 5. Frontend service | `sync`, `signOut`, `forgetRecord` |
| 6. Endpoint | `POST /sync`, `POST /auth/logout` |
| 7. Backend route | `server/routes/student.ts` |
| 8. Business logic | `StudentAccess.signOut` |
| 9. Database | The row in `student_sessions` is removed |
| 10. Response | OK, and the cookie is cleared |
| 11. Frontend processing | The record is removed from the device if everything was sent |
| 12. What the person sees | The sign-in page |

**Breaks at:** Offline, the server is told later.


## 10. Inventory of all files

All 248 tracked files. Each name links to its explanation above.

| File | Lines | Used by |
|---|---:|---:|
| [README.md](#readmemd) | 1 | – |
| [echoshala-student-portal/.gitignore](#echoshala-student-portalgitignore) | 4 | – |
| [echoshala-student-portal/README.md](#echoshala-student-portalreadmemd) | 79 | – |
| [echoshala-student-portal/docs/SCREEN_READER_TEST.md](#echoshala-student-portaldocsscreen_reader_testmd) | 49 | – |
| [echoshala-student-portal/drafts/README.md](#echoshala-student-portaldraftsreadmemd) | 5 | – |
| [echoshala-student-portal/drafts/concepts.ts](#echoshala-student-portaldraftsconceptsts) | 87 | – |
| [echoshala-student-portal/drafts/lessons.ts](#echoshala-student-portaldraftslessonsts) | 263 | – |
| [echoshala-student-portal/drafts/types.ts](#echoshala-student-portaldraftstypests) | 61 | 2 |
| [echoshala-student-portal/eslint.config.js](#echoshala-student-portaleslintconfigjs) | 22 | – |
| [echoshala-student-portal/index.html](#echoshala-student-portalindexhtml) | 23 | – |
| [echoshala-student-portal/package-lock.json](#echoshala-student-portalpackage-lockjson) | 3271 | – |
| [echoshala-student-portal/package.json](#echoshala-student-portalpackagejson) | 37 | – |
| [echoshala-student-portal/public/favicon.svg](#echoshala-student-portalpublicfaviconsvg) | 1 | – |
| [echoshala-student-portal/scripts/sw.js](#echoshala-student-portalscriptsswjs) | 23 | – |
| [echoshala-student-portal/src/App.tsx](#echoshala-student-portalsrcapptsx) | 83 | 1 |
| [echoshala-student-portal/src/assets/echoshala-logo.jpeg](#echoshala-student-portalsrcassetsechoshala-logojpeg) | image | 1 |
| [echoshala-student-portal/src/audio/engine.ts](#echoshala-student-portalsrcaudioenginets) | 105 | 3 |
| [echoshala-student-portal/src/audio/index.ts](#echoshala-student-portalsrcaudioindexts) | 23 | 23 |
| [echoshala-student-portal/src/audio/manager.ts](#echoshala-student-portalsrcaudiomanagerts) | 138 | 5 |
| [echoshala-student-portal/src/audio/sentences.ts](#echoshala-student-portalsrcaudiosentencests) | 2 | 4 |
| [echoshala-student-portal/src/components/AskPanel.tsx](#echoshala-student-portalsrccomponentsaskpaneltsx) | 88 | 2 |
| [echoshala-student-portal/src/components/Player.tsx](#echoshala-student-portalsrccomponentsplayertsx) | 79 | 1 |
| [echoshala-student-portal/src/components/Quiz.tsx](#echoshala-student-portalsrccomponentsquiztsx) | 128 | 3 |
| [echoshala-student-portal/src/components/StudentFeedback.tsx](#echoshala-student-portalsrccomponentsstudentfeedbacktsx) | 19 | 2 |
| [echoshala-student-portal/src/components/TeacherPanel.tsx](#echoshala-student-portalsrccomponentsteacherpaneltsx) | 44 | 1 |
| [echoshala-student-portal/src/components/layout/AppShell.tsx](#echoshala-student-portalsrccomponentslayoutappshelltsx) | 55 | 1 |
| [echoshala-student-portal/src/components/layout/AssistBar.tsx](#echoshala-student-portalsrccomponentslayoutassistbartsx) | 115 | 2 |
| [echoshala-student-portal/src/components/layout/HelpDialog.tsx](#echoshala-student-portalsrccomponentslayouthelpdialogtsx) | 44 | 1 |
| [echoshala-student-portal/src/components/layout/sections.ts](#echoshala-student-portalsrccomponentslayoutsectionsts) | 7 | 2 |
| [echoshala-student-portal/src/components/layout/useCommandRunner.ts](#echoshala-student-portalsrccomponentslayoutusecommandrunnerts) | 52 | 1 |
| [echoshala-student-portal/src/components/ui/AvatarStack.tsx](#echoshala-student-portalsrccomponentsuiavatarstacktsx) | 24 | 1 |
| [echoshala-student-portal/src/components/ui/Button.tsx](#echoshala-student-portalsrccomponentsuibuttontsx) | 5 | 20 |
| [echoshala-student-portal/src/components/ui/Dialog.tsx](#echoshala-student-portalsrccomponentsuidialogtsx) | 24 | 4 |
| [echoshala-student-portal/src/components/ui/FlowButton.tsx](#echoshala-student-portalsrccomponentsuiflowbuttontsx) | 28 | 2 |
| [echoshala-student-portal/src/components/ui/LinkCard.tsx](#echoshala-student-portalsrccomponentsuilinkcardtsx) | 12 | 4 |
| [echoshala-student-portal/src/components/ui/Logo.tsx](#echoshala-student-portalsrccomponentsuilogotsx) | 14 | 2 |
| [echoshala-student-portal/src/components/ui/PageHeader.tsx](#echoshala-student-portalsrccomponentsuipageheadertsx) | 21 | 8 |
| [echoshala-student-portal/src/components/ui/bits.tsx](#echoshala-student-portalsrccomponentsuibitstsx) | 49 | 17 |
| [echoshala-student-portal/src/components/ui/buttonStyles.ts](#echoshala-student-portalsrccomponentsuibuttonstylests) | 7 | 5 |
| [echoshala-student-portal/src/content/adapt.ts](#echoshala-student-portalsrccontentadaptts) | 72 | 2 |
| [echoshala-student-portal/src/content/catalogue.ts](#echoshala-student-portalsrccontentcataloguets) | 24 | 13 |
| [echoshala-student-portal/src/content/titles.ts](#echoshala-student-portalsrccontenttitlests) | 13 | 1 |
| [echoshala-student-portal/src/content/types.ts](#echoshala-student-portalsrccontenttypests) | 51 | 43 |
| [echoshala-student-portal/src/explore/DiagramExplorer.tsx](#echoshala-student-portalsrcexplorediagramexplorertsx) | 155 | 1 |
| [echoshala-student-portal/src/explore/EquationExplorer.tsx](#echoshala-student-portalsrcexploreequationexplorertsx) | 164 | 1 |
| [echoshala-student-portal/src/explore/Explorer.tsx](#echoshala-student-portalsrcexploreexplorertsx) | 41 | 1 |
| [echoshala-student-portal/src/explore/GraphExplorer.tsx](#echoshala-student-portalsrcexploregraphexplorertsx) | 147 | 1 |
| [echoshala-student-portal/src/explore/TableExplorer.tsx](#echoshala-student-portalsrcexploretableexplorertsx) | 86 | 1 |
| [echoshala-student-portal/src/explore/art.tsx](#echoshala-student-portalsrcexplorearttsx) | 61 | 1 |
| [echoshala-student-portal/src/i18n/index.ts](#echoshala-student-portalsrci18nindexts) | 47 | 28 |
| [echoshala-student-portal/src/index.css](#echoshala-student-portalsrcindexcss) | 111 | 1 |
| [echoshala-student-portal/src/learning/chemistry.ts](#echoshala-student-portalsrclearningchemistryts) | 34 | 3 |
| [echoshala-student-portal/src/learning/insights.ts](#echoshala-student-portalsrclearninginsightsts) | 61 | 9 |
| [echoshala-student-portal/src/learning/milestones.ts](#echoshala-student-portalsrclearningmilestonests) | 19 | 2 |
| [echoshala-student-portal/src/learning/record.ts](#echoshala-student-portalsrclearningrecordts) | 118 | 19 |
| [echoshala-student-portal/src/learning/spokenMath.ts](#echoshala-student-portalsrclearningspokenmathts) | 36 | 2 |
| [echoshala-student-portal/src/learning/summary.ts](#echoshala-student-portalsrclearningsummaryts) | 23 | 3 |
| [echoshala-student-portal/src/main.tsx](#echoshala-student-portalsrcmaintsx) | 11 | – |
| [echoshala-student-portal/src/pages/DashboardPage.tsx](#echoshala-student-portalsrcpagesdashboardpagetsx) | 75 | 1 |
| [echoshala-student-portal/src/pages/LearnPages.tsx](#echoshala-student-portalsrcpageslearnpagestsx) | 102 | 1 |
| [echoshala-student-portal/src/pages/LessonPage.tsx](#echoshala-student-portalsrcpageslessonpagetsx) | 121 | 1 |
| [echoshala-student-portal/src/pages/LoginPage.tsx](#echoshala-student-portalsrcpagesloginpagetsx) | 172 | 1 |
| [echoshala-student-portal/src/pages/OfflinePage.tsx](#echoshala-student-portalsrcpagesofflinepagetsx) | 97 | 1 |
| [echoshala-student-portal/src/pages/RescuePages.tsx](#echoshala-student-portalsrcpagesrescuepagestsx) | 154 | 1 |
| [echoshala-student-portal/src/pages/SettingsPage.tsx](#echoshala-student-portalsrcpagessettingspagetsx) | 104 | 1 |
| [echoshala-student-portal/src/pages/TwinPage.tsx](#echoshala-student-portalsrcpagestwinpagetsx) | 76 | 1 |
| [echoshala-student-portal/src/services/api.ts](#echoshala-student-portalsrcservicesapits) | 52 | 11 |
| [echoshala-student-portal/src/services/config.ts](#echoshala-student-portalsrcservicesconfigts) | 10 | 4 |
| [echoshala-student-portal/src/services/downloads.ts](#echoshala-student-portalsrcservicesdownloadsts) | 72 | 4 |
| [echoshala-student-portal/src/services/haptics.ts](#echoshala-student-portalsrcserviceshapticsts) | 5 | 7 |
| [echoshala-student-portal/src/services/idb.ts](#echoshala-student-portalsrcservicesidbts) | 34 | 6 |
| [echoshala-student-portal/src/services/ids.ts](#echoshala-student-portalsrcservicesidsts) | 8 | 3 |
| [echoshala-student-portal/src/services/lessons.ts](#echoshala-student-portalsrcserviceslessonsts) | 36 | 4 |
| [echoshala-student-portal/src/services/library.ts](#echoshala-student-portalsrcserviceslibraryts) | 30 | 3 |
| [echoshala-student-portal/src/services/online.ts](#echoshala-student-portalsrcservicesonlinets) | 3 | 6 |
| [echoshala-student-portal/src/services/questions.ts](#echoshala-student-portalsrcservicesquestionsts) | 23 | 6 |
| [echoshala-student-portal/src/services/recordings.ts](#echoshala-student-portalsrcservicesrecordingsts) | 12 | 3 |
| [echoshala-student-portal/src/services/sync.ts](#echoshala-student-portalsrcservicessyncts) | 96 | 5 |
| [echoshala-student-portal/src/shared.ts](#echoshala-student-portalsrcsharedts) | 3 | 25 |
| [echoshala-student-portal/src/state/createStore.ts](#echoshala-student-portalsrcstatecreatestorets) | 21 | 15 |
| [echoshala-student-portal/src/state/settings.ts](#echoshala-student-portalsrcstatesettingsts) | 47 | 21 |
| [echoshala-student-portal/src/voice/commands.ts](#echoshala-student-portalsrcvoicecommandsts) | 44 | 3 |
| [echoshala-student-portal/src/voice/dictation.ts](#echoshala-student-portalsrcvoicedictationts) | 9 | 2 |
| [echoshala-student-portal/src/voice/guide.ts](#echoshala-student-portalsrcvoiceguidets) | 52 | 17 |
| [echoshala-student-portal/src/voice/recognition.ts](#echoshala-student-portalsrcvoicerecognitionts) | 71 | 2 |
| [echoshala-student-portal/src/voice/tapGuide.ts](#echoshala-student-portalsrcvoicetapguidets) | 79 | 1 |
| [echoshala-student-portal/tests/core.test.ts](#echoshala-student-portaltestscoretestts) | 105 | – |
| [echoshala-student-portal/tests/student.test.ts](#echoshala-student-portaltestsstudenttestts) | 208 | – |
| [echoshala-student-portal/tsconfig.app.json](#echoshala-student-portaltsconfigappjson) | 26 | – |
| [echoshala-student-portal/tsconfig.json](#echoshala-student-portaltsconfigjson) | 7 | – |
| [echoshala-student-portal/tsconfig.node.json](#echoshala-student-portaltsconfignodejson) | 23 | – |
| [echoshala-student-portal/tsconfig.test.json](#echoshala-student-portaltsconfigtestjson) | 6 | – |
| [echoshala-student-portal/vite.config.ts](#echoshala-student-portalviteconfigts) | 25 | – |
| [echoshala-teacher-portal/.env.example](#echoshala-teacher-portalenvexample) | 60 | – |
| [echoshala-teacher-portal/.gitignore](#echoshala-teacher-portalgitignore) | 30 | – |
| [echoshala-teacher-portal/README.md](#echoshala-teacher-portalreadmemd) | 155 | – |
| [echoshala-teacher-portal/docs/API.md](#echoshala-teacher-portaldocsapimd) | 158 | – |
| [echoshala-teacher-portal/docs/BACKEND_AUDIT.md](#echoshala-teacher-portaldocsbackend_auditmd) | 133 | – |
| [echoshala-teacher-portal/docs/DATABASE.md](#echoshala-teacher-portaldocsdatabasemd) | 83 | – |
| [echoshala-teacher-portal/docs/DEPLOYMENT.md](#echoshala-teacher-portaldocsdeploymentmd) | 60 | – |
| [echoshala-teacher-portal/docs/PROGRESS.md](#echoshala-teacher-portaldocsprogressmd) | 74 | – |
| [echoshala-teacher-portal/docs/STUDENT_AUDIT.md](#echoshala-teacher-portaldocsstudent_auditmd) | 97 | – |
| [echoshala-teacher-portal/docs/STUDENT_BACKEND.md](#echoshala-teacher-portaldocsstudent_backendmd) | 117 | – |
| [echoshala-teacher-portal/docs/TEACHER_WORKFLOW.md](#echoshala-teacher-portaldocsteacher_workflowmd) | 53 | – |
| [echoshala-teacher-portal/docs/TESTING.md](#echoshala-teacher-portaldocstestingmd) | 36 | – |
| [echoshala-teacher-portal/docs/openapi.json](#echoshala-teacher-portaldocsopenapijson) | 28914 | – |
| [echoshala-teacher-portal/eslint.config.js](#echoshala-teacher-portaleslintconfigjs) | 22 | – |
| [echoshala-teacher-portal/index.html](#echoshala-teacher-portalindexhtml) | 21 | – |
| [echoshala-teacher-portal/package-lock.json](#echoshala-teacher-portalpackage-lockjson) | 5873 | – |
| [echoshala-teacher-portal/package.json](#echoshala-teacher-portalpackagejson) | 61 | – |
| [echoshala-teacher-portal/public/favicon.svg](#echoshala-teacher-portalpublicfaviconsvg) | 1 | – |
| [echoshala-teacher-portal/server/ai/pipeline.ts](#echoshala-teacher-portalserveraipipelinets) | 105 | 5 |
| [echoshala-teacher-portal/server/ai/provider.ts](#echoshala-teacher-portalserveraiproviderts) | 67 | 10 |
| [echoshala-teacher-portal/server/app.ts](#echoshala-teacher-portalserverappts) | 154 | 4 |
| [echoshala-teacher-portal/server/auth.ts](#echoshala-teacher-portalserverauthts) | 108 | 6 |
| [echoshala-teacher-portal/server/checker.ts](#echoshala-teacher-portalservercheckerts) | 155 | 3 |
| [echoshala-teacher-portal/server/config.ts](#echoshala-teacher-portalserverconfigts) | 46 | 3 |
| [echoshala-teacher-portal/server/context.ts](#echoshala-teacher-portalservercontextts) | 45 | 10 |
| [echoshala-teacher-portal/server/data/chapters.ts](#echoshala-teacher-portalserverdatachaptersts) | 15 | 3 |
| [echoshala-teacher-portal/server/data/ids.ts](#echoshala-teacher-portalserverdataidsts) | 7 | 8 |
| [echoshala-teacher-portal/server/data/registrations.ts](#echoshala-teacher-portalserverdataregistrationsts) | 69 | 3 |
| [echoshala-teacher-portal/server/data/samples.ts](#echoshala-teacher-portalserverdatasamplests) | 308 | 7 |
| [echoshala-teacher-portal/server/data/seed.ts](#echoshala-teacher-portalserverdataseedts) | 122 | 6 |
| [echoshala-teacher-portal/server/db/database.ts](#echoshala-teacher-portalserverdbdatabasets) | 85 | 30 |
| [echoshala-teacher-portal/server/db/manage.ts](#echoshala-teacher-portalserverdbmanagets) | 18 | – |
| [echoshala-teacher-portal/server/db/migrate.ts](#echoshala-teacher-portalserverdbmigratets) | 21 | 5 |
| [echoshala-teacher-portal/server/demo-signup.ts](#echoshala-teacher-portalserverdemo-signupts) | 10 | – |
| [echoshala-teacher-portal/server/errors.ts](#echoshala-teacher-portalservererrorsts) | 18 | 15 |
| [echoshala-teacher-portal/server/identity.ts](#echoshala-teacher-portalserveridentityts) | 103 | 10 |
| [echoshala-teacher-portal/server/index.ts](#echoshala-teacher-portalserverindexts) | 26 | – |
| [echoshala-teacher-portal/server/jobs.ts](#echoshala-teacher-portalserverjobsts) | 115 | 4 |
| [echoshala-teacher-portal/server/language.test.ts](#echoshala-teacher-portalserverlanguagetestts) | 104 | – |
| [echoshala-teacher-portal/server/lessons.ts](#echoshala-teacher-portalserverlessonsts) | 191 | 4 |
| [echoshala-teacher-portal/server/maps.ts](#echoshala-teacher-portalservermapsts) | 144 | 4 |
| [echoshala-teacher-portal/server/materials.ts](#echoshala-teacher-portalservermaterialsts) | 27 | 1 |
| [echoshala-teacher-portal/server/openapi.ts](#echoshala-teacher-portalserveropenapits) | 18 | – |
| [echoshala-teacher-portal/server/portal.test.ts](#echoshala-teacher-portalserverportaltestts) | 493 | – |
| [echoshala-teacher-portal/server/prefix.ts](#echoshala-teacher-portalserverprefixts) | 1 | 2 |
| [echoshala-teacher-portal/server/report.ts](#echoshala-teacher-portalserverreportts) | 29 | 1 |
| [echoshala-teacher-portal/server/repositories/activity.ts](#echoshala-teacher-portalserverrepositoriesactivityts) | 50 | 10 |
| [echoshala-teacher-portal/server/repositories/assignments.ts](#echoshala-teacher-portalserverrepositoriesassignmentsts) | 47 | 2 |
| [echoshala-teacher-portal/server/repositories/learning.ts](#echoshala-teacher-portalserverrepositorieslearningts) | 88 | 5 |
| [echoshala-teacher-portal/server/repositories/maps.ts](#echoshala-teacher-portalserverrepositoriesmapsts) | 126 | 4 |
| [echoshala-teacher-portal/server/repositories/questions.ts](#echoshala-teacher-portalserverrepositoriesquestionsts) | 49 | 1 |
| [echoshala-teacher-portal/server/repositories/review.ts](#echoshala-teacher-portalserverrepositoriesreviewts) | 62 | 4 |
| [echoshala-teacher-portal/server/repositories/students.ts](#echoshala-teacher-portalserverrepositoriesstudentsts) | 60 | 5 |
| [echoshala-teacher-portal/server/repositories/teachers.ts](#echoshala-teacher-portalserverrepositoriesteachersts) | 36 | 6 |
| [echoshala-teacher-portal/server/routes/account.ts](#echoshala-teacher-portalserverroutesaccountts) | 132 | 2 |
| [echoshala-teacher-portal/server/routes/assignments.ts](#echoshala-teacher-portalserverroutesassignmentsts) | 58 | 1 |
| [echoshala-teacher-portal/server/routes/audio.ts](#echoshala-teacher-portalserverroutesaudiots) | 28 | 1 |
| [echoshala-teacher-portal/server/routes/demo.ts](#echoshala-teacher-portalserverroutesdemots) | 28 | 1 |
| [echoshala-teacher-portal/server/routes/maps.ts](#echoshala-teacher-portalserverroutesmapsts) | 205 | 2 |
| [echoshala-teacher-portal/server/routes/session.ts](#echoshala-teacher-portalserverroutessessionts) | 55 | 1 |
| [echoshala-teacher-portal/server/routes/student.ts](#echoshala-teacher-portalserverroutesstudentts) | 217 | 1 |
| [echoshala-teacher-portal/server/routes/studentApp.ts](#echoshala-teacher-portalserverroutesstudentappts) | 39 | 1 |
| [echoshala-teacher-portal/server/routes/students.ts](#echoshala-teacher-portalserverroutesstudentsts) | 140 | 1 |
| [echoshala-teacher-portal/server/speech.test.ts](#echoshala-teacher-portalserverspeechtestts) | 44 | – |
| [echoshala-teacher-portal/server/speech.ts](#echoshala-teacher-portalserverspeechts) | 96 | 7 |
| [echoshala-teacher-portal/server/storage.ts](#echoshala-teacher-portalserverstoragets) | 48 | 4 |
| [echoshala-teacher-portal/server/student.test.ts](#echoshala-teacher-portalserverstudenttestts) | 400 | – |
| [echoshala-teacher-portal/server/student/access.ts](#echoshala-teacher-portalserverstudentaccessts) | 105 | 5 |
| [echoshala-teacher-portal/server/student/answers.ts](#echoshala-teacher-portalserverstudentanswersts) | 57 | 1 |
| [echoshala-teacher-portal/server/student/events.ts](#echoshala-teacher-portalserverstudenteventsts) | 227 | 1 |
| [echoshala-teacher-portal/server/student/library.ts](#echoshala-teacher-portalserverstudentlibraryts) | 201 | 3 |
| [echoshala-teacher-portal/server/supabase.test.ts](#echoshala-teacher-portalserversupabasetestts) | 65 | – |
| [echoshala-teacher-portal/server/testing.ts](#echoshala-teacher-portalservertestingts) | 77 | 5 |
| [echoshala-teacher-portal/server/worker.ts](#echoshala-teacher-portalserverworkerts) | 40 | 2 |
| [echoshala-teacher-portal/server/workflow.test.ts](#echoshala-teacher-portalserverworkflowtestts) | 291 | – |
| [echoshala-teacher-portal/shared/diff.ts](#echoshala-teacher-portalshareddiffts) | 54 | 4 |
| [echoshala-teacher-portal/shared/echomap.ts](#echoshala-teacher-portalsharedechomapts) | 273 | 32 |
| [echoshala-teacher-portal/shared/graph.ts](#echoshala-teacher-portalsharedgraphts) | 53 | 3 |
| [echoshala-teacher-portal/shared/learning.ts](#echoshala-teacher-portalsharedlearningts) | 19 | 4 |
| [echoshala-teacher-portal/shared/lesson.ts](#echoshala-teacher-portalsharedlessonts) | 54 | 3 |
| [echoshala-teacher-portal/shared/portal.ts](#echoshala-teacher-portalsharedportalts) | 236 | 70 |
| [echoshala-teacher-portal/shared/progress.ts](#echoshala-teacher-portalsharedprogressts) | 18 | 3 |
| [echoshala-teacher-portal/shared/student.ts](#echoshala-teacher-portalsharedstudentts) | 239 | 8 |
| [echoshala-teacher-portal/src/App.tsx](#echoshala-teacher-portalsrcapptsx) | 121 | 1 |
| [echoshala-teacher-portal/src/assets/echoshala-logo.jpeg](#echoshala-teacher-portalsrcassetsechoshala-logojpeg) | image | 1 |
| [echoshala-teacher-portal/src/components/echomap/AudioPanel.tsx](#echoshala-teacher-portalsrccomponentsechomapaudiopaneltsx) | 66 | 1 |
| [echoshala-teacher-portal/src/components/echomap/ChangeList.tsx](#echoshala-teacher-portalsrccomponentsechomapchangelisttsx) | 88 | 1 |
| [echoshala-teacher-portal/src/components/echomap/DecisionDialogs.tsx](#echoshala-teacher-portalsrccomponentsechomapdecisiondialogstsx) | 88 | 1 |
| [echoshala-teacher-portal/src/components/echomap/ItemEditor.tsx](#echoshala-teacher-portalsrccomponentsechomapitemeditortsx) | 121 | 1 |
| [echoshala-teacher-portal/src/components/echomap/ItemView.tsx](#echoshala-teacher-portalsrccomponentsechomapitemviewtsx) | 68 | 1 |
| [echoshala-teacher-portal/src/components/echomap/LessonPreview.tsx](#echoshala-teacher-portalsrccomponentsechomaplessonpreviewtsx) | 31 | 1 |
| [echoshala-teacher-portal/src/components/echomap/MapList.tsx](#echoshala-teacher-portalsrccomponentsechomapmaplisttsx) | 22 | 1 |
| [echoshala-teacher-portal/src/components/echomap/Previews.tsx](#echoshala-teacher-portalsrccomponentsechomappreviewstsx) | 76 | 1 |
| [echoshala-teacher-portal/src/components/echomap/ReportPanel.tsx](#echoshala-teacher-portalsrccomponentsechomapreportpaneltsx) | 40 | 1 |
| [echoshala-teacher-portal/src/components/echomap/SectionPanel.tsx](#echoshala-teacher-portalsrccomponentsechomapsectionpaneltsx) | 84 | 1 |
| [echoshala-teacher-portal/src/components/echomap/fields.ts](#echoshala-teacher-portalsrccomponentsechomapfieldsts) | 129 | 4 |
| [echoshala-teacher-portal/src/components/layout/AppShell.tsx](#echoshala-teacher-portalsrccomponentslayoutappshelltsx) | 98 | 1 |
| [echoshala-teacher-portal/src/components/layout/LanguageSelect.tsx](#echoshala-teacher-portalsrccomponentslayoutlanguageselecttsx) | 26 | 2 |
| [echoshala-teacher-portal/src/components/layout/Notifications.tsx](#echoshala-teacher-portalsrccomponentslayoutnotificationstsx) | 47 | 1 |
| [echoshala-teacher-portal/src/components/layout/ThemeToggle.tsx](#echoshala-teacher-portalsrccomponentslayoutthemetoggletsx) | 27 | 1 |
| [echoshala-teacher-portal/src/components/settings/ActivityList.tsx](#echoshala-teacher-portalsrccomponentssettingsactivitylisttsx) | 26 | 2 |
| [echoshala-teacher-portal/src/components/settings/Cards.tsx](#echoshala-teacher-portalsrccomponentssettingscardstsx) | 74 | 4 |
| [echoshala-teacher-portal/src/components/settings/Choice.tsx](#echoshala-teacher-portalsrccomponentssettingschoicetsx) | 11 | 2 |
| [echoshala-teacher-portal/src/components/settings/SettingsTabs.tsx](#echoshala-teacher-portalsrccomponentssettingssettingstabstsx) | 30 | 2 |
| [echoshala-teacher-portal/src/components/students/AccessibilityBadge.tsx](#echoshala-teacher-portalsrccomponentsstudentsaccessibilitybadgetsx) | 21 | 1 |
| [echoshala-teacher-portal/src/components/students/ClassProgress.tsx](#echoshala-teacher-portalsrccomponentsstudentsclassprogresstsx) | 35 | 1 |
| [echoshala-teacher-portal/src/components/students/LearningPanel.tsx](#echoshala-teacher-portalsrccomponentsstudentslearningpaneltsx) | 150 | 1 |
| [echoshala-teacher-portal/src/components/students/MaterialsPanel.tsx](#echoshala-teacher-portalsrccomponentsstudentsmaterialspaneltsx) | 39 | 1 |
| [echoshala-teacher-portal/src/components/students/PinDialog.tsx](#echoshala-teacher-portalsrccomponentsstudentspindialogtsx) | 39 | 1 |
| [echoshala-teacher-portal/src/components/students/StudentDialog.tsx](#echoshala-teacher-portalsrccomponentsstudentsstudentdialogtsx) | 60 | 1 |
| [echoshala-teacher-portal/src/components/students/StudentTable.tsx](#echoshala-teacher-portalsrccomponentsstudentsstudenttabletsx) | 33 | 2 |
| [echoshala-teacher-portal/src/components/ui/AvatarStack.tsx](#echoshala-teacher-portalsrccomponentsuiavatarstacktsx) | 29 | 2 |
| [echoshala-teacher-portal/src/components/ui/Badge.tsx](#echoshala-teacher-portalsrccomponentsuibadgetsx) | 22 | 3 |
| [echoshala-teacher-portal/src/components/ui/Button.tsx](#echoshala-teacher-portalsrccomponentsuibuttontsx) | 8 | 17 |
| [echoshala-teacher-portal/src/components/ui/Dialog.tsx](#echoshala-teacher-portalsrccomponentsuidialogtsx) | 24 | 9 |
| [echoshala-teacher-portal/src/components/ui/Feedback.tsx](#echoshala-teacher-portalsrccomponentsuifeedbacktsx) | 35 | 20 |
| [echoshala-teacher-portal/src/components/ui/Field.tsx](#echoshala-teacher-portalsrccomponentsuifieldtsx) | 13 | 16 |
| [echoshala-teacher-portal/src/components/ui/FlowButton.tsx](#echoshala-teacher-portalsrccomponentsuiflowbuttontsx) | 28 | 6 |
| [echoshala-teacher-portal/src/components/ui/Logo.tsx](#echoshala-teacher-portalsrccomponentsuilogotsx) | 14 | 3 |
| [echoshala-teacher-portal/src/components/ui/PageHeader.tsx](#echoshala-teacher-portalsrccomponentsuipageheadertsx) | 24 | 11 |
| [echoshala-teacher-portal/src/components/ui/Rich.tsx](#echoshala-teacher-portalsrccomponentsuirichtsx) | 7 | 3 |
| [echoshala-teacher-portal/src/components/ui/buttonStyles.ts](#echoshala-teacher-portalsrccomponentsuibuttonstylests) | 7 | 2 |
| [echoshala-teacher-portal/src/hooks/language.ts](#echoshala-teacher-portalsrchookslanguagets) | 66 | 43 |
| [echoshala-teacher-portal/src/hooks/session.ts](#echoshala-teacher-portalsrchookssessionts) | 23 | 20 |
| [echoshala-teacher-portal/src/hooks/theme.ts](#echoshala-teacher-portalsrchooksthemets) | 26 | 2 |
| [echoshala-teacher-portal/src/hooks/useLive.ts](#echoshala-teacher-portalsrchooksuselivets) | 14 | 5 |
| [echoshala-teacher-portal/src/hooks/useResource.ts](#echoshala-teacher-portalsrchooksuseresourcets) | 24 | 14 |
| [echoshala-teacher-portal/src/i18n/en.ts](#echoshala-teacher-portalsrci18nents) | 1009 | 19 |
| [echoshala-teacher-portal/src/i18n/hi.ts](#echoshala-teacher-portalsrci18nhits) | 991 | 2 |
| [echoshala-teacher-portal/src/i18n/mr.ts](#echoshala-teacher-portalsrci18nmrts) | 991 | 2 |
| [echoshala-teacher-portal/src/i18n/serverText.ts](#echoshala-teacher-portalsrci18nservertextts) | 60 | 2 |
| [echoshala-teacher-portal/src/i18n/translate.ts](#echoshala-teacher-portalsrci18ntranslatets) | 22 | 7 |
| [echoshala-teacher-portal/src/index.css](#echoshala-teacher-portalsrcindexcss) | 112 | 1 |
| [echoshala-teacher-portal/src/lib/api.ts](#echoshala-teacher-portalsrclibapits) | 35 | 18 |
| [echoshala-teacher-portal/src/lib/formMessages.ts](#echoshala-teacher-portalsrclibformmessagests) | 31 | 1 |
| [echoshala-teacher-portal/src/main.tsx](#echoshala-teacher-portalsrcmaintsx) | 15 | – |
| [echoshala-teacher-portal/src/pages/AssignmentsPage.tsx](#echoshala-teacher-portalsrcpagesassignmentspagetsx) | 145 | 1 |
| [echoshala-teacher-portal/src/pages/DashboardPage.tsx](#echoshala-teacher-portalsrcpagesdashboardpagetsx) | 97 | 1 |
| [echoshala-teacher-portal/src/pages/GeneralSettingsPage.tsx](#echoshala-teacher-portalsrcpagesgeneralsettingspagetsx) | 118 | 1 |
| [echoshala-teacher-portal/src/pages/LibraryPage.tsx](#echoshala-teacher-portalsrcpageslibrarypagetsx) | 115 | 1 |
| [echoshala-teacher-portal/src/pages/LoginPage.tsx](#echoshala-teacher-portalsrcpagesloginpagetsx) | 81 | 1 |
| [echoshala-teacher-portal/src/pages/NewMapPage.tsx](#echoshala-teacher-portalsrcpagesnewmappagetsx) | 141 | 1 |
| [echoshala-teacher-portal/src/pages/PrivacySettingsPage.tsx](#echoshala-teacher-portalsrcpagesprivacysettingspagetsx) | 235 | 1 |
| [echoshala-teacher-portal/src/pages/ProfilePage.tsx](#echoshala-teacher-portalsrcpagesprofilepagetsx) | 23 | 1 |
| [echoshala-teacher-portal/src/pages/QuestionsPage.tsx](#echoshala-teacher-portalsrcpagesquestionspagetsx) | 105 | 1 |
| [echoshala-teacher-portal/src/pages/ResetPasswordPage.tsx](#echoshala-teacher-portalsrcpagesresetpasswordpagetsx) | 59 | 1 |
| [echoshala-teacher-portal/src/pages/ReviewPage.tsx](#echoshala-teacher-portalsrcpagesreviewpagetsx) | 245 | 1 |
| [echoshala-teacher-portal/src/pages/StudentPage.tsx](#echoshala-teacher-portalsrcpagesstudentpagetsx) | 82 | 1 |
| [echoshala-teacher-portal/src/pages/StudentsPage.tsx](#echoshala-teacher-portalsrcpagesstudentspagetsx) | 42 | 1 |
| [echoshala-teacher-portal/supabase/migrations/20261223120000_teacher_portal.sql](#echoshala-teacher-portalsupabasemigrations20261223120000_teacher_portalsql) | 616 | – |
| [echoshala-teacher-portal/supabase/migrations/20261223200000_student_backend.sql](#echoshala-teacher-portalsupabasemigrations20261223200000_student_backendsql) | 132 | – |
| [echoshala-teacher-portal/tsconfig.app.json](#echoshala-teacher-portaltsconfigappjson) | 26 | – |
| [echoshala-teacher-portal/tsconfig.json](#echoshala-teacher-portaltsconfigjson) | 7 | – |
| [echoshala-teacher-portal/tsconfig.node.json](#echoshala-teacher-portaltsconfignodejson) | 23 | – |
| [echoshala-teacher-portal/vite.config.ts](#echoshala-teacher-portalviteconfigts) | 8 | – |
