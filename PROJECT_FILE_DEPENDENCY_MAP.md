# EchoShala: project file dependency map

This document shows which file uses which, from the page a person sees down to the table where the data is stored. It was made on 24 December 2026 from commit `d363d3f` on branch `student-backend`. The import lists were read from the code by script. The endpoint and table connections were read from the route and repository files.

An **arrow** (`→`) means "uses". If `A → B`, a change in B can affect A.

Related documents: [project report](COMPLETE_PROJECT_DEVELOPMENT_REPORT.md) · [every file explained](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md) · [frontend and backend gaps](FRONTEND_BACKEND_GAP_ANALYSIS.md)

## Contents

1. [The whole system](#1-the-whole-system)
2. [Entry points](#2-entry-points)
3. [Component hierarchy](#3-component-hierarchy)
4. [Page to database chains](#4-page-to-database-chains)
5. [Endpoint to table map](#5-endpoint-to-table-map)
6. [Table to file map](#6-table-to-file-map)
7. [Central and shared files](#7-central-and-shared-files)
8. [Unused files, circular imports and duplicates](#8-unused-files-circular-imports-and-duplicates)
9. [Important execution flows](#9-important-execution-flows)
10. [Full import list](#10-full-import-list)

## 1. The whole system

```mermaid
flowchart TD
  TP["Teacher Portal pages<br/>echoshala-teacher-portal/src"] -->|"/api/v1, teacher cookie"| SV
  SP["Student Portal pages<br/>echoshala-student-portal/src"] -->|"/api/v1/student, student cookie"| SV
  SP --- IDB["Browser storage on the device<br/>IndexedDB, Cache Storage"]
  SH["Shared rules<br/>echoshala-teacher-portal/shared"] -.imported by.-> TP
  SH -.imported by.-> SP
  SH -.imported by.-> SV
  SV["One Fastify server<br/>echoshala-teacher-portal/server"] --> DB[("PostgreSQL<br/>Supabase, or PGlite for development")]
  SV --> AUTH["Supabase Auth<br/>checks passwords and PINs"]
  SV --> ST["Supabase Storage<br/>lesson recordings"]
  SV -.needs a key.-> AI["Claude or Gemini"]
  SV -.needs a key.-> SPCH["Sarvam or Bhashini speech"]
```

The dashed AI and speech links are coded but have never been used with a real key. Neither portal talks to the database, the AI or the speech service directly.

### Layers inside the server

```mermaid
flowchart LR
  R["routes/*<br/>act as controllers"] --> L["maps.ts, jobs.ts, lessons.ts, student/*<br/>business logic"]
  L --> Q["repositories/*<br/>SQL"]
  R --> Q
  Q --> D["db/database.ts<br/>connection and roles"]
  D --> P[("PostgreSQL with<br/>Row Level Security")]
  L --> A["ai/*"]
  L --> S["speech.ts"]
```

There is no separate `controllers/` folder. Each route handler does that job. Not every query is in a repository: `auth.ts`, `jobs.ts`, `lessons.ts`, `student/*` and some routes contain SQL of their own. Section 6 shows exactly where.

## 2. Entry points

An entry point is a file that a person, a command or the browser starts. Everything else is reached from one of these.

| Entry point | Started by | Leads to |
|---|---|---|
| [echoshala-teacher-portal/index.html](echoshala-teacher-portal/index.html) | the browser opening the Teacher Portal | `src/main.tsx` |
| [echoshala-teacher-portal/src/main.tsx](echoshala-teacher-portal/src/main.tsx) | `index.html` | `src/App.tsx`, then all teacher pages |
| [echoshala-teacher-portal/server/index.ts](echoshala-teacher-portal/server/index.ts) | `npm run dev`, `npm run dev:server`, `npm start` | `server/app.ts`, the database, the job queues |
| [echoshala-teacher-portal/server/db/manage.ts](echoshala-teacher-portal/server/db/manage.ts) | `npm run db:migrate`, `npm run db:seed` | `server/db/migrate.ts`, `server/data/seed.ts` |
| [echoshala-teacher-portal/server/demo-signup.ts](echoshala-teacher-portal/server/demo-signup.ts) | `npm run demo:signup` | `POST /demo/signup` on a running development server |
| [echoshala-teacher-portal/server/openapi.ts](echoshala-teacher-portal/server/openapi.ts) | `npm run docs:api` | writes `docs/openapi.json` |
| [echoshala-teacher-portal/vite.config.ts](echoshala-teacher-portal/vite.config.ts) | `npm run dev:portal`, `npm run build` | the teacher pages, with `/api` forwarded in development |
| [echoshala-student-portal/index.html](echoshala-student-portal/index.html) | the browser opening the Student Portal | `src/main.tsx` |
| [echoshala-student-portal/src/main.tsx](echoshala-student-portal/src/main.tsx) | `index.html` | `src/App.tsx`, then all student pages; registers the service worker |
| [echoshala-student-portal/scripts/sw.js](echoshala-student-portal/scripts/sw.js) | the build turns it into the service worker | keeps the app shell for offline use |
| [echoshala-student-portal/vite.config.ts](echoshala-student-portal/vite.config.ts) | `npm run dev`, `npm run build`, `npm run preview` | the student pages, with `/api` forwarded |

Test files are also entry points: `npm test` starts them through Node's test runner.

## 3. Component hierarchy

Made from the real imports. `components/ui/*` building blocks are left out of the trees, because nearly every page uses them; they are listed after each tree. A `*` marks a component whose own children are already shown above it.

### 3.1 Teacher Portal

```text
main.tsx
  App.tsx
    components/layout/AppShell.tsx
      components/layout/LanguageSelect.tsx
      components/layout/Notifications.tsx
      components/layout/ThemeToggle.tsx
    pages/AssignmentsPage.tsx
    pages/DashboardPage.tsx
      components/echomap/MapList.tsx
      components/students/StudentTable.tsx
    pages/GeneralSettingsPage.tsx
      components/layout/LanguageSelect.tsx
      components/settings/ActivityList.tsx
      components/settings/Cards.tsx
      components/settings/Choice.tsx
      components/settings/SettingsTabs.tsx
    pages/LibraryPage.tsx
    pages/LoginPage.tsx
    pages/NewMapPage.tsx
    pages/PrivacySettingsPage.tsx
      components/settings/ActivityList.tsx
      components/settings/Cards.tsx
      components/settings/SettingsTabs.tsx
    pages/ProfilePage.tsx
      components/settings/Cards.tsx
    pages/QuestionsPage.tsx
    pages/ResetPasswordPage.tsx
    pages/ReviewPage.tsx
      components/echomap/AudioPanel.tsx
      components/echomap/ChangeList.tsx
      components/echomap/DecisionDialogs.tsx
      components/echomap/LessonPreview.tsx
      components/echomap/ReportPanel.tsx
      components/echomap/SectionPanel.tsx
        components/echomap/ItemEditor.tsx
        components/echomap/ItemView.tsx
          components/echomap/Previews.tsx
    pages/StudentPage.tsx
      components/settings/Cards.tsx
      components/students/AccessibilityBadge.tsx
      components/students/LearningPanel.tsx
      components/students/MaterialsPanel.tsx
      components/students/PinDialog.tsx
      components/students/StudentDialog.tsx
        components/settings/Choice.tsx
    pages/StudentsPage.tsx
      components/students/ClassProgress.tsx
      components/students/StudentTable.tsx
```

Building blocks: [AvatarStack.tsx](echoshala-teacher-portal/src/components/ui/AvatarStack.tsx), [Badge.tsx](echoshala-teacher-portal/src/components/ui/Badge.tsx), [Button.tsx](echoshala-teacher-portal/src/components/ui/Button.tsx), [Dialog.tsx](echoshala-teacher-portal/src/components/ui/Dialog.tsx), [Feedback.tsx](echoshala-teacher-portal/src/components/ui/Feedback.tsx), [Field.tsx](echoshala-teacher-portal/src/components/ui/Field.tsx), [FlowButton.tsx](echoshala-teacher-portal/src/components/ui/FlowButton.tsx), [Logo.tsx](echoshala-teacher-portal/src/components/ui/Logo.tsx), [PageHeader.tsx](echoshala-teacher-portal/src/components/ui/PageHeader.tsx), [Rich.tsx](echoshala-teacher-portal/src/components/ui/Rich.tsx).

### 3.2 Student Portal

```text
main.tsx
  App.tsx
    components/layout/AppShell.tsx
      components/layout/AssistBar.tsx
        components/layout/HelpDialog.tsx
    pages/DashboardPage.tsx
    pages/LearnPages.tsx
    pages/LessonPage.tsx
      components/AskPanel.tsx
      components/Player.tsx
      components/Quiz.tsx
      components/StudentFeedback.tsx
      explore/Explorer.tsx
        explore/DiagramExplorer.tsx
          components/Quiz.tsx
          explore/art.tsx
        explore/EquationExplorer.tsx
        explore/GraphExplorer.tsx
        explore/TableExplorer.tsx
    pages/LoginPage.tsx
      components/layout/AssistBar.tsx *
    pages/OfflinePage.tsx
    pages/RescuePages.tsx
      components/AskPanel.tsx
      components/Quiz.tsx
    pages/SettingsPage.tsx
    pages/TwinPage.tsx
      components/StudentFeedback.tsx
      components/TeacherPanel.tsx
```

Building blocks: [AvatarStack.tsx](echoshala-student-portal/src/components/ui/AvatarStack.tsx), [Button.tsx](echoshala-student-portal/src/components/ui/Button.tsx), [Dialog.tsx](echoshala-student-portal/src/components/ui/Dialog.tsx), [FlowButton.tsx](echoshala-student-portal/src/components/ui/FlowButton.tsx), [LinkCard.tsx](echoshala-student-portal/src/components/ui/LinkCard.tsx), [Logo.tsx](echoshala-student-portal/src/components/ui/Logo.tsx), [PageHeader.tsx](echoshala-student-portal/src/components/ui/PageHeader.tsx), [bits.tsx](echoshala-student-portal/src/components/ui/bits.tsx).

### 3.3 Addresses and pages

| Portal | Address | Page file |
|---|---|---|
| Teacher | `/` | [DashboardPage.tsx](echoshala-teacher-portal/src/pages/DashboardPage.tsx) |
| Teacher | `/echomaps` | [LibraryPage.tsx](echoshala-teacher-portal/src/pages/LibraryPage.tsx) |
| Teacher | `/echomaps/new` | [NewMapPage.tsx](echoshala-teacher-portal/src/pages/NewMapPage.tsx) |
| Teacher | `/echomaps/:id` | [ReviewPage.tsx](echoshala-teacher-portal/src/pages/ReviewPage.tsx) |
| Teacher | `/students` | [StudentsPage.tsx](echoshala-teacher-portal/src/pages/StudentsPage.tsx) |
| Teacher | `/students/:id` | [StudentPage.tsx](echoshala-teacher-portal/src/pages/StudentPage.tsx) |
| Teacher | `/assignments` | [AssignmentsPage.tsx](echoshala-teacher-portal/src/pages/AssignmentsPage.tsx) |
| Teacher | `/questions` | [QuestionsPage.tsx](echoshala-teacher-portal/src/pages/QuestionsPage.tsx) |
| Teacher | `/profile` | [ProfilePage.tsx](echoshala-teacher-portal/src/pages/ProfilePage.tsx) |
| Teacher | `/settings/general` | [GeneralSettingsPage.tsx](echoshala-teacher-portal/src/pages/GeneralSettingsPage.tsx) |
| Teacher | `/settings/privacy` | [PrivacySettingsPage.tsx](echoshala-teacher-portal/src/pages/PrivacySettingsPage.tsx) |
| Teacher | `/reset-password` | [ResetPasswordPage.tsx](echoshala-teacher-portal/src/pages/ResetPasswordPage.tsx) |
| Teacher | `any, signed out` | [LoginPage.tsx](echoshala-teacher-portal/src/pages/LoginPage.tsx) |
| Student | `/` | [DashboardPage.tsx](echoshala-student-portal/src/pages/DashboardPage.tsx) |
| Student | `/learn, /learn/:subjectId, /learn/:subjectId/:chapterId` | [LearnPages.tsx](echoshala-student-portal/src/pages/LearnPages.tsx) |
| Student | `/lesson/:id` | [LessonPage.tsx](echoshala-student-portal/src/pages/LessonPage.tsx) |
| Student | `/rescue, /rescue/check/:topicId, /rescue/:conceptId` | [RescuePages.tsx](echoshala-student-portal/src/pages/RescuePages.tsx) |
| Student | `/twin` | [TwinPage.tsx](echoshala-student-portal/src/pages/TwinPage.tsx) |
| Student | `/offline` | [OfflinePage.tsx](echoshala-student-portal/src/pages/OfflinePage.tsx) |
| Student | `/settings` | [SettingsPage.tsx](echoshala-student-portal/src/pages/SettingsPage.tsx) |
| Student | `any, signed out` | [LoginPage.tsx](echoshala-student-portal/src/pages/LoginPage.tsx) |

## 4. Page to database chains

Read each row from left to right: the page, the piece of code that sends the request, the endpoint, the code that answers, and the tables. All endpoints start with `/api/v1`.

### 4.1 Teacher Portal

Teacher pages read with [useResource.ts](echoshala-teacher-portal/src/hooks/useResource.ts) and write with [api.ts](echoshala-teacher-portal/src/lib/api.ts).

| Frontend file | Endpoint | Route → logic | Tables |
|---|---|---|---|
| `App.tsx` | `GET /config` | `app.ts` | – |
| `App.tsx` | `GET /auth/me` | `account.ts` | teachers (view) |
| `components/echomap/AudioPanel.tsx` | `GET /audio/{echomapId}` | `audio.ts` → LessonJobs.status | lesson_compilations, audio_assets |
| `components/echomap/AudioPanel.tsx` | `POST /audio/{echomapId}/generate` | `audio.ts` → LessonJobs.retry | lesson_compilations, audio_assets, audit_log |
| `components/echomap/AudioPanel.tsx` | `GET /audio/files/{id}` | `audio.ts` → LessonJobs.file | audio_assets |
| `components/echomap/ChangeList.tsx` | `GET /echomaps/{id}/edits` | `maps.ts` → editsOf | echomap_edit_history |
| `components/layout/AppShell.tsx` | `POST /auth/logout` | `session.ts` → signOutRoute | portal_sessions, audit_log |
| `components/layout/Notifications.tsx` | `GET /notifications` | `account.ts` → notificationsOf | notifications |
| `components/layout/Notifications.tsx` | `POST /notifications/read` | `account.ts` | notifications |
| `components/settings/ActivityList.tsx` | `GET /me/activity` | `account.ts` → activityOf | audit_log |
| `components/settings/Cards.tsx, LanguageSelect.tsx, ThemeToggle.tsx` | `PATCH /me` | `account.ts` → changedKeys, saveTeacher | profiles, teacher_profiles, audit_log |
| `components/students/LearningPanel.tsx` | `GET /teacher/students/{id}/progress` | `students.ts` → learningOf, suggestStatus | progress_events, learning_sessions, student_concept_mastery, learning_status_decisions, topic_completions |
| `components/students/LearningPanel.tsx` | `POST /teacher/students/{id}/status` | `students.ts` → decideStatus | learning_status_decisions, audit_log |
| `components/students/PinDialog.tsx` | `POST /teacher/students/{id}/pin` | `students.ts` → StudentAccess.setPin | student_access, student_sessions, audit_log |
| `components/students/StudentDialog.tsx` | `PATCH /teacher/students/{id}` | `students.ts` → updateStudent | student_profiles, audit_log |
| `pages/AssignmentsPage.tsx` | `POST /teacher/assignments` | `assignments.ts` → addAssignment | assignments, assignment_students, audit_log |
| `pages/AssignmentsPage.tsx` | `PATCH /teacher/assignments/{id}` | `assignments.ts` → saveAssignment | assignments, assignment_students, audit_log |
| `pages/AssignmentsPage.tsx` | `GET /teacher/assignments/{id}/submissions` | `assignments.ts` → submissionsOf | assignment_submissions |
| `pages/AssignmentsPage.tsx, LearningPanel.tsx` | `GET /teacher/assignments` | `assignments.ts` → assignmentsOf | assignments, assignment_students, assignment_submissions |
| `pages/DashboardPage.tsx` | `GET /teacher/dashboard` | `students.ts` → countMaps, latestMaps, studentsOf | echomap_library (view), student_profiles, topic_completions, progress_events, student_questions, assignments, audit_log |
| `pages/LibraryPage.tsx` | `GET /echomaps` | `maps.ts` → findMaps | echomap_library (view) |
| `pages/LibraryPage.tsx` | `GET /echomaps/filters` | `maps.ts` → mapFilters | echomap_library (view) |
| `pages/LoginPage.tsx` | `POST /auth/login` | `session.ts` → Auth.signIn, Identity | profiles, teacher_profiles, portal_sessions, audit_log |
| `pages/NewMapPage.tsx` | `GET /samples` | `maps.ts` → samples.ts | – (from code) |
| `pages/NewMapPage.tsx` | `POST /echomaps/generate` | `maps.ts` → DraftJobs.add, createMap | generation_jobs, ai_attempts, echomaps, echomap_versions, verification_reports, notifications, audit_log |
| `pages/NewMapPage.tsx` | `GET /jobs/{id}` | `maps.ts` → findJob | generation_jobs |
| `pages/NewMapPage.tsx, AssignmentsPage.tsx` | `GET /catalogue` | `maps.ts` → catalogue | chapters, topics |
| `pages/PrivacySettingsPage.tsx` | `GET /me/privacy` | `account.ts` → sessionsOf, requestsOf | portal_sessions, data_requests |
| `pages/PrivacySettingsPage.tsx` | `POST /me/sessions/end-others` | `account.ts` → endSessions | portal_sessions, audit_log |
| `pages/PrivacySettingsPage.tsx` | `POST /me/password` | `account.ts` → Auth.confirm, Identity | portal_sessions, audit_log, notifications |
| `pages/PrivacySettingsPage.tsx` | `POST /me/export` | `account.ts` → Auth.confirm | profiles, teacher_profiles, audit_log, notifications, data_requests |
| `pages/PrivacySettingsPage.tsx` | `POST /me/requests` | `account.ts` → Auth.confirm for deletion | data_requests, audit_log |
| `pages/PrivacySettingsPage.tsx` | `POST /me/requests/{id}/withdraw` | `account.ts` | data_requests, audit_log |
| `pages/QuestionsPage.tsx` | `GET /teacher/questions` | `students.ts` → findQuestions | student_questions, teacher_replies, student_profiles |
| `pages/QuestionsPage.tsx` | `POST /teacher/questions/{id}/reply` | `students.ts` → reply | teacher_replies, student_questions, audit_log |
| `pages/QuestionsPage.tsx` | `POST /teacher/questions/{id}/resolve` | `students.ts` → resolve | student_questions, audit_log |
| `pages/ResetPasswordPage.tsx` | `POST /auth/password/forgot` | `session.ts` → Auth.sendReset | profiles |
| `pages/ResetPasswordPage.tsx` | `POST /auth/password/reset` | `session.ts` → Auth.reset | portal_sessions, audit_log, notifications |
| `pages/ReviewPage.tsx` | `GET /echomaps/{id}` | `maps.ts` → loadMap, historyOf, reportsOf, decisionsOf | echomaps, echomap_versions, audit_log, verification_reports, approval_logs |
| `pages/ReviewPage.tsx` | `PATCH /echomaps/{id}` | `maps.ts` → maps.saveContent, runRules | echomap_versions, echomap_edit_history, audit_log |
| `pages/ReviewPage.tsx` | `POST /echomaps/{id}/review` | `maps.ts` → maps.reviewSection | echomap_versions, audit_log, notifications |
| `pages/ReviewPage.tsx` | `POST /echomaps/{id}/flag` | `maps.ts` → maps.setFlag | echomap_versions, audit_log |
| `pages/ReviewPage.tsx` | `POST /echomaps/{id}/submit` | `maps.ts` → maps.submit | echomap_versions, approval_logs, notifications, audit_log |
| `pages/ReviewPage.tsx` | `POST /echomaps/{id}/request-revision` | `maps.ts` → maps.requestChanges | echomap_versions, approval_logs, notifications, audit_log |
| `pages/ReviewPage.tsx` | `POST /echomaps/{id}/verify` | `maps.ts` → tryVerify, maps.applyCheck | echomap_versions, verification_reports, ai_attempts, audit_log |
| `pages/ReviewPage.tsx` | `POST /echomaps/{id}/redraft` | `maps.ts` → redraftSection, maps.applyRedraft | echomap_versions, echomap_edit_history, verification_reports, ai_attempts, notifications, audit_log |
| `pages/ReviewPage.tsx` | `POST /echomaps/{id}/reject` | `maps.ts` → maps.reject | echomap_versions, approval_logs, notifications, audit_log |
| `pages/ReviewPage.tsx` | `POST /echomaps/{id}/approve` | `maps.ts` → maps.approve, ensureTopic, queueLesson | echomap_versions, approval_logs, chapters, topics, practice_questions, lesson_compilations, notifications, audit_log |
| `pages/StudentPage.tsx` | `GET /teacher/students/{id}` | `students.ts` → studentsOf, describeMaterials | student_profiles, topic_completions, echomap_versions |
| `pages/StudentsPage.tsx, AssignmentsPage.tsx` | `GET /teacher/students` | `students.ts` → studentsOf | student_profiles, student_teachers, topic_completions, progress_events, learning_sessions, learning_status_decisions |

### 4.2 Student Portal

Student pages do not call the server themselves. They read what is on the device, and the files in `src/services/` exchange it with the server:

```mermaid
flowchart LR
  PG["Student pages"] --> ST["state/settings.ts, learning/*, content/*"]
  ST --> SRV["services/library, lessons, sync, questions"]
  SRV --> IDB[("IndexedDB: saved lessons,<br/>learning events, waiting work")]
  SRV --> API["services/api.ts"] --> SV["/api/v1/student"]
```

| Frontend file | Endpoint | Route → logic | Tables |
|---|---|---|---|
| `services/config.ts` | `GET /student/config` | `student.ts` | – |
| `services/lessons.ts, downloads.ts` | `GET /student/lessons/{topicId}/{part}` | `student.ts` → Library.part, recordingsOf | echomap_versions, audio_assets |
| `services/library.ts` | `GET /student/catalogue` | `student.ts` → catalogueFor | chapters, topics, echomaps, echomap_versions |
| `services/questions.ts` | `GET /student/questions` | `student.ts` → toAsked | student_questions, teacher_replies |
| `services/questions.ts` | `POST /student/questions` | `student.ts` → route (answers.ts), notify | student_questions, ai_attempts, notifications |
| `services/questions.ts` | `POST /student/questions/{id}/teacher` | `student.ts` → notify | student_questions, notifications |
| `services/questions.ts` | `POST /student/questions/{id}/seen` | `student.ts` | student_questions |
| `services/recordings.ts, downloads.ts` | `GET /student/audio/{id}` | `student.ts` → LessonJobs.file | audio_assets |
| `services/sync.ts` | `POST /student/auth/login` | `student.ts` → StudentAccess.signIn | student_access, student_sessions, student_events |
| `services/sync.ts` | `POST /student/auth/logout` | `student.ts` → StudentAccess.signOut | student_sessions |
| `services/sync.ts` | `GET /student/me` | `student.ts` → toMe | student_profiles |
| `services/sync.ts` | `PATCH /student/me` | `student.ts` | student_profiles |
| `services/sync.ts` | `POST /student/sync` | `student.ts` → Sync.receive | student_events, progress_events, learning_sessions, student_concept_mastery, topic_completions |
| `services/sync.ts` | `GET /student/events` | `student.ts` → eventsAfter | student_events |
| `voice/recognition.ts` | `POST /student/voice` | `student.ts` → sarvamHearing | none; the sound is not stored |

Which student page depends on which service, directly or through components and hooks:

| Student page | Service files reached |
|---|---|
| [DashboardPage.tsx](echoshala-student-portal/src/pages/DashboardPage.tsx) | direct: `downloads.ts`, `online.ts`, `questions.ts`; all: `api.ts`, `downloads.ts`, `idb.ts`, `ids.ts`, `lessons.ts`, `online.ts`, `questions.ts`, `recordings.ts` |
| [LearnPages.tsx](echoshala-student-portal/src/pages/LearnPages.tsx) | direct: `downloads.ts`, `online.ts`; all: `api.ts`, `downloads.ts`, `idb.ts`, `ids.ts`, `lessons.ts`, `online.ts`, `recordings.ts` |
| [LessonPage.tsx](echoshala-student-portal/src/pages/LessonPage.tsx) | direct: `haptics.ts`, `lessons.ts`; all: `api.ts`, `config.ts`, `haptics.ts`, `idb.ts`, `ids.ts`, `lessons.ts`, `online.ts`, `questions.ts`, `recordings.ts` |
| [LoginPage.tsx](echoshala-student-portal/src/pages/LoginPage.tsx) | direct: `api.ts`, `config.ts`, `sync.ts`; all: `api.ts`, `config.ts`, `idb.ts`, `ids.ts`, `library.ts`, `online.ts`, `questions.ts`, `recordings.ts`, `sync.ts` |
| [OfflinePage.tsx](echoshala-student-portal/src/pages/OfflinePage.tsx) | direct: `downloads.ts`, `online.ts`, `sync.ts`; all: `api.ts`, `config.ts`, `downloads.ts`, `idb.ts`, `ids.ts`, `lessons.ts`, `library.ts`, `online.ts`, `questions.ts`, `recordings.ts`, `sync.ts` |
| [RescuePages.tsx](echoshala-student-portal/src/pages/RescuePages.tsx) | direct: `haptics.ts`, `lessons.ts`; all: `api.ts`, `config.ts`, `haptics.ts`, `idb.ts`, `ids.ts`, `lessons.ts`, `online.ts`, `questions.ts`, `recordings.ts` |
| [SettingsPage.tsx](echoshala-student-portal/src/pages/SettingsPage.tsx) | direct: `haptics.ts`, `sync.ts`; all: `api.ts`, `config.ts`, `haptics.ts`, `idb.ts`, `ids.ts`, `library.ts`, `questions.ts`, `recordings.ts`, `sync.ts` |
| [TwinPage.tsx](echoshala-student-portal/src/pages/TwinPage.tsx) | direct: `questions.ts`; all: `api.ts`, `idb.ts`, `ids.ts`, `questions.ts`, `recordings.ts` |

## 5. Endpoint to table map

All 78 documented endpoints. "None" in the last column means no page or script in this repository calls it. Request fields, errors and responses are in [section 15 of the report](COMPLETE_PROJECT_DEVELOPMENT_REPORT.md#15-api-documentation). `POST /demo/signup` ([demo.ts](echoshala-teacher-portal/server/routes/demo.ts)) also exists, but only outside production, and the `demo:signup` script calls it.

| Endpoint | Route file | Logic and repository functions | Tables | Called from |
|---|---|---|---|---|
| `GET /health` | [app.ts](echoshala-teacher-portal/server/app.ts) | – | a test query | **None** |
| `GET /config` | [app.ts](echoshala-teacher-portal/server/app.ts) | – | – | Teacher: `App.tsx` |
| `POST /auth/login` | [session.ts](echoshala-teacher-portal/server/routes/session.ts) | Auth.signIn, Identity | profiles, teacher_profiles, portal_sessions, audit_log | Teacher: `pages/LoginPage.tsx` |
| `POST /auth/password/forgot` | [session.ts](echoshala-teacher-portal/server/routes/session.ts) | Auth.sendReset | profiles | Teacher: `pages/ResetPasswordPage.tsx` |
| `POST /auth/password/reset` | [session.ts](echoshala-teacher-portal/server/routes/session.ts) | Auth.reset | portal_sessions, audit_log, notifications | Teacher: `pages/ResetPasswordPage.tsx` |
| `POST /auth/logout` | [session.ts](echoshala-teacher-portal/server/routes/session.ts) | signOutRoute | portal_sessions, audit_log | Teacher: `components/layout/AppShell.tsx` |
| `GET /auth/me` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | – | teachers (view) | Teacher: `App.tsx` |
| `PATCH /me` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | changedKeys, saveTeacher | profiles, teacher_profiles, audit_log | Teacher: `components/settings/Cards.tsx, LanguageSelect.tsx, ThemeToggle.tsx` |
| `GET /me/activity` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | activityOf | audit_log | Teacher: `components/settings/ActivityList.tsx` |
| `GET /notifications` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | notificationsOf | notifications | Teacher: `components/layout/Notifications.tsx` |
| `POST /notifications/read` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | – | notifications | Teacher: `components/layout/Notifications.tsx` |
| `GET /me/privacy` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | sessionsOf, requestsOf | portal_sessions, data_requests | Teacher: `pages/PrivacySettingsPage.tsx` |
| `POST /me/sessions/end-others` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | endSessions | portal_sessions, audit_log | Teacher: `pages/PrivacySettingsPage.tsx` |
| `POST /me/password` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | Auth.confirm, Identity | portal_sessions, audit_log, notifications | Teacher: `pages/PrivacySettingsPage.tsx` |
| `POST /me/export` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | Auth.confirm | profiles, teacher_profiles, audit_log, notifications, data_requests | Teacher: `pages/PrivacySettingsPage.tsx` |
| `POST /me/requests` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | Auth.confirm for deletion | data_requests, audit_log | Teacher: `pages/PrivacySettingsPage.tsx` |
| `POST /me/requests/{id}/withdraw` | [account.ts](echoshala-teacher-portal/server/routes/account.ts) | – | data_requests, audit_log | Teacher: `pages/PrivacySettingsPage.tsx` |
| `GET /teacher/dashboard` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | countMaps, latestMaps, studentsOf | echomap_library (view), student_profiles, topic_completions, progress_events, student_questions, assignments, audit_log | Teacher: `pages/DashboardPage.tsx` |
| `GET /teacher/activity` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | recentActivity | audit_log | **None** |
| `GET /echomaps` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | findMaps | echomap_library (view) | Teacher: `pages/LibraryPage.tsx` |
| `POST /echomaps` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | createMap, addDraft | echomaps, echomap_versions, verification_reports, notifications, audit_log | **None** |
| `GET /echomaps/filters` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | mapFilters | echomap_library (view) | Teacher: `pages/LibraryPage.tsx` |
| `GET /echomaps/published` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | publishedMaps | echomaps, echomap_versions | **None** |
| `GET /catalogue` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | catalogue | chapters, topics | Teacher: `pages/NewMapPage.tsx, AssignmentsPage.tsx` |
| `GET /samples` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | samples.ts | – (from code) | Teacher: `pages/NewMapPage.tsx` |
| `POST /echomaps/generate` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | DraftJobs.add, createMap | generation_jobs, ai_attempts, echomaps, echomap_versions, verification_reports, notifications, audit_log | Teacher: `pages/NewMapPage.tsx` |
| `GET /jobs/{id}` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | findJob | generation_jobs | Teacher: `pages/NewMapPage.tsx` |
| `GET /echomaps/{id}` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | loadMap, historyOf, reportsOf, decisionsOf | echomaps, echomap_versions, audit_log, verification_reports, approval_logs | Teacher: `pages/ReviewPage.tsx` |
| `PATCH /echomaps/{id}` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | maps.saveContent, runRules | echomap_versions, echomap_edit_history, audit_log | Teacher: `pages/ReviewPage.tsx` |
| `GET /echomaps/{id}/versions` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | loadMap | echomap_versions | **None** |
| `GET /echomaps/{id}/edits` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | editsOf | echomap_edit_history | Teacher: `components/echomap/ChangeList.tsx` |
| `POST /echomaps/{id}/review` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | maps.reviewSection | echomap_versions, audit_log, notifications | Teacher: `pages/ReviewPage.tsx` |
| `POST /echomaps/{id}/flag` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | maps.setFlag | echomap_versions, audit_log | Teacher: `pages/ReviewPage.tsx` |
| `POST /echomaps/{id}/submit` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | maps.submit | echomap_versions, approval_logs, notifications, audit_log | Teacher: `pages/ReviewPage.tsx` |
| `POST /echomaps/{id}/request-revision` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | maps.requestChanges | echomap_versions, approval_logs, notifications, audit_log | Teacher: `pages/ReviewPage.tsx` |
| `POST /echomaps/{id}/verify` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | tryVerify, maps.applyCheck | echomap_versions, verification_reports, ai_attempts, audit_log | Teacher: `pages/ReviewPage.tsx` |
| `POST /echomaps/{id}/redraft` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | redraftSection, maps.applyRedraft | echomap_versions, echomap_edit_history, verification_reports, ai_attempts, notifications, audit_log | Teacher: `pages/ReviewPage.tsx` |
| `POST /echomaps/{id}/reject` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | maps.reject | echomap_versions, approval_logs, notifications, audit_log | Teacher: `pages/ReviewPage.tsx` |
| `POST /echomaps/{id}/approve` | [maps.ts](echoshala-teacher-portal/server/routes/maps.ts) | maps.approve, ensureTopic, queueLesson | echomap_versions, approval_logs, chapters, topics, practice_questions, lesson_compilations, notifications, audit_log | Teacher: `pages/ReviewPage.tsx` |
| `GET /audio/{echomapId}` | [audio.ts](echoshala-teacher-portal/server/routes/audio.ts) | LessonJobs.status | lesson_compilations, audio_assets | Teacher: `components/echomap/AudioPanel.tsx` |
| `POST /audio/{echomapId}/generate` | [audio.ts](echoshala-teacher-portal/server/routes/audio.ts) | LessonJobs.retry | lesson_compilations, audio_assets, audit_log | Teacher: `components/echomap/AudioPanel.tsx` |
| `GET /audio/files/{id}` | [audio.ts](echoshala-teacher-portal/server/routes/audio.ts) | LessonJobs.file | audio_assets | Teacher: `components/echomap/AudioPanel.tsx` |
| `GET /teacher/students` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | studentsOf | student_profiles, student_teachers, topic_completions, progress_events, learning_sessions, learning_status_decisions | Teacher: `pages/StudentsPage.tsx, AssignmentsPage.tsx` |
| `GET /teacher/students/{id}` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | studentsOf, describeMaterials | student_profiles, topic_completions, echomap_versions | Teacher: `pages/StudentPage.tsx` |
| `PATCH /teacher/students/{id}` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | updateStudent | student_profiles, audit_log | Teacher: `components/students/StudentDialog.tsx` |
| `POST /teacher/students/{id}/pin` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | StudentAccess.setPin | student_access, student_sessions, audit_log | Teacher: `components/students/PinDialog.tsx` |
| `GET /teacher/students/{id}/progress` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | learningOf, suggestStatus | progress_events, learning_sessions, student_concept_mastery, learning_status_decisions, topic_completions | Teacher: `components/students/LearningPanel.tsx` |
| `POST /teacher/students/{id}/status` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | decideStatus | learning_status_decisions, audit_log | Teacher: `components/students/LearningPanel.tsx` |
| `GET /teacher/questions` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | findQuestions | student_questions, teacher_replies, student_profiles | Teacher: `pages/QuestionsPage.tsx` |
| `GET /teacher/questions/{id}` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | findQuestion | student_questions, teacher_replies | **None** |
| `POST /teacher/questions/{id}/reply` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | reply | teacher_replies, student_questions, audit_log | Teacher: `pages/QuestionsPage.tsx` |
| `POST /teacher/questions/{id}/resolve` | [students.ts](echoshala-teacher-portal/server/routes/students.ts) | resolve | student_questions, audit_log | Teacher: `pages/QuestionsPage.tsx` |
| `GET /teacher/assignments` | [assignments.ts](echoshala-teacher-portal/server/routes/assignments.ts) | assignmentsOf | assignments, assignment_students, assignment_submissions | Teacher: `pages/AssignmentsPage.tsx, LearningPanel.tsx` |
| `POST /teacher/assignments` | [assignments.ts](echoshala-teacher-portal/server/routes/assignments.ts) | addAssignment | assignments, assignment_students, audit_log | Teacher: `pages/AssignmentsPage.tsx` |
| `GET /teacher/assignments/{id}` | [assignments.ts](echoshala-teacher-portal/server/routes/assignments.ts) | findAssignment | assignments, assignment_students | **None** |
| `PATCH /teacher/assignments/{id}` | [assignments.ts](echoshala-teacher-portal/server/routes/assignments.ts) | saveAssignment | assignments, assignment_students, audit_log | Teacher: `pages/AssignmentsPage.tsx` |
| `GET /teacher/assignments/{id}/submissions` | [assignments.ts](echoshala-teacher-portal/server/routes/assignments.ts) | submissionsOf | assignment_submissions | Teacher: `pages/AssignmentsPage.tsx` |
| `GET /student/config` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | – | – | Student: `services/config.ts` |
| `POST /student/auth/login` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | StudentAccess.signIn | student_access, student_sessions, student_events | Student: `services/sync.ts` |
| `POST /student/auth/logout` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | StudentAccess.signOut | student_sessions | Student: `services/sync.ts` |
| `GET /student/me` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | toMe | student_profiles | Student: `services/sync.ts` |
| `PATCH /student/me` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | – | student_profiles | Student: `services/sync.ts` |
| `GET /student/catalogue` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | catalogueFor | chapters, topics, echomaps, echomap_versions | Student: `services/library.ts` |
| `GET /student/lessons/{topicId}/{part}` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | Library.part, recordingsOf | echomap_versions, audio_assets | Student: `services/lessons.ts, downloads.ts` |
| `GET /student/audio/{id}` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | LessonJobs.file | audio_assets | Student: `services/recordings.ts, downloads.ts` |
| `POST /student/sync` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | Sync.receive | student_events, progress_events, learning_sessions, student_concept_mastery, topic_completions | Student: `services/sync.ts` |
| `GET /student/events` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | eventsAfter | student_events | Student: `services/sync.ts` |
| `GET /student/twin` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | recordOf, catalogueFor | student_events, echomap_versions | **None** |
| `GET /student/questions` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | toAsked | student_questions, teacher_replies | Student: `services/questions.ts` |
| `POST /student/questions` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | route (answers.ts), notify | student_questions, ai_attempts, notifications | Student: `services/questions.ts` |
| `GET /student/questions/{id}` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | toAsked | student_questions, teacher_replies | **None** |
| `POST /student/questions/{id}/teacher` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | notify | student_questions, notifications | Student: `services/questions.ts` |
| `POST /student/questions/{id}/seen` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | – | student_questions | Student: `services/questions.ts` |
| `POST /student/voice` | [student.ts](echoshala-teacher-portal/server/routes/student.ts) | sarvamHearing | none; the sound is not stored | Student: `voice/recognition.ts` |
| `GET /student-app/lessons` | [studentApp.ts](echoshala-teacher-portal/server/routes/studentApp.ts) | published | echomaps, echomap_versions | **None** |
| `GET /student-app/lessons/{id}/audio` | [studentApp.ts](echoshala-teacher-portal/server/routes/studentApp.ts) | – | audio_assets | **None** |
| `GET /student-app/audio/{id}` | [studentApp.ts](echoshala-teacher-portal/server/routes/studentApp.ts) | LessonJobs.file | audio_assets | **None** |
| `GET /student-app/students/{code}/answers` | [studentApp.ts](echoshala-teacher-portal/server/routes/studentApp.ts) | – | student_questions, teacher_replies | **None** |

Every signed-in request also reads `portal_sessions` (teachers) or `student_sessions` (students) before the route starts. That is left out of the table.

## 6. Table to file map

Found by searching the server code for each table name after `from`, `join`, `insert into`, `update` or `delete from`. Test files are left out. Paths start from `echoshala-teacher-portal/server/`.

| Table | Files that read it | Files that change it |
|---|---|---|
| `profiles` | – | `repositories/teachers.ts` |
| `teacher_profiles` | `repositories/teachers.ts` | `repositories/teachers.ts` |
| `portal_sessions` | `auth.ts`, `routes/session.ts` | `auth.ts`, `routes/session.ts` |
| `chapters` | `repositories/maps.ts`, `repositories/students.ts`, `student/events.ts`, `student/library.ts` | `data/seed.ts`, `repositories/maps.ts` |
| `topics` | `repositories/assignments.ts`, `repositories/learning.ts`, `repositories/maps.ts`, `repositories/students.ts`, `routes/assignments.ts`, `student/events.ts`, `student/library.ts` | `data/seed.ts`, `repositories/maps.ts` |
| `echomaps` | `lessons.ts`, `repositories/maps.ts`, `student/library.ts` | `repositories/maps.ts` |
| `echomap_versions` | `lessons.ts`, `repositories/maps.ts`, `student/library.ts` | `repositories/maps.ts` |
| `generation_jobs` | `jobs.ts` | `jobs.ts` |
| `ai_attempts` | – | `repositories/review.ts` |
| `verification_reports` | `repositories/review.ts` | `repositories/review.ts` |
| `echomap_edit_history` | `repositories/review.ts` | `repositories/review.ts` |
| `approval_logs` | `repositories/review.ts` | `repositories/review.ts` |
| `lesson_compilations` | `lessons.ts` | `lessons.ts` |
| `audio_assets` | `lessons.ts`, `routes/student.ts`, `routes/studentApp.ts`, `student/library.ts` | `lessons.ts` |
| `practice_questions` | – | `lessons.ts` |
| `student_profiles` | `data/seed.ts`, `repositories/assignments.ts`, `repositories/questions.ts`, `repositories/students.ts`, `routes/student.ts`, `routes/studentApp.ts`, `student/access.ts` | `repositories/students.ts`, `routes/student.ts` |
| `student_teachers` | `repositories/students.ts`, `routes/student.ts` | `repositories/students.ts` |
| `topic_completions` | `repositories/learning.ts`, `repositories/students.ts` | `repositories/students.ts`, `student/events.ts` |
| `learning_sessions` | `repositories/learning.ts`, `student/events.ts` | `repositories/learning.ts`, `student/events.ts` |
| `progress_events` | `repositories/learning.ts` | `repositories/learning.ts`, `student/events.ts` |
| `student_concept_mastery` | `repositories/learning.ts` | `repositories/learning.ts` |
| `learning_status_decisions` | `repositories/learning.ts` | `repositories/learning.ts` |
| `assignments` | `repositories/assignments.ts` | `data/seed.ts`, `repositories/assignments.ts` |
| `assignment_students` | `repositories/assignments.ts` | `data/seed.ts`, `repositories/assignments.ts` |
| `assignment_submissions` | `repositories/assignments.ts` | `data/seed.ts` |
| `student_questions` | `repositories/questions.ts`, `routes/student.ts`, `routes/studentApp.ts` | `data/seed.ts`, `repositories/questions.ts`, `routes/student.ts` |
| `teacher_replies` | `repositories/questions.ts`, `routes/student.ts`, `routes/studentApp.ts` | `data/seed.ts`, `repositories/questions.ts` |
| `notifications` | `repositories/activity.ts` | `data/seed.ts`, `repositories/activity.ts`, `routes/account.ts` |
| `data_requests` | `routes/account.ts` | `routes/account.ts` |
| `audit_log` | `repositories/activity.ts` | `repositories/activity.ts` |
| `student_access` | `data/seed.ts`, `student/access.ts` | `student/access.ts` |
| `student_sessions` | `student/access.ts` | `student/access.ts` |
| `student_events` | `student/events.ts` | `student/access.ts`, `student/events.ts` |
| `teachers` (view) | `auth.ts`, `data/seed.ts`, `jobs.ts`, `repositories/activity.ts`, `repositories/teachers.ts`, `routes/demo.ts` | – |
| `echomap_library` (view) | `data/seed.ts`, `repositories/activity.ts`, `repositories/maps.ts` | – |

Things this table shows:

- `practice_questions` is written after approval, but no feature reads it. A test only counts its rows.
- `assignment_submissions` is written only by the seed data. No route lets a student hand in work.
- `profiles` is read through the `teachers` view.
- `ai_attempts` is written but has no screen. It is a record for developers.

## 7. Central and shared files

These are the files most other files depend on. Change them with care, and run both test suites afterwards.

| File | Imported by |
|---|---|
| [echoshala-teacher-portal/shared/portal.ts](echoshala-teacher-portal/shared/portal.ts) | 70 files |
| [echoshala-student-portal/src/content/types.ts](echoshala-student-portal/src/content/types.ts) | 43 files |
| [echoshala-teacher-portal/src/hooks/language.ts](echoshala-teacher-portal/src/hooks/language.ts) | 43 files |
| [echoshala-teacher-portal/shared/echomap.ts](echoshala-teacher-portal/shared/echomap.ts) | 32 files |
| [echoshala-teacher-portal/server/db/database.ts](echoshala-teacher-portal/server/db/database.ts) | 30 files |
| [echoshala-student-portal/src/i18n/index.ts](echoshala-student-portal/src/i18n/index.ts) | 28 files |
| [echoshala-student-portal/src/shared.ts](echoshala-student-portal/src/shared.ts) | 25 files |
| [echoshala-student-portal/src/audio/index.ts](echoshala-student-portal/src/audio/index.ts) | 23 files |
| [echoshala-student-portal/src/state/settings.ts](echoshala-student-portal/src/state/settings.ts) | 21 files |
| [echoshala-student-portal/src/components/ui/Button.tsx](echoshala-student-portal/src/components/ui/Button.tsx) | 20 files |
| [echoshala-teacher-portal/src/hooks/session.ts](echoshala-teacher-portal/src/hooks/session.ts) | 20 files |
| [echoshala-teacher-portal/src/components/ui/Feedback.tsx](echoshala-teacher-portal/src/components/ui/Feedback.tsx) | 20 files |
| [echoshala-student-portal/src/learning/record.ts](echoshala-student-portal/src/learning/record.ts) | 19 files |
| [echoshala-teacher-portal/src/i18n/en.ts](echoshala-teacher-portal/src/i18n/en.ts) | 19 files |
| [echoshala-teacher-portal/src/lib/api.ts](echoshala-teacher-portal/src/lib/api.ts) | 18 files |
| [echoshala-student-portal/src/components/ui/bits.tsx](echoshala-student-portal/src/components/ui/bits.tsx) | 17 files |
| [echoshala-student-portal/src/voice/guide.ts](echoshala-student-portal/src/voice/guide.ts) | 17 files |
| [echoshala-teacher-portal/src/components/ui/Button.tsx](echoshala-teacher-portal/src/components/ui/Button.tsx) | 17 files |
| [echoshala-teacher-portal/src/components/ui/Field.tsx](echoshala-teacher-portal/src/components/ui/Field.tsx) | 16 files |
| [echoshala-student-portal/src/state/createStore.ts](echoshala-student-portal/src/state/createStore.ts) | 15 files |
| [echoshala-teacher-portal/server/errors.ts](echoshala-teacher-portal/server/errors.ts) | 15 files |
| [echoshala-teacher-portal/src/hooks/useResource.ts](echoshala-teacher-portal/src/hooks/useResource.ts) | 14 files |
| [echoshala-student-portal/src/content/catalogue.ts](echoshala-student-portal/src/content/catalogue.ts) | 13 files |
| [echoshala-student-portal/src/services/api.ts](echoshala-student-portal/src/services/api.ts) | 11 files |
| [echoshala-teacher-portal/src/components/ui/PageHeader.tsx](echoshala-teacher-portal/src/components/ui/PageHeader.tsx) | 11 files |

**Files used by more than one program.** `echoshala-teacher-portal/shared/` is imported by the server, the Teacher Portal and the Student Portal. The Student Portal takes everything through one file, [src/shared.ts](echoshala-student-portal/src/shared.ts), so a move of the folder needs one edit there.

| Shared file | Used by the server | Used by the Teacher Portal | Used by the Student Portal |
|---|---|---|---|
| [diff.ts](echoshala-teacher-portal/shared/diff.ts) | 3 | 1 | 0 |
| [echomap.ts](echoshala-teacher-portal/shared/echomap.ts) | 17 | 13 | 0 |
| [graph.ts](echoshala-teacher-portal/shared/graph.ts) | 2 | 0 | 1 |
| [learning.ts](echoshala-teacher-portal/shared/learning.ts) | 4 | 0 | 0 |
| [lesson.ts](echoshala-teacher-portal/shared/lesson.ts) | 2 | 1 | 0 |
| [portal.ts](echoshala-teacher-portal/shared/portal.ts) | 32 | 34 | 0 |
| [progress.ts](echoshala-teacher-portal/shared/progress.ts) | 2 | 1 | 0 |
| [student.ts](echoshala-teacher-portal/shared/student.ts) | 6 | 0 | 1 |

## 8. Unused files, circular imports and duplicates

**Circular imports:** none. **Imports of missing files:** none.

**Files that nothing imports.** Most are entry points or configuration, which is normal:

| File | Why |
|---|---|
| [echoshala-student-portal/drafts/concepts.ts](echoshala-student-portal/drafts/concepts.ts) | **Unused.** Old lesson drafts, kept for reference |
| [echoshala-student-portal/drafts/lessons.ts](echoshala-student-portal/drafts/lessons.ts) | **Unused.** Old lesson drafts, kept for reference |
| [echoshala-student-portal/eslint.config.js](echoshala-student-portal/eslint.config.js) | Configuration, read by a tool |
| [echoshala-student-portal/src/main.tsx](echoshala-student-portal/src/main.tsx) | Entry point, see section 2 |
| [echoshala-student-portal/vite.config.ts](echoshala-student-portal/vite.config.ts) | Configuration, read by a tool |
| [echoshala-teacher-portal/eslint.config.js](echoshala-teacher-portal/eslint.config.js) | Configuration, read by a tool |
| [echoshala-teacher-portal/server/db/manage.ts](echoshala-teacher-portal/server/db/manage.ts) | Entry point, see section 2 |
| [echoshala-teacher-portal/server/index.ts](echoshala-teacher-portal/server/index.ts) | Entry point, see section 2 |
| [echoshala-teacher-portal/server/openapi.ts](echoshala-teacher-portal/server/openapi.ts) | Entry point, see section 2 |
| [echoshala-teacher-portal/src/main.tsx](echoshala-teacher-portal/src/main.tsx) | Entry point, see section 2 |
| [echoshala-teacher-portal/vite.config.ts](echoshala-teacher-portal/vite.config.ts) | Configuration, read by a tool |
| [echoshala-teacher-portal/server/demo-signup.ts](echoshala-teacher-portal/server/demo-signup.ts) | Entry point, see section 2 |
| [echoshala-student-portal/scripts/sw.js](echoshala-student-portal/scripts/sw.js) | Entry point, see section 2 |

**Package installed but not used:** `recharts` in the Teacher Portal. No file imports it.

**Exports no other file uses:** student `getConfig`, `DEFAULTS`, `countSide`, `toActivities`; server `verifyContent`, `sarvamHearing`, `changedSections`, `passagesOf`; shared `describeGraph`, `trendOf`. `getConfig` is not used anywhere, not even in its own file. The others are used only inside their own file, so they need no `export`.

**Similar code in both apps:** Logo, Button, Dialog, FlowButton, AvatarStack, `buttonStyles` and the theme colours each exist twice. Atom counting for equations also exists twice. A fix in one copy does not reach the other.

## 9. Important execution flows

Short chains. Each links to the full step-by-step description.

| Flow | Chain |
|---|---|
| [Teacher signs in](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#91-teacher-signs-in) | LoginPage → `POST /auth/login` → Auth.signIn → Supabase Auth → `portal_sessions` → cookie → AppShell |
| [Teacher resets a forgotten password](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#92-teacher-resets-a-forgotten-password) | ResetPasswordPage → `POST /auth/password/forgot` → Supabase email → `POST /auth/password/reset` → all sessions ended |
| [Teacher drafts an EchoMap from a passage](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#93-teacher-drafts-an-echomap-from-a-passage) | NewMapPage → `POST /echomaps/generate` → DraftJobs → ai/pipeline → `echomap_versions` → NewMapPage asks `GET /jobs/:id` → ReviewPage |
| [Teacher edits and saves a draft](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#94-teacher-edits-and-saves-a-draft) | ReviewPage → ItemEditor → `PATCH /echomaps/:id` → maps.saveContent → rule checks → `echomap_edit_history` |
| [Teacher verifies sections and approves](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#95-teacher-verifies-sections-and-approves) | ReviewPage → `POST …/review` for each section → `POST …/approve` → maps.approve → `approval_logs`, `topics`, `lesson_compilations` |
| [Recordings are made after approval](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#96-recordings-are-made-after-approval) | Approval → LessonJobs → speech.ts → Supabase Storage → `audio_assets` → AudioPanel |
| [Teacher opens the dashboard](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#97-teacher-opens-the-dashboard) | DashboardPage → `GET /teacher/dashboard` → repository functions for counts and short lists → `echomap_library`, `student_profiles`, `student_questions` and others |
| [Teacher searches the library](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#98-teacher-searches-the-library) | LibraryPage → `GET /echomaps` → findMaps → `echomap_library` |
| [Teacher looks at a student and decides a learning status](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#99-teacher-looks-at-a-student-and-decides-a-learning-status) | StudentPage → LearningPanel → `GET …/progress` → learningOf → suggestStatus → `POST …/status` → `learning_status_decisions` |
| [Teacher gives a student a PIN](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#910-teacher-gives-a-student-a-pin) | PinDialog → `POST …/pin` → StudentAccess.setPin → Supabase Auth and `student_access` → PIN shown once |
| [Teacher sets an assignment](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#911-teacher-sets-an-assignment) | AssignmentsPage → `POST /teacher/assignments` → addAssignment → `assignments`, `assignment_students` → **stops: students do not see it** |
| [Teacher answers a question](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#912-teacher-answers-a-question) | QuestionsPage → `POST …/reply` → `teacher_replies` → Student Portal reads it with `GET /student/questions` |
| [Teacher changes settings](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#913-teacher-changes-settings) | Cards → `PATCH /me` → saveTeacher → `profiles`, `teacher_profiles` → session state |
| [Student signs in](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#914-student-signs-in) | Student LoginPage → services/sync → `POST /student/auth/login` → StudentAccess.signIn → `student_sessions` → first sync |
| [Student opens a lesson](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#915-student-opens-a-lesson) | LearnPages → services/library → LessonPage → services/lessons → `GET /student/lessons/:topicId/:part` → Library.part |
| [Student listens to a lesson](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#916-student-listens-to-a-lesson) | Player → audio/index → recording if there is one, otherwise the device voice |
| [Student explores a graph](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#917-student-explores-a-graph) | Explorer → GraphExplorer → audio tones and spoken points → event in the outbox |
| [Student answers a question](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#918-student-answers-a-question) | Quiz → learning event → `applyEvent` on the device → outbox → `POST /student/sync` |
| [Student uses Concept Rescue](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#919-student-uses-concept-rescue) | RescuePages → learning/* finds the gap → short lesson and check → event |
| [Student asks a question](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#920-student-asks-a-question) | AskPanel → services/questions → `POST /student/questions` → answers.ts → approved text, or the teacher |
| [Student gives a voice command](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#921-student-gives-a-voice-command) | voice/recognition → the browser's own recognition or `POST /student/voice` → voice commands → page action |
| [Student saves a lesson for offline use](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#922-student-saves-a-lesson-for-offline-use) | OfflinePage → services/downloads → lessons and recordings → IndexedDB |
| [Work done offline reaches the teacher](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#923-work-done-offline-reaches-the-teacher) | Outbox → `POST /student/sync` → Sync.receive → `student_events` and the teacher's tables → LearningPanel |
| [Student opens My Learning Twin](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#924-student-opens-my-learning-twin) | TwinPage → learning/* → the record on the device, brought up to date from `GET /student/events` |
| [Student signs out](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md#925-student-signs-out) | SettingsPage → services/sync → last sync → `POST /student/auth/logout` → device storage cleared |

## 10. Full import list

Every code file, what it imports from this repository, the packages it needs, and which files import it. Paths are shortened: `src/…` and `server/…` belong to the app named in the heading, and files from the other app are marked.

### 10.1 Teacher Portal, server and shared rules

- **[eslint.config.js](echoshala-teacher-portal/eslint.config.js)**
  - Uses: none
  - Packages: `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint/config`, `globals`, `typescript-eslint`
  - Used by: none
- **[server/ai/pipeline.ts](echoshala-teacher-portal/server/ai/pipeline.ts)**
  - Uses: `server/ai/provider.ts`, `shared/echomap.ts`, `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/jobs.ts`, `server/repositories/review.ts`, `server/routes/maps.ts`, `server/routes/student.ts`, `server/student/answers.ts`
- **[server/ai/provider.ts](echoshala-teacher-portal/server/ai/provider.ts)**
  - Uses: none
  - Packages: `@anthropic-ai/sdk`, `@anthropic-ai/sdk/helpers/beta/zod`, `@google/genai`, `zod`
  - Used by: `server/ai/pipeline.ts`, `server/app.ts`, `server/context.ts`, `server/index.ts`, `server/jobs.ts`, `server/portal.test.ts`, `server/routes/student.ts`, `server/student.test.ts`, `server/student/answers.ts`, `server/workflow.test.ts`
- **[server/app.ts](echoshala-teacher-portal/server/app.ts)**
  - Uses: `server/ai/provider.ts`, `server/auth.ts`, `server/context.ts`, `server/data/seed.ts`, `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/prefix.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/session.ts`, `server/routes/student.ts`, `server/routes/studentApp.ts`, `server/routes/students.ts`, `server/speech.ts`, `server/storage.ts`, `server/student/access.ts`, `shared/learning.ts`, `shared/portal.ts`
  - Packages: `@fastify/cookie`, `@fastify/rate-limit`, `@fastify/static`, `@fastify/swagger`, `@fastify/swagger-ui`, `fastify`, `fastify-type-provider-zod`, `node:fs`, `zod`
  - Used by: `server/index.ts`, `server/openapi.ts`, `server/student.test.ts`, `server/testing.ts`
- **[server/auth.ts](echoshala-teacher-portal/server/auth.ts)**
  - Uses: `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `server/repositories/teachers.ts`, `shared/portal.ts`
  - Packages: `fastify`, `node:crypto`
  - Used by: `server/app.ts`, `server/context.ts`, `server/language.test.ts`, `server/routes/account.ts`, `server/routes/session.ts`, `server/student/access.ts`
- **[server/checker.ts](echoshala-teacher-portal/server/checker.ts)**
  - Uses: `shared/echomap.ts`, `shared/portal.ts`
  - Used by: `server/maps.ts`, `server/portal.test.ts`, `server/student/library.ts`
- **[server/config.ts](echoshala-teacher-portal/server/config.ts)**
  - Uses: `server/db/database.ts`, `server/identity.ts`, `server/speech.ts`, `server/storage.ts`, `shared/learning.ts`, `shared/portal.ts`
  - Packages: `node:fs`, `node:url`, `zod`
  - Used by: `server/db/manage.ts`, `server/index.ts`, `server/openapi.ts`
- **[server/context.ts](echoshala-teacher-portal/server/context.ts)**
  - Uses: `server/ai/provider.ts`, `server/auth.ts`, `server/db/database.ts`, `server/errors.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/student/access.ts`, `shared/portal.ts`
  - Packages: `fastify`, `fastify-type-provider-zod`, `node:http`, `zod`
  - Used by: `server/app.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/session.ts`, `server/routes/student.ts`, `server/routes/studentApp.ts`, `server/routes/students.ts`
- **[server/data/chapters.ts](echoshala-teacher-portal/server/data/chapters.ts)**
  - Uses: `server/data/ids.ts`, `shared/portal.ts`
  - Used by: `server/data/registrations.ts`, `server/data/seed.ts`, `server/portal.test.ts`
- **[server/data/ids.ts](echoshala-teacher-portal/server/data/ids.ts)**
  - Uses: none
  - Packages: `node:crypto`
  - Used by: `Student Portal: tests/student.test.ts`, `server/data/chapters.ts`, `server/data/registrations.ts`, `server/data/seed.ts`, `server/portal.test.ts`, `server/student.test.ts`, `server/testing.ts`, `server/workflow.test.ts`
- **[server/data/registrations.ts](echoshala-teacher-portal/server/data/registrations.ts)**
  - Uses: `server/data/chapters.ts`, `server/data/ids.ts`, `server/repositories/learning.ts`, `shared/portal.ts`
  - Used by: `server/data/seed.ts`, `server/portal.test.ts`, `server/routes/demo.ts`
- **[server/data/samples.ts](echoshala-teacher-portal/server/data/samples.ts)**
  - Uses: `shared/echomap.ts`
  - Used by: `Student Portal: tests/student.test.ts`, `server/data/seed.ts`, `server/language.test.ts`, `server/portal.test.ts`, `server/routes/maps.ts`, `server/student.test.ts`, `server/workflow.test.ts`
- **[server/data/seed.ts](echoshala-teacher-portal/server/data/seed.ts)**
  - Uses: `server/data/chapters.ts`, `server/data/ids.ts`, `server/data/registrations.ts`, `server/data/samples.ts`, `server/db/database.ts`, `server/identity.ts`, `server/lessons.ts`, `server/maps.ts`, `server/repositories/activity.ts`, `server/repositories/learning.ts`, `server/repositories/maps.ts`, `server/repositories/review.ts`, `server/repositories/students.ts`, `server/repositories/teachers.ts`, `server/student/access.ts`, `shared/echomap.ts`, `shared/portal.ts`
  - Used by: `server/app.ts`, `server/db/manage.ts`, `server/index.ts`, `server/portal.test.ts`, `server/routes/demo.ts`, `server/testing.ts`
- **[server/db/database.ts](echoshala-teacher-portal/server/db/database.ts)**
  - Uses: none
  - Packages: `@electric-sql/pglite`, `node:fs`, `pg`
  - Used by: `server/app.ts`, `server/auth.ts`, `server/config.ts`, `server/context.ts`, `server/data/seed.ts`, `server/db/migrate.ts`, `server/identity.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/openapi.ts`, `server/repositories/activity.ts`, `server/repositories/assignments.ts`, `server/repositories/learning.ts`, `server/repositories/maps.ts`, `server/repositories/questions.ts`, `server/repositories/review.ts`, `server/repositories/students.ts`, `server/repositories/teachers.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/session.ts`, `server/routes/student.ts`, `server/routes/studentApp.ts`, `server/student.test.ts`, `server/student/access.ts`, `server/student/events.ts`, `server/student/library.ts`, `server/testing.ts`
- **[server/db/manage.ts](echoshala-teacher-portal/server/db/manage.ts)**
  - Uses: `server/config.ts`, `server/data/seed.ts`, `server/db/migrate.ts`
  - Used by: none
- **[server/db/migrate.ts](echoshala-teacher-portal/server/db/migrate.ts)**
  - Uses: `server/db/database.ts`
  - Packages: `node:fs`
  - Used by: `server/db/manage.ts`, `server/index.ts`, `server/openapi.ts`, `server/portal.test.ts`, `server/testing.ts`
- **[server/demo-signup.ts](echoshala-teacher-portal/server/demo-signup.ts)**
  - Uses: none
  - Used by: none
- **[server/errors.ts](echoshala-teacher-portal/server/errors.ts)**
  - Uses: none
  - Used by: `server/app.ts`, `server/auth.ts`, `server/context.ts`, `server/identity.ts`, `server/jobs.ts`, `server/maps.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/student.ts`, `server/routes/studentApp.ts`, `server/routes/students.ts`, `server/student/access.ts`
- **[server/identity.ts](echoshala-teacher-portal/server/identity.ts)**
  - Uses: `server/db/database.ts`, `server/errors.ts`
  - Packages: `@supabase/supabase-js`, `node:crypto`
  - Used by: `server/app.ts`, `server/auth.ts`, `server/config.ts`, `server/data/seed.ts`, `server/openapi.ts`, `server/routes/student.ts`, `server/routes/studentApp.ts`, `server/student/access.ts`, `server/supabase.test.ts`, `server/testing.ts`
- **[server/index.ts](echoshala-teacher-portal/server/index.ts)**
  - Uses: `server/ai/provider.ts`, `server/app.ts`, `server/config.ts`, `server/data/seed.ts`, `server/db/migrate.ts`
  - Packages: `node:fs`
  - Used by: none
- **[server/jobs.ts](echoshala-teacher-portal/server/jobs.ts)**
  - Uses: `server/ai/pipeline.ts`, `server/ai/provider.ts`, `server/db/database.ts`, `server/errors.ts`, `server/maps.ts`, `server/repositories/activity.ts`, `server/repositories/maps.ts`, `server/repositories/review.ts`, `server/repositories/teachers.ts`, `server/worker.ts`, `shared/echomap.ts`, `shared/portal.ts`
  - Packages: `node:crypto`
  - Used by: `server/app.ts`, `server/context.ts`, `server/language.test.ts`, `server/routes/maps.ts`
- **[server/language.test.ts](echoshala-teacher-portal/server/language.test.ts)**
  - Uses: `server/auth.ts`, `server/data/samples.ts`, `server/jobs.ts`, `server/testing.ts`, `shared/echomap.ts`, `src/i18n/en.ts`, `src/i18n/hi.ts`, `src/i18n/mr.ts`, `src/i18n/serverText.ts`
  - Packages: `node:assert/strict`, `node:fs`, `node:test`
  - Used by: none
- **[server/lessons.ts](echoshala-teacher-portal/server/lessons.ts)**
  - Uses: `server/db/database.ts`, `server/speech.ts`, `server/storage.ts`, `server/worker.ts`, `shared/echomap.ts`, `shared/lesson.ts`, `shared/portal.ts`
  - Packages: `node:crypto`
  - Used by: `server/app.ts`, `server/context.ts`, `server/data/seed.ts`, `server/routes/maps.ts`
- **[server/maps.ts](echoshala-teacher-portal/server/maps.ts)**
  - Uses: `server/checker.ts`, `server/errors.ts`, `shared/diff.ts`, `shared/echomap.ts`, `shared/portal.ts`
  - Packages: `node:crypto`
  - Used by: `server/data/seed.ts`, `server/jobs.ts`, `server/repositories/review.ts`, `server/routes/maps.ts`
- **[server/materials.ts](echoshala-teacher-portal/server/materials.ts)**
  - Uses: `shared/echomap.ts`, `shared/portal.ts`
  - Used by: `server/routes/students.ts`
- **[server/openapi.ts](echoshala-teacher-portal/server/openapi.ts)**
  - Uses: `server/app.ts`, `server/config.ts`, `server/db/database.ts`, `server/db/migrate.ts`, `server/identity.ts`
  - Packages: `node:fs`
  - Used by: none
- **[server/portal.test.ts](echoshala-teacher-portal/server/portal.test.ts)**
  - Uses: `server/ai/provider.ts`, `server/checker.ts`, `server/data/chapters.ts`, `server/data/ids.ts`, `server/data/registrations.ts`, `server/data/samples.ts`, `server/data/seed.ts`, `server/db/migrate.ts`, `server/repositories/students.ts`, `server/testing.ts`, `shared/echomap.ts`, `shared/portal.ts`, `shared/progress.ts`
  - Packages: `node:assert/strict`, `node:test`
  - Used by: none
- **[server/prefix.ts](echoshala-teacher-portal/server/prefix.ts)**
  - Uses: none
  - Used by: `server/app.ts`, `server/routes/student.ts`
- **[server/report.ts](echoshala-teacher-portal/server/report.ts)**
  - Uses: `shared/echomap.ts`
  - Used by: `server/repositories/review.ts`
- **[server/repositories/activity.ts](echoshala-teacher-portal/server/repositories/activity.ts)**
  - Uses: `server/db/database.ts`, `shared/portal.ts`
  - Used by: `server/data/seed.ts`, `server/jobs.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/session.ts`, `server/routes/student.ts`, `server/routes/students.ts`
- **[server/repositories/assignments.ts](echoshala-teacher-portal/server/repositories/assignments.ts)**
  - Uses: `server/db/database.ts`, `shared/portal.ts`
  - Used by: `server/routes/assignments.ts`, `server/routes/students.ts`
- **[server/repositories/learning.ts](echoshala-teacher-portal/server/repositories/learning.ts)**
  - Uses: `server/db/database.ts`, `shared/learning.ts`, `shared/portal.ts`
  - Used by: `server/data/registrations.ts`, `server/data/seed.ts`, `server/repositories/students.ts`, `server/routes/students.ts`, `server/student/events.ts`
- **[server/repositories/maps.ts](echoshala-teacher-portal/server/repositories/maps.ts)**
  - Uses: `server/db/database.ts`, `shared/echomap.ts`, `shared/portal.ts`
  - Used by: `server/data/seed.ts`, `server/jobs.ts`, `server/routes/maps.ts`, `server/routes/students.ts`
- **[server/repositories/questions.ts](echoshala-teacher-portal/server/repositories/questions.ts)**
  - Uses: `server/db/database.ts`, `shared/portal.ts`
  - Used by: `server/routes/students.ts`
- **[server/repositories/review.ts](echoshala-teacher-portal/server/repositories/review.ts)**
  - Uses: `server/ai/pipeline.ts`, `server/db/database.ts`, `server/maps.ts`, `server/report.ts`, `shared/echomap.ts`, `shared/portal.ts`
  - Used by: `server/data/seed.ts`, `server/jobs.ts`, `server/routes/maps.ts`, `server/routes/student.ts`
- **[server/repositories/students.ts](echoshala-teacher-portal/server/repositories/students.ts)**
  - Uses: `server/db/database.ts`, `server/repositories/learning.ts`, `shared/portal.ts`, `shared/progress.ts`
  - Used by: `server/data/seed.ts`, `server/portal.test.ts`, `server/routes/demo.ts`, `server/routes/maps.ts`, `server/routes/students.ts`
- **[server/repositories/teachers.ts](echoshala-teacher-portal/server/repositories/teachers.ts)**
  - Uses: `server/db/database.ts`, `shared/portal.ts`
  - Used by: `server/auth.ts`, `server/data/seed.ts`, `server/jobs.ts`, `server/routes/account.ts`, `server/routes/session.ts`, `server/testing.ts`
- **[server/routes/account.ts](echoshala-teacher-portal/server/routes/account.ts)**
  - Uses: `server/auth.ts`, `server/context.ts`, `server/db/database.ts`, `server/errors.ts`, `server/repositories/activity.ts`, `server/repositories/teachers.ts`, `shared/diff.ts`, `shared/portal.ts`
  - Packages: `node:crypto`, `zod`
  - Used by: `server/app.ts`, `server/routes/session.ts`
- **[server/routes/assignments.ts](echoshala-teacher-portal/server/routes/assignments.ts)**
  - Uses: `server/context.ts`, `server/db/database.ts`, `server/errors.ts`, `server/repositories/activity.ts`, `server/repositories/assignments.ts`, `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/app.ts`
- **[server/routes/audio.ts](echoshala-teacher-portal/server/routes/audio.ts)**
  - Uses: `server/context.ts`, `server/errors.ts`, `server/repositories/activity.ts`, `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/app.ts`
- **[server/routes/demo.ts](echoshala-teacher-portal/server/routes/demo.ts)**
  - Uses: `server/context.ts`, `server/data/registrations.ts`, `server/data/seed.ts`, `server/db/database.ts`, `server/errors.ts`, `server/repositories/activity.ts`, `server/repositories/students.ts`
  - Packages: `zod`
  - Used by: `server/app.ts`
- **[server/routes/maps.ts](echoshala-teacher-portal/server/routes/maps.ts)**
  - Uses: `server/ai/pipeline.ts`, `server/context.ts`, `server/data/samples.ts`, `server/db/database.ts`, `server/errors.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/maps.ts`, `server/repositories/activity.ts`, `server/repositories/maps.ts`, `server/repositories/review.ts`, `server/repositories/students.ts`, `shared/echomap.ts`, `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/app.ts`, `server/routes/studentApp.ts`
- **[server/routes/session.ts](echoshala-teacher-portal/server/routes/session.ts)**
  - Uses: `server/auth.ts`, `server/context.ts`, `server/db/database.ts`, `server/repositories/activity.ts`, `server/repositories/teachers.ts`, `server/routes/account.ts`, `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/app.ts`
- **[server/routes/student.ts](echoshala-teacher-portal/server/routes/student.ts)**
  - Uses: `server/ai/pipeline.ts`, `server/ai/provider.ts`, `server/context.ts`, `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `server/prefix.ts`, `server/repositories/activity.ts`, `server/repositories/review.ts`, `server/speech.ts`, `server/student/access.ts`, `server/student/answers.ts`, `server/student/events.ts`, `server/student/library.ts`, `shared/portal.ts`, `shared/student.ts`
  - Packages: `fastify`, `node:crypto`, `zod`
  - Used by: `server/app.ts`
- **[server/routes/studentApp.ts](echoshala-teacher-portal/server/routes/studentApp.ts)**
  - Uses: `server/context.ts`, `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `server/routes/maps.ts`
  - Packages: `node:crypto`, `zod`
  - Used by: `server/app.ts`
- **[server/routes/students.ts](echoshala-teacher-portal/server/routes/students.ts)**
  - Uses: `server/context.ts`, `server/errors.ts`, `server/materials.ts`, `server/repositories/activity.ts`, `server/repositories/assignments.ts`, `server/repositories/learning.ts`, `server/repositories/maps.ts`, `server/repositories/questions.ts`, `server/repositories/students.ts`, `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/app.ts`
- **[server/speech.test.ts](echoshala-teacher-portal/server/speech.test.ts)**
  - Uses: `server/speech.ts`
  - Packages: `node:assert/strict`, `node:test`
  - Used by: none
- **[server/speech.ts](echoshala-teacher-portal/server/speech.ts)**
  - Uses: `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/app.ts`, `server/config.ts`, `server/lessons.ts`, `server/routes/student.ts`, `server/speech.test.ts`, `server/student.test.ts`, `server/workflow.test.ts`
- **[server/storage.ts](echoshala-teacher-portal/server/storage.ts)**
  - Uses: none
  - Packages: `@supabase/supabase-js`, `node:fs/promises`, `node:path`
  - Used by: `server/app.ts`, `server/config.ts`, `server/lessons.ts`, `server/workflow.test.ts`
- **[server/student.test.ts](echoshala-teacher-portal/server/student.test.ts)**
  - Uses: `server/ai/provider.ts`, `server/app.ts`, `server/data/ids.ts`, `server/data/samples.ts`, `server/db/database.ts`, `server/speech.ts`, `server/testing.ts`, `shared/graph.ts`, `shared/student.ts`
  - Packages: `node:assert/strict`, `node:crypto`, `node:test`
  - Used by: none
- **[server/student/access.ts](echoshala-teacher-portal/server/student/access.ts)**
  - Uses: `server/auth.ts`, `server/db/database.ts`, `server/errors.ts`, `server/identity.ts`, `shared/student.ts`
  - Packages: `fastify`, `node:crypto`
  - Used by: `server/app.ts`, `server/context.ts`, `server/data/seed.ts`, `server/routes/student.ts`, `server/student/events.ts`
- **[server/student/answers.ts](echoshala-teacher-portal/server/student/answers.ts)**
  - Uses: `server/ai/pipeline.ts`, `server/ai/provider.ts`, `server/student/library.ts`, `shared/student.ts`
  - Packages: `zod`
  - Used by: `server/routes/student.ts`
- **[server/student/events.ts](echoshala-teacher-portal/server/student/events.ts)**
  - Uses: `server/db/database.ts`, `server/repositories/learning.ts`, `server/student/access.ts`, `server/student/library.ts`, `shared/graph.ts`, `shared/student.ts`
  - Packages: `zod`
  - Used by: `server/routes/student.ts`
- **[server/student/library.ts](echoshala-teacher-portal/server/student/library.ts)**
  - Uses: `server/checker.ts`, `server/db/database.ts`, `shared/echomap.ts`, `shared/student.ts`
  - Used by: `server/routes/student.ts`, `server/student/answers.ts`, `server/student/events.ts`
- **[server/supabase.test.ts](echoshala-teacher-portal/server/supabase.test.ts)**
  - Uses: `server/identity.ts`
  - Packages: `node:assert/strict`, `node:http`, `node:test`
  - Used by: none
- **[server/testing.ts](echoshala-teacher-portal/server/testing.ts)**
  - Uses: `server/app.ts`, `server/data/ids.ts`, `server/data/seed.ts`, `server/db/database.ts`, `server/db/migrate.ts`, `server/identity.ts`, `server/repositories/teachers.ts`, `shared/echomap.ts`, `shared/portal.ts`
  - Packages: `node:assert/strict`, `node:crypto`, `node:test`
  - Used by: `Student Portal: tests/student.test.ts`, `server/language.test.ts`, `server/portal.test.ts`, `server/student.test.ts`, `server/workflow.test.ts`
- **[server/worker.ts](echoshala-teacher-portal/server/worker.ts)**
  - Uses: none
  - Used by: `server/jobs.ts`, `server/lessons.ts`
- **[server/workflow.test.ts](echoshala-teacher-portal/server/workflow.test.ts)**
  - Uses: `server/ai/provider.ts`, `server/data/ids.ts`, `server/data/samples.ts`, `server/speech.ts`, `server/storage.ts`, `server/testing.ts`, `shared/diff.ts`, `shared/echomap.ts`, `shared/learning.ts`, `shared/lesson.ts`, `shared/portal.ts`
  - Packages: `node:assert/strict`, `node:test`
  - Used by: none
- **[shared/diff.ts](echoshala-teacher-portal/shared/diff.ts)**
  - Uses: `shared/echomap.ts`
  - Used by: `server/maps.ts`, `server/routes/account.ts`, `server/workflow.test.ts`, `src/components/echomap/ChangeList.tsx`
- **[shared/echomap.ts](echoshala-teacher-portal/shared/echomap.ts)**
  - Uses: `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/ai/pipeline.ts`, `server/checker.ts`, `server/data/samples.ts`, `server/data/seed.ts`, `server/jobs.ts`, `server/language.test.ts`, `server/lessons.ts`, `server/maps.ts`, `server/materials.ts`, `server/portal.test.ts`, `server/report.ts`, `server/repositories/maps.ts`, `server/repositories/review.ts`, `server/routes/maps.ts`, `server/student/library.ts`, `server/testing.ts`, `server/workflow.test.ts`, `shared/diff.ts`, `shared/lesson.ts`, `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/echomap/Previews.tsx`, `src/components/echomap/ReportPanel.tsx`, `src/components/echomap/SectionPanel.tsx`, `src/components/echomap/fields.ts`, `src/components/ui/Badge.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/ReviewPage.tsx`
- **[shared/graph.ts](echoshala-teacher-portal/shared/graph.ts)**
  - Uses: `shared/student.ts`
  - Used by: `Student Portal: src/shared.ts`, `server/student.test.ts`, `server/student/events.ts`
- **[shared/learning.ts](echoshala-teacher-portal/shared/learning.ts)**
  - Uses: `shared/portal.ts`
  - Packages: `zod`
  - Used by: `server/app.ts`, `server/config.ts`, `server/repositories/learning.ts`, `server/workflow.test.ts`
- **[shared/lesson.ts](echoshala-teacher-portal/shared/lesson.ts)**
  - Uses: `shared/echomap.ts`, `shared/portal.ts`
  - Used by: `server/lessons.ts`, `server/workflow.test.ts`, `src/components/echomap/LessonPreview.tsx`
- **[shared/portal.ts](echoshala-teacher-portal/shared/portal.ts)**
  - Uses: none
  - Packages: `zod`
  - Used by: `server/ai/pipeline.ts`, `server/app.ts`, `server/auth.ts`, `server/checker.ts`, `server/config.ts`, `server/context.ts`, `server/data/chapters.ts`, `server/data/registrations.ts`, `server/data/seed.ts`, `server/jobs.ts`, `server/lessons.ts`, `server/maps.ts`, `server/materials.ts`, `server/portal.test.ts`, `server/repositories/activity.ts`, `server/repositories/assignments.ts`, `server/repositories/learning.ts`, `server/repositories/maps.ts`, `server/repositories/questions.ts`, `server/repositories/review.ts`, `server/repositories/students.ts`, `server/repositories/teachers.ts`, `server/routes/account.ts`, `server/routes/assignments.ts`, `server/routes/audio.ts`, `server/routes/maps.ts`, `server/routes/session.ts`, `server/routes/student.ts`, `server/routes/students.ts`, `server/speech.ts`, `server/testing.ts`, `server/workflow.test.ts`, `shared/echomap.ts`, `shared/learning.ts`, `shared/lesson.ts`, `shared/progress.ts`, `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/echomap/MapList.tsx`, `src/components/layout/LanguageSelect.tsx`, `src/components/layout/Notifications.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/settings/ActivityList.tsx`, `src/components/settings/Cards.tsx`, `src/components/settings/Choice.tsx`, `src/components/students/AccessibilityBadge.tsx`, `src/components/students/ClassProgress.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/MaterialsPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/components/students/StudentTable.tsx`, `src/components/ui/AvatarStack.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/theme.ts`, `src/i18n/serverText.ts`, `src/i18n/translate.ts`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentPage.tsx`, `src/pages/StudentsPage.tsx`
- **[shared/progress.ts](echoshala-teacher-portal/shared/progress.ts)**
  - Uses: `shared/portal.ts`
  - Used by: `server/portal.test.ts`, `server/repositories/students.ts`, `src/components/students/ClassProgress.tsx`
- **[shared/student.ts](echoshala-teacher-portal/shared/student.ts)**
  - Uses: none
  - Used by: `Student Portal: src/shared.ts`, `server/routes/student.ts`, `server/student.test.ts`, `server/student/access.ts`, `server/student/answers.ts`, `server/student/events.ts`, `server/student/library.ts`, `shared/graph.ts`
- **[src/App.tsx](echoshala-teacher-portal/src/App.tsx)**
  - Uses: `shared/portal.ts`, `src/components/layout/AppShell.tsx`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/theme.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`, `src/lib/api.ts`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentPage.tsx`, `src/pages/StudentsPage.tsx`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/main.tsx`
- **[src/assets/echoshala-logo.jpeg](echoshala-teacher-portal/src/assets/echoshala-logo.jpeg)**
  - Uses: none
  - Used by: `src/components/ui/Logo.tsx`
- **[src/components/echomap/AudioPanel.tsx](echoshala-teacher-portal/src/components/echomap/AudioPanel.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
  - Packages: `react`
  - Used by: `src/pages/ReviewPage.tsx`
- **[src/components/echomap/ChangeList.tsx](echoshala-teacher-portal/src/components/echomap/ChangeList.tsx)**
  - Uses: `shared/diff.ts`, `shared/echomap.ts`, `src/components/echomap/fields.ts`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/hooks/useResource.ts`, `src/i18n/translate.ts`
  - Packages: `react`
  - Used by: `src/pages/ReviewPage.tsx`
- **[src/components/echomap/DecisionDialogs.tsx](echoshala-teacher-portal/src/components/echomap/DecisionDialogs.tsx)**
  - Uses: `shared/echomap.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/i18n/en.ts`
  - Packages: `react`
  - Used by: `src/pages/ReviewPage.tsx`
- **[src/components/echomap/ItemEditor.tsx](echoshala-teacher-portal/src/components/echomap/ItemEditor.tsx)**
  - Uses: `src/components/echomap/fields.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/i18n/en.ts`
  - Packages: `lucide-react`
  - Used by: `src/components/echomap/SectionPanel.tsx`
- **[src/components/echomap/ItemView.tsx](echoshala-teacher-portal/src/components/echomap/ItemView.tsx)**
  - Uses: `shared/echomap.ts`, `src/components/echomap/Previews.tsx`, `src/components/echomap/fields.ts`, `src/hooks/language.ts`, `src/i18n/en.ts`
  - Used by: `src/components/echomap/SectionPanel.tsx`
- **[src/components/echomap/LessonPreview.tsx](echoshala-teacher-portal/src/components/echomap/LessonPreview.tsx)**
  - Uses: `shared/echomap.ts`, `shared/lesson.ts`, `shared/portal.ts`, `src/components/ui/Dialog.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`
  - Packages: `react`
  - Used by: `src/pages/ReviewPage.tsx`
- **[src/components/echomap/MapList.tsx](echoshala-teacher-portal/src/components/echomap/MapList.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Badge.tsx`, `src/hooks/language.ts`
  - Packages: `react-router-dom`
  - Used by: `src/pages/DashboardPage.tsx`
- **[src/components/echomap/Previews.tsx](echoshala-teacher-portal/src/components/echomap/Previews.tsx)**
  - Uses: `shared/echomap.ts`, `src/hooks/language.ts`, `src/hooks/session.ts`
  - Used by: `src/components/echomap/ItemView.tsx`
- **[src/components/echomap/ReportPanel.tsx](echoshala-teacher-portal/src/components/echomap/ReportPanel.tsx)**
  - Uses: `shared/echomap.ts`, `src/components/ui/Button.tsx`, `src/hooks/language.ts`
  - Packages: `lucide-react`
  - Used by: `src/pages/ReviewPage.tsx`
- **[src/components/echomap/SectionPanel.tsx](echoshala-teacher-portal/src/components/echomap/SectionPanel.tsx)**
  - Uses: `shared/echomap.ts`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/fields.ts`, `src/components/ui/Button.tsx`, `src/hooks/language.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/pages/ReviewPage.tsx`
- **[src/components/echomap/fields.ts](echoshala-teacher-portal/src/components/echomap/fields.ts)**
  - Uses: `shared/echomap.ts`, `src/i18n/en.ts`
  - Used by: `src/components/echomap/ChangeList.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/SectionPanel.tsx`
- **[src/components/layout/AppShell.tsx](echoshala-teacher-portal/src/components/layout/AppShell.tsx)**
  - Uses: `src/components/layout/LanguageSelect.tsx`, `src/components/layout/Notifications.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/ui/Logo.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/i18n/en.ts`, `src/lib/api.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/components/layout/LanguageSelect.tsx](echoshala-teacher-portal/src/components/layout/LanguageSelect.tsx)**
  - Uses: `shared/portal.ts`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/lib/api.ts`
  - Used by: `src/components/layout/AppShell.tsx`, `src/pages/GeneralSettingsPage.tsx`
- **[src/components/layout/Notifications.tsx](echoshala-teacher-portal/src/components/layout/Notifications.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Rich.tsx`, `src/hooks/language.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/components/layout/AppShell.tsx`
- **[src/components/layout/ThemeToggle.tsx](echoshala-teacher-portal/src/components/layout/ThemeToggle.tsx)**
  - Uses: `shared/portal.ts`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/theme.ts`, `src/lib/api.ts`
  - Packages: `lucide-react`
  - Used by: `src/components/layout/AppShell.tsx`
- **[src/components/settings/ActivityList.tsx](echoshala-teacher-portal/src/components/settings/ActivityList.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/hooks/useResource.ts`
  - Used by: `src/pages/GeneralSettingsPage.tsx`, `src/pages/PrivacySettingsPage.tsx`
- **[src/components/settings/Cards.tsx](echoshala-teacher-portal/src/components/settings/Cards.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/lib/api.ts`
  - Packages: `react`
  - Used by: `src/pages/GeneralSettingsPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/StudentPage.tsx`
- **[src/components/settings/Choice.tsx](echoshala-teacher-portal/src/components/settings/Choice.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Field.tsx`
  - Used by: `src/components/students/StudentDialog.tsx`, `src/pages/GeneralSettingsPage.tsx`
- **[src/components/settings/SettingsTabs.tsx](echoshala-teacher-portal/src/components/settings/SettingsTabs.tsx)**
  - Uses: none
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/pages/GeneralSettingsPage.tsx`, `src/pages/PrivacySettingsPage.tsx`
- **[src/components/students/AccessibilityBadge.tsx](echoshala-teacher-portal/src/components/students/AccessibilityBadge.tsx)**
  - Uses: `shared/portal.ts`, `src/hooks/language.ts`
  - Packages: `lucide-react`
  - Used by: `src/pages/StudentPage.tsx`
- **[src/components/students/ClassProgress.tsx](echoshala-teacher-portal/src/components/students/ClassProgress.tsx)**
  - Uses: `shared/portal.ts`, `shared/progress.ts`, `src/hooks/language.ts`
  - Used by: `src/pages/StudentsPage.tsx`
- **[src/components/students/LearningPanel.tsx](echoshala-teacher-portal/src/components/students/LearningPanel.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/pages/StudentPage.tsx`
- **[src/components/students/MaterialsPanel.tsx](echoshala-teacher-portal/src/components/students/MaterialsPanel.tsx)**
  - Uses: `shared/portal.ts`, `src/hooks/language.ts`
  - Packages: `lucide-react`, `react-router-dom`
  - Used by: `src/pages/StudentPage.tsx`
- **[src/components/students/PinDialog.tsx](echoshala-teacher-portal/src/components/students/PinDialog.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/hooks/language.ts`, `src/lib/api.ts`
  - Packages: `react`
  - Used by: `src/pages/StudentPage.tsx`
- **[src/components/students/StudentDialog.tsx](echoshala-teacher-portal/src/components/students/StudentDialog.tsx)**
  - Uses: `shared/portal.ts`, `src/components/settings/Choice.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/lib/api.ts`
  - Packages: `react`
  - Used by: `src/pages/StudentPage.tsx`
- **[src/components/students/StudentTable.tsx](echoshala-teacher-portal/src/components/students/StudentTable.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/AvatarStack.tsx`, `src/hooks/language.ts`
  - Packages: `react-router-dom`
  - Used by: `src/pages/DashboardPage.tsx`, `src/pages/StudentsPage.tsx`
- **[src/components/ui/AvatarStack.tsx](echoshala-teacher-portal/src/components/ui/AvatarStack.tsx)**
  - Uses: `shared/portal.ts`, `src/hooks/language.ts`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/components/students/StudentTable.tsx`, `src/pages/StudentsPage.tsx`
- **[src/components/ui/Badge.tsx](echoshala-teacher-portal/src/components/ui/Badge.tsx)**
  - Uses: `shared/echomap.ts`, `src/hooks/language.ts`
  - Packages: `lucide-react`
  - Used by: `src/components/echomap/MapList.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/ReviewPage.tsx`
- **[src/components/ui/Button.tsx](echoshala-teacher-portal/src/components/ui/Button.tsx)**
  - Uses: `src/components/ui/buttonStyles.ts`
  - Packages: `react`
  - Used by: `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ReportPanel.tsx`, `src/components/echomap/SectionPanel.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/components/ui/Feedback.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentPage.tsx`
- **[src/components/ui/Dialog.tsx](echoshala-teacher-portal/src/components/ui/Dialog.tsx)**
  - Uses: `src/hooks/language.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ReviewPage.tsx`
- **[src/components/ui/Feedback.tsx](echoshala-teacher-portal/src/components/ui/Feedback.tsx)**
  - Uses: `src/components/ui/Button.tsx`, `src/hooks/language.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/settings/ActivityList.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentPage.tsx`, `src/pages/StudentsPage.tsx`
- **[src/components/ui/Field.tsx](echoshala-teacher-portal/src/components/ui/Field.tsx)**
  - Uses: none
  - Packages: `react`
  - Used by: `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/settings/Choice.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/StudentDialog.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/pages/StudentsPage.tsx`
- **[src/components/ui/FlowButton.tsx](echoshala-teacher-portal/src/components/ui/FlowButton.tsx)**
  - Uses: none
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/pages/DashboardPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/ResetPasswordPage.tsx`
- **[src/components/ui/Logo.tsx](echoshala-teacher-portal/src/components/ui/Logo.tsx)**
  - Uses: `src/assets/echoshala-logo.jpeg`
  - Used by: `src/components/layout/AppShell.tsx`, `src/pages/LoginPage.tsx`, `src/pages/ResetPasswordPage.tsx`
- **[src/components/ui/PageHeader.tsx](echoshala-teacher-portal/src/components/ui/PageHeader.tsx)**
  - Uses: `src/hooks/language.ts`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentPage.tsx`, `src/pages/StudentsPage.tsx`
- **[src/components/ui/Rich.tsx](echoshala-teacher-portal/src/components/ui/Rich.tsx)**
  - Uses: none
  - Packages: `react`
  - Used by: `src/components/layout/Notifications.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/QuestionsPage.tsx`
- **[src/components/ui/buttonStyles.ts](echoshala-teacher-portal/src/components/ui/buttonStyles.ts)**
  - Uses: none
  - Used by: `src/components/ui/Button.tsx`, `src/pages/LibraryPage.tsx`
- **[src/hooks/language.ts](echoshala-teacher-portal/src/hooks/language.ts)**
  - Uses: `shared/portal.ts`, `src/i18n/serverText.ts`, `src/i18n/translate.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/echomap/MapList.tsx`, `src/components/echomap/Previews.tsx`, `src/components/echomap/ReportPanel.tsx`, `src/components/echomap/SectionPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/LanguageSelect.tsx`, `src/components/layout/Notifications.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/settings/ActivityList.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/AccessibilityBadge.tsx`, `src/components/students/ClassProgress.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/MaterialsPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/components/students/StudentTable.tsx`, `src/components/ui/AvatarStack.tsx`, `src/components/ui/Badge.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/PageHeader.tsx`, `src/lib/formMessages.ts`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentPage.tsx`, `src/pages/StudentsPage.tsx`
- **[src/hooks/session.ts](echoshala-teacher-portal/src/hooks/session.ts)**
  - Uses: `shared/portal.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/echomap/Previews.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/LanguageSelect.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/StudentDialog.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ProfilePage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentsPage.tsx`
- **[src/hooks/theme.ts](echoshala-teacher-portal/src/hooks/theme.ts)**
  - Uses: `shared/portal.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`, `src/components/layout/ThemeToggle.tsx`
- **[src/hooks/useLive.ts](echoshala-teacher-portal/src/hooks/useLive.ts)**
  - Uses: none
  - Packages: `react`
  - Used by: `src/components/layout/Notifications.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/StudentPage.tsx`, `src/pages/StudentsPage.tsx`
- **[src/hooks/useResource.ts](echoshala-teacher-portal/src/hooks/useResource.ts)**
  - Uses: `src/lib/api.ts`
  - Packages: `react`
  - Used by: `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/ChangeList.tsx`, `src/components/layout/Notifications.tsx`, `src/components/settings/ActivityList.tsx`, `src/components/students/LearningPanel.tsx`, `src/pages/AssignmentsPage.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ReviewPage.tsx`, `src/pages/StudentPage.tsx`, `src/pages/StudentsPage.tsx`
- **[src/i18n/en.ts](echoshala-teacher-portal/src/i18n/en.ts)**
  - Uses: none
  - Used by: `server/language.test.ts`, `src/App.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/ItemEditor.tsx`, `src/components/echomap/ItemView.tsx`, `src/components/echomap/fields.ts`, `src/components/layout/AppShell.tsx`, `src/hooks/session.ts`, `src/i18n/hi.ts`, `src/i18n/mr.ts`, `src/i18n/serverText.ts`, `src/i18n/translate.ts`, `src/lib/api.ts`, `src/lib/formMessages.ts`, `src/pages/AssignmentsPage.tsx`, `src/pages/GeneralSettingsPage.tsx`, `src/pages/LibraryPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/ReviewPage.tsx`
- **[src/i18n/hi.ts](echoshala-teacher-portal/src/i18n/hi.ts)**
  - Uses: `src/i18n/en.ts`
  - Used by: `server/language.test.ts`, `src/i18n/translate.ts`
- **[src/i18n/mr.ts](echoshala-teacher-portal/src/i18n/mr.ts)**
  - Uses: `src/i18n/en.ts`
  - Used by: `server/language.test.ts`, `src/i18n/translate.ts`
- **[src/i18n/serverText.ts](echoshala-teacher-portal/src/i18n/serverText.ts)**
  - Uses: `shared/portal.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`
  - Used by: `server/language.test.ts`, `src/hooks/language.ts`
- **[src/i18n/translate.ts](echoshala-teacher-portal/src/i18n/translate.ts)**
  - Uses: `shared/portal.ts`, `src/i18n/en.ts`, `src/i18n/hi.ts`, `src/i18n/mr.ts`
  - Used by: `src/App.tsx`, `src/components/echomap/ChangeList.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/i18n/serverText.ts`, `src/lib/formMessages.ts`, `src/pages/ReviewPage.tsx`
- **[src/index.css](echoshala-teacher-portal/src/index.css)**
  - Uses: none
  - Used by: `src/main.tsx`
- **[src/lib/api.ts](echoshala-teacher-portal/src/lib/api.ts)**
  - Uses: `src/i18n/en.ts`
  - Used by: `src/App.tsx`, `src/components/echomap/AudioPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/LanguageSelect.tsx`, `src/components/layout/Notifications.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/settings/Cards.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/hooks/useResource.ts`, `src/pages/AssignmentsPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/NewMapPage.tsx`, `src/pages/PrivacySettingsPage.tsx`, `src/pages/QuestionsPage.tsx`, `src/pages/ResetPasswordPage.tsx`, `src/pages/ReviewPage.tsx`
- **[src/lib/formMessages.ts](echoshala-teacher-portal/src/lib/formMessages.ts)**
  - Uses: `src/hooks/language.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`
  - Used by: `src/main.tsx`
- **[src/main.tsx](echoshala-teacher-portal/src/main.tsx)**
  - Uses: `src/App.tsx`, `src/index.css`, `src/lib/formMessages.ts`
  - Packages: `@fontsource/poppins/400.css`, `@fontsource/poppins/500.css`, `@fontsource/poppins/600.css`, `react`, `react-dom/client`
  - Used by: none
- **[src/pages/AssignmentsPage.tsx](echoshala-teacher-portal/src/pages/AssignmentsPage.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`, `src/i18n/en.ts`, `src/lib/api.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`
- **[src/pages/DashboardPage.tsx](echoshala-teacher-portal/src/pages/DashboardPage.tsx)**
  - Uses: `shared/echomap.ts`, `shared/portal.ts`, `src/components/echomap/MapList.tsx`, `src/components/students/StudentTable.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/Rich.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`
  - Packages: `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/GeneralSettingsPage.tsx](echoshala-teacher-portal/src/pages/GeneralSettingsPage.tsx)**
  - Uses: `shared/portal.ts`, `src/components/layout/LanguageSelect.tsx`, `src/components/settings/ActivityList.tsx`, `src/components/settings/Cards.tsx`, `src/components/settings/Choice.tsx`, `src/components/settings/SettingsTabs.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/i18n/en.ts`
  - Packages: `lucide-react`
  - Used by: `src/App.tsx`
- **[src/pages/LibraryPage.tsx](echoshala-teacher-portal/src/pages/LibraryPage.tsx)**
  - Uses: `shared/echomap.ts`, `shared/portal.ts`, `src/components/ui/Badge.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/buttonStyles.ts`, `src/hooks/language.ts`, `src/hooks/useResource.ts`, `src/i18n/en.ts`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/LoginPage.tsx](echoshala-teacher-portal/src/pages/LoginPage.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/Logo.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/lib/api.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/App.tsx`
- **[src/pages/NewMapPage.tsx](echoshala-teacher-portal/src/pages/NewMapPage.tsx)**
  - Uses: `shared/echomap.ts`, `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/PrivacySettingsPage.tsx](echoshala-teacher-portal/src/pages/PrivacySettingsPage.tsx)**
  - Uses: `shared/portal.ts`, `src/components/settings/ActivityList.tsx`, `src/components/settings/Cards.tsx`, `src/components/settings/SettingsTabs.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/i18n/en.ts`, `src/lib/api.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/ProfilePage.tsx](echoshala-teacher-portal/src/pages/ProfilePage.tsx)**
  - Uses: `src/components/settings/Cards.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`
  - Used by: `src/App.tsx`
- **[src/pages/QuestionsPage.tsx](echoshala-teacher-portal/src/pages/QuestionsPage.tsx)**
  - Uses: `shared/portal.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/Rich.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/lib/api.ts`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/ResetPasswordPage.tsx](echoshala-teacher-portal/src/pages/ResetPasswordPage.tsx)**
  - Uses: `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/Logo.tsx`, `src/hooks/language.ts`, `src/lib/api.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`
- **[src/pages/ReviewPage.tsx](echoshala-teacher-portal/src/pages/ReviewPage.tsx)**
  - Uses: `shared/echomap.ts`, `shared/portal.ts`, `src/components/echomap/AudioPanel.tsx`, `src/components/echomap/ChangeList.tsx`, `src/components/echomap/DecisionDialogs.tsx`, `src/components/echomap/LessonPreview.tsx`, `src/components/echomap/ReportPanel.tsx`, `src/components/echomap/SectionPanel.tsx`, `src/components/ui/Badge.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useResource.ts`, `src/i18n/en.ts`, `src/i18n/translate.ts`, `src/lib/api.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/StudentPage.tsx](echoshala-teacher-portal/src/pages/StudentPage.tsx)**
  - Uses: `shared/portal.ts`, `src/components/settings/Cards.tsx`, `src/components/students/AccessibilityBadge.tsx`, `src/components/students/LearningPanel.tsx`, `src/components/students/MaterialsPanel.tsx`, `src/components/students/PinDialog.tsx`, `src/components/students/StudentDialog.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/StudentsPage.tsx](echoshala-teacher-portal/src/pages/StudentsPage.tsx)**
  - Uses: `shared/portal.ts`, `src/components/students/ClassProgress.tsx`, `src/components/students/StudentTable.tsx`, `src/components/ui/AvatarStack.tsx`, `src/components/ui/Feedback.tsx`, `src/components/ui/Field.tsx`, `src/components/ui/PageHeader.tsx`, `src/hooks/language.ts`, `src/hooks/session.ts`, `src/hooks/useLive.ts`, `src/hooks/useResource.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`
- **[vite.config.ts](echoshala-teacher-portal/vite.config.ts)**
  - Uses: none
  - Packages: `@tailwindcss/vite`, `@vitejs/plugin-react`, `vite`
  - Used by: none

### 10.2 Student Portal

- **[drafts/concepts.ts](echoshala-student-portal/drafts/concepts.ts)**
  - Uses: `drafts/types.ts`
  - Used by: none
- **[drafts/lessons.ts](echoshala-student-portal/drafts/lessons.ts)**
  - Uses: `drafts/types.ts`
  - Used by: none
- **[drafts/types.ts](echoshala-student-portal/drafts/types.ts)**
  - Uses: none
  - Used by: `drafts/concepts.ts`, `drafts/lessons.ts`
- **[eslint.config.js](echoshala-student-portal/eslint.config.js)**
  - Uses: none
  - Packages: `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint/config`, `globals`, `typescript-eslint`
  - Used by: none
- **[scripts/sw.js](echoshala-student-portal/scripts/sw.js)**
  - Uses: none
  - Used by: none
- **[src/App.tsx](echoshala-student-portal/src/App.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/layout/AppShell.tsx`, `src/components/ui/Button.tsx`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`, `src/services/downloads.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/services/sync.ts`, `src/state/createStore.ts`, `src/state/settings.ts`, `src/voice/tapGuide.ts`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/main.tsx`
- **[src/assets/echoshala-logo.jpeg](echoshala-student-portal/src/assets/echoshala-logo.jpeg)**
  - Uses: none
  - Used by: `src/components/ui/Logo.tsx`
- **[src/audio/engine.ts](echoshala-student-portal/src/audio/engine.ts)**
  - Uses: `src/audio/manager.ts`, `src/audio/sentences.ts`, `src/content/types.ts`, `src/services/recordings.ts`, `src/state/settings.ts`
  - Used by: `src/audio/index.ts`, `src/pages/OfflinePage.tsx`, `src/pages/SettingsPage.tsx`
- **[src/audio/index.ts](echoshala-student-portal/src/audio/index.ts)**
  - Uses: `src/audio/engine.ts`, `src/audio/manager.ts`, `src/audio/sentences.ts`, `src/content/types.ts`, `src/state/createStore.ts`, `src/state/settings.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/useCommandRunner.ts`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`, `src/voice/guide.ts`, `src/voice/tapGuide.ts`
- **[src/audio/manager.ts](echoshala-student-portal/src/audio/manager.ts)**
  - Uses: `src/content/types.ts`, `src/services/recordings.ts`
  - Used by: `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/Player.tsx`, `src/explore/GraphExplorer.tsx`, `tests/core.test.ts`
- **[src/audio/sentences.ts](echoshala-student-portal/src/audio/sentences.ts)**
  - Uses: none
  - Used by: `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/Player.tsx`, `tests/core.test.ts`
- **[src/components/AskPanel.tsx](echoshala-student-portal/src/components/AskPanel.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/api.ts`, `src/services/config.ts`, `src/services/ids.ts`, `src/services/online.ts`, `src/services/questions.ts`, `src/shared.ts`, `src/voice/dictation.ts`, `src/voice/recognition.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`
- **[src/components/Player.tsx](echoshala-student-portal/src/components/Player.tsx)**
  - Uses: `src/audio/index.ts`, `src/audio/manager.ts`, `src/audio/sentences.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`
  - Used by: `src/pages/LessonPage.tsx`
- **[src/components/Quiz.tsx](echoshala-student-portal/src/components/Quiz.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/components/ui/buttonStyles.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/shared.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/explore/DiagramExplorer.tsx`, `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`
- **[src/components/StudentFeedback.tsx](echoshala-student-portal/src/components/StudentFeedback.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/shared.ts`
  - Used by: `src/pages/LessonPage.tsx`, `src/pages/TwinPage.tsx`
- **[src/components/TeacherPanel.tsx](echoshala-student-portal/src/components/TeacherPanel.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/questions.ts`, `src/shared.ts`
  - Packages: `lucide-react`
  - Used by: `src/pages/TwinPage.tsx`
- **[src/components/layout/AppShell.tsx](echoshala-student-portal/src/components/layout/AppShell.tsx)**
  - Uses: `src/components/layout/AssistBar.tsx`, `src/components/layout/sections.ts`, `src/components/ui/Dialog.tsx`, `src/components/ui/Logo.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/online.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/components/layout/AssistBar.tsx](echoshala-student-portal/src/components/layout/AssistBar.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/useCommandRunner.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/config.ts`, `src/services/online.ts`, `src/state/createStore.ts`, `src/state/settings.ts`, `src/voice/dictation.ts`, `src/voice/guide.ts`, `src/voice/recognition.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/components/layout/AppShell.tsx`, `src/pages/LoginPage.tsx`
- **[src/components/layout/HelpDialog.tsx](echoshala-student-portal/src/components/layout/HelpDialog.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
  - Packages: `react`
  - Used by: `src/components/layout/AssistBar.tsx`
- **[src/components/layout/sections.ts](echoshala-student-portal/src/components/layout/sections.ts)**
  - Uses: `src/content/types.ts`, `src/i18n/index.ts`
  - Packages: `lucide-react`
  - Used by: `src/components/layout/AppShell.tsx`, `src/pages/DashboardPage.tsx`
- **[src/components/layout/useCommandRunner.ts](echoshala-student-portal/src/components/layout/useCommandRunner.ts)**
  - Uses: `src/audio/index.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/learning/summary.ts`, `src/state/settings.ts`, `src/voice/commands.ts`, `src/voice/guide.ts`
  - Packages: `react`, `react-router-dom`
  - Used by: `src/components/layout/AssistBar.tsx`
- **[src/components/ui/AvatarStack.tsx](echoshala-student-portal/src/components/ui/AvatarStack.tsx)**
  - Uses: none
  - Packages: `lucide-react`, `react`
  - Used by: `src/pages/DashboardPage.tsx`
- **[src/components/ui/Button.tsx](echoshala-student-portal/src/components/ui/Button.tsx)**
  - Uses: `src/components/ui/buttonStyles.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`
- **[src/components/ui/Dialog.tsx](echoshala-student-portal/src/components/ui/Dialog.tsx)**
  - Uses: `src/i18n/index.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/components/layout/AppShell.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/pages/SettingsPage.tsx`
- **[src/components/ui/FlowButton.tsx](echoshala-student-portal/src/components/ui/FlowButton.tsx)**
  - Uses: none
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/pages/DashboardPage.tsx`, `src/pages/LoginPage.tsx`
- **[src/components/ui/LinkCard.tsx](echoshala-student-portal/src/components/ui/LinkCard.tsx)**
  - Uses: none
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/RescuePages.tsx`, `src/pages/TwinPage.tsx`
- **[src/components/ui/Logo.tsx](echoshala-student-portal/src/components/ui/Logo.tsx)**
  - Uses: `src/assets/echoshala-logo.jpeg`
  - Used by: `src/components/layout/AppShell.tsx`, `src/pages/LoginPage.tsx`
- **[src/components/ui/PageHeader.tsx](echoshala-student-portal/src/components/ui/PageHeader.tsx)**
  - Uses: none
  - Packages: `react`
  - Used by: `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`
- **[src/components/ui/bits.tsx](echoshala-student-portal/src/components/ui/bits.tsx)**
  - Uses: `src/content/types.ts`, `src/i18n/index.ts`, `src/shared.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/Explorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`
- **[src/components/ui/buttonStyles.ts](echoshala-student-portal/src/components/ui/buttonStyles.ts)**
  - Uses: none
  - Used by: `src/components/Quiz.tsx`, `src/components/ui/Button.tsx`, `src/pages/LessonPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`
- **[src/content/adapt.ts](echoshala-student-portal/src/content/adapt.ts)**
  - Uses: `src/content/types.ts`, `src/learning/chemistry.ts`, `src/learning/spokenMath.ts`, `src/shared.ts`
  - Used by: `src/services/lessons.ts`, `tests/student.test.ts`
- **[src/content/catalogue.ts](echoshala-student-portal/src/content/catalogue.ts)**
  - Uses: `src/content/titles.ts`, `src/content/types.ts`, `src/shared.ts`, `src/state/createStore.ts`
  - Used by: `src/learning/insights.ts`, `src/learning/milestones.ts`, `src/learning/summary.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/TwinPage.tsx`, `src/services/downloads.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `tests/student.test.ts`
- **[src/content/titles.ts](echoshala-student-portal/src/content/titles.ts)**
  - Uses: `src/content/types.ts`
  - Used by: `src/content/catalogue.ts`
- **[src/content/types.ts](echoshala-student-portal/src/content/types.ts)**
  - Uses: `src/shared.ts`
  - Used by: `src/audio/engine.ts`, `src/audio/index.ts`, `src/audio/manager.ts`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/sections.ts`, `src/components/layout/useCommandRunner.ts`, `src/components/ui/bits.tsx`, `src/content/adapt.ts`, `src/content/catalogue.ts`, `src/content/titles.ts`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/Explorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/explore/art.tsx`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/milestones.ts`, `src/learning/record.ts`, `src/learning/spokenMath.ts`, `src/learning/summary.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`, `src/services/api.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `src/state/settings.ts`, `src/voice/recognition.ts`, `src/voice/tapGuide.ts`
- **[src/explore/DiagramExplorer.tsx](echoshala-student-portal/src/explore/DiagramExplorer.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/Quiz.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/explore/art.tsx`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/explore/Explorer.tsx`
- **[src/explore/EquationExplorer.tsx](echoshala-student-portal/src/explore/EquationExplorer.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/chemistry.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/explore/Explorer.tsx`
- **[src/explore/Explorer.tsx](echoshala-student-portal/src/explore/Explorer.tsx)**
  - Uses: `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/i18n/index.ts`
  - Packages: `react`
  - Used by: `src/pages/LessonPage.tsx`
- **[src/explore/GraphExplorer.tsx](echoshala-student-portal/src/explore/GraphExplorer.tsx)**
  - Uses: `src/audio/index.ts`, `src/audio/manager.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/shared.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/explore/Explorer.tsx`
- **[src/explore/TableExplorer.tsx](echoshala-student-portal/src/explore/TableExplorer.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/explore/Explorer.tsx`
- **[src/explore/art.tsx](echoshala-student-portal/src/explore/art.tsx)**
  - Uses: `src/content/types.ts`
  - Packages: `react`
  - Used by: `src/explore/DiagramExplorer.tsx`
- **[src/i18n/index.ts](echoshala-student-portal/src/i18n/index.ts)**
  - Uses: `src/content/types.ts`, `src/state/settings.ts`
  - Packages: `react`
  - Used by: `src/App.tsx`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/sections.ts`, `src/components/layout/useCommandRunner.ts`, `src/components/ui/Dialog.tsx`, `src/components/ui/bits.tsx`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/Explorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/learning/summary.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`, `src/voice/tapGuide.ts`
- **[src/index.css](echoshala-student-portal/src/index.css)**
  - Uses: none
  - Used by: `src/main.tsx`
- **[src/learning/chemistry.ts](echoshala-student-portal/src/learning/chemistry.ts)**
  - Uses: none
  - Used by: `src/content/adapt.ts`, `src/explore/EquationExplorer.tsx`, `tests/core.test.ts`
- **[src/learning/insights.ts](echoshala-student-portal/src/learning/insights.ts)**
  - Uses: `src/content/catalogue.ts`, `src/content/types.ts`, `src/shared.ts`
  - Used by: `src/components/Quiz.tsx`, `src/components/layout/useCommandRunner.ts`, `src/learning/milestones.ts`, `src/learning/summary.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/RescuePages.tsx`, `src/pages/TwinPage.tsx`, `tests/student.test.ts`
- **[src/learning/milestones.ts](echoshala-student-portal/src/learning/milestones.ts)**
  - Uses: `src/content/catalogue.ts`, `src/content/types.ts`, `src/learning/insights.ts`, `src/shared.ts`
  - Packages: `lucide-react`
  - Used by: `src/pages/DashboardPage.tsx`, `src/pages/TwinPage.tsx`
- **[src/learning/record.ts](echoshala-student-portal/src/learning/record.ts)**
  - Uses: `src/content/types.ts`, `src/services/idb.ts`, `src/services/ids.ts`, `src/shared.ts`, `src/state/createStore.ts`
  - Used by: `src/App.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/layout/useCommandRunner.ts`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`, `src/services/downloads.ts`, `src/services/sync.ts`, `tests/student.test.ts`
- **[src/learning/spokenMath.ts](echoshala-student-portal/src/learning/spokenMath.ts)**
  - Uses: `src/content/types.ts`
  - Used by: `src/content/adapt.ts`, `tests/core.test.ts`
- **[src/learning/summary.ts](echoshala-student-portal/src/learning/summary.ts)**
  - Uses: `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/shared.ts`
  - Used by: `src/components/layout/useCommandRunner.ts`, `src/pages/DashboardPage.tsx`, `src/pages/TwinPage.tsx`
- **[src/main.tsx](echoshala-student-portal/src/main.tsx)**
  - Uses: `src/App.tsx`, `src/index.css`
  - Packages: `@fontsource/poppins/400.css`, `@fontsource/poppins/500.css`, `@fontsource/poppins/600.css`, `react`, `react-dom/client`
  - Used by: none
- **[src/pages/DashboardPage.tsx](echoshala-student-portal/src/pages/DashboardPage.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/layout/sections.ts`, `src/components/ui/AvatarStack.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/LinkCard.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/milestones.ts`, `src/learning/record.ts`, `src/learning/summary.ts`, `src/services/downloads.ts`, `src/services/online.ts`, `src/services/questions.ts`, `src/shared.ts`, `src/state/createStore.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/LearnPages.tsx](echoshala-student-portal/src/pages/LearnPages.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/LinkCard.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/services/downloads.ts`, `src/services/online.ts`, `src/shared.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/LessonPage.tsx](echoshala-student-portal/src/pages/LessonPage.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/AskPanel.tsx`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/components/ui/buttonStyles.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/explore/Explorer.tsx`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/services/lessons.ts`, `src/shared.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/LoginPage.tsx](echoshala-student-portal/src/pages/LoginPage.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/layout/AssistBar.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/FlowButton.tsx`, `src/components/ui/Logo.tsx`, `src/components/ui/PageHeader.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/services/api.ts`, `src/services/config.ts`, `src/services/sync.ts`, `src/state/createStore.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`
  - Used by: `src/App.tsx`
- **[src/pages/OfflinePage.tsx](echoshala-student-portal/src/pages/OfflinePage.tsx)**
  - Uses: `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/components/ui/buttonStyles.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/downloads.ts`, `src/services/online.ts`, `src/services/sync.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/RescuePages.tsx](echoshala-student-portal/src/pages/RescuePages.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/AskPanel.tsx`, `src/components/Quiz.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/LinkCard.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/components/ui/buttonStyles.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/services/lessons.ts`, `src/shared.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/SettingsPage.tsx](echoshala-student-portal/src/pages/SettingsPage.tsx)**
  - Uses: `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/ui/Button.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/record.ts`, `src/services/haptics.ts`, `src/services/sync.ts`, `src/state/createStore.ts`, `src/state/settings.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/pages/TwinPage.tsx](echoshala-student-portal/src/pages/TwinPage.tsx)**
  - Uses: `src/audio/index.ts`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/LinkCard.tsx`, `src/components/ui/PageHeader.tsx`, `src/components/ui/bits.tsx`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/learning/insights.ts`, `src/learning/milestones.ts`, `src/learning/record.ts`, `src/learning/summary.ts`, `src/services/questions.ts`, `src/shared.ts`, `src/voice/guide.ts`
  - Packages: `lucide-react`, `react`, `react-router-dom`
  - Used by: `src/App.tsx`
- **[src/services/api.ts](echoshala-student-portal/src/services/api.ts)**
  - Uses: `src/content/types.ts`
  - Used by: `src/components/AskPanel.tsx`, `src/pages/LoginPage.tsx`, `src/services/config.ts`, `src/services/downloads.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/services/recordings.ts`, `src/services/sync.ts`, `src/voice/recognition.ts`, `tests/student.test.ts`
- **[src/services/config.ts](echoshala-student-portal/src/services/config.ts)**
  - Uses: `src/services/api.ts`, `src/state/createStore.ts`
  - Used by: `src/components/AskPanel.tsx`, `src/components/layout/AssistBar.tsx`, `src/pages/LoginPage.tsx`, `src/services/sync.ts`
- **[src/services/downloads.ts](echoshala-student-portal/src/services/downloads.ts)**
  - Uses: `src/content/catalogue.ts`, `src/learning/record.ts`, `src/services/api.ts`, `src/services/idb.ts`, `src/services/lessons.ts`, `src/services/recordings.ts`, `src/shared.ts`, `src/state/createStore.ts`, `src/state/settings.ts`
  - Used by: `src/App.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/OfflinePage.tsx`
- **[src/services/haptics.ts](echoshala-student-portal/src/services/haptics.ts)**
  - Uses: `src/state/settings.ts`
  - Used by: `src/components/Quiz.tsx`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`
- **[src/services/idb.ts](echoshala-student-portal/src/services/idb.ts)**
  - Uses: none
  - Used by: `src/learning/record.ts`, `src/services/downloads.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/services/recordings.ts`
- **[src/services/ids.ts](echoshala-student-portal/src/services/ids.ts)**
  - Uses: none
  - Used by: `src/components/AskPanel.tsx`, `src/learning/record.ts`, `src/services/sync.ts`
- **[src/services/lessons.ts](echoshala-student-portal/src/services/lessons.ts)**
  - Uses: `src/content/adapt.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/services/api.ts`, `src/services/idb.ts`, `src/shared.ts`
  - Used by: `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`, `src/services/downloads.ts`, `tests/student.test.ts`
- **[src/services/library.ts](echoshala-student-portal/src/services/library.ts)**
  - Uses: `src/content/catalogue.ts`, `src/content/types.ts`, `src/services/api.ts`, `src/services/idb.ts`, `src/shared.ts`, `src/state/createStore.ts`
  - Used by: `src/App.tsx`, `src/services/sync.ts`, `tests/student.test.ts`
- **[src/services/online.ts](echoshala-student-portal/src/services/online.ts)**
  - Uses: none
  - Packages: `react`
  - Used by: `src/components/AskPanel.tsx`, `src/components/layout/AppShell.tsx`, `src/components/layout/AssistBar.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/OfflinePage.tsx`
- **[src/services/questions.ts](echoshala-student-portal/src/services/questions.ts)**
  - Uses: `src/services/api.ts`, `src/services/idb.ts`, `src/shared.ts`, `src/state/createStore.ts`, `src/state/settings.ts`
  - Used by: `src/App.tsx`, `src/components/AskPanel.tsx`, `src/components/TeacherPanel.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/TwinPage.tsx`, `src/services/sync.ts`
- **[src/services/recordings.ts](echoshala-student-portal/src/services/recordings.ts)**
  - Uses: `src/services/api.ts`, `src/services/idb.ts`
  - Used by: `src/audio/engine.ts`, `src/audio/manager.ts`, `src/services/downloads.ts`
- **[src/services/sync.ts](echoshala-student-portal/src/services/sync.ts)**
  - Uses: `src/learning/record.ts`, `src/services/api.ts`, `src/services/config.ts`, `src/services/ids.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/shared.ts`, `src/state/createStore.ts`, `src/state/settings.ts`
  - Used by: `src/App.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/SettingsPage.tsx`, `tests/student.test.ts`
- **[src/shared.ts](echoshala-student-portal/src/shared.ts)**
  - Uses: `Teacher Portal: shared/graph.ts`, `Teacher Portal: shared/student.ts`
  - Used by: `src/components/AskPanel.tsx`, `src/components/Quiz.tsx`, `src/components/StudentFeedback.tsx`, `src/components/TeacherPanel.tsx`, `src/components/ui/bits.tsx`, `src/content/adapt.ts`, `src/content/catalogue.ts`, `src/content/types.ts`, `src/explore/GraphExplorer.tsx`, `src/learning/insights.ts`, `src/learning/milestones.ts`, `src/learning/record.ts`, `src/learning/summary.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/TwinPage.tsx`, `src/services/downloads.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/services/sync.ts`, `src/state/settings.ts`, `tests/student.test.ts`
- **[src/state/createStore.ts](echoshala-student-portal/src/state/createStore.ts)**
  - Uses: none
  - Packages: `react`
  - Used by: `src/App.tsx`, `src/audio/index.ts`, `src/components/layout/AssistBar.tsx`, `src/content/catalogue.ts`, `src/learning/record.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/SettingsPage.tsx`, `src/services/config.ts`, `src/services/downloads.ts`, `src/services/library.ts`, `src/services/questions.ts`, `src/services/sync.ts`, `src/state/settings.ts`, `src/voice/dictation.ts`
- **[src/state/settings.ts](echoshala-student-portal/src/state/settings.ts)**
  - Uses: `src/content/types.ts`, `src/shared.ts`, `src/state/createStore.ts`
  - Used by: `src/App.tsx`, `src/audio/engine.ts`, `src/audio/index.ts`, `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/useCommandRunner.ts`, `src/explore/DiagramExplorer.tsx`, `src/i18n/index.ts`, `src/pages/DashboardPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/SettingsPage.tsx`, `src/services/downloads.ts`, `src/services/haptics.ts`, `src/services/questions.ts`, `src/services/sync.ts`, `src/voice/guide.ts`, `src/voice/tapGuide.ts`, `tests/student.test.ts`
- **[src/voice/commands.ts](echoshala-student-portal/src/voice/commands.ts)**
  - Uses: none
  - Used by: `src/components/layout/useCommandRunner.ts`, `src/voice/guide.ts`, `tests/core.test.ts`
- **[src/voice/dictation.ts](echoshala-student-portal/src/voice/dictation.ts)**
  - Uses: `src/state/createStore.ts`
  - Used by: `src/components/AskPanel.tsx`, `src/components/layout/AssistBar.tsx`
- **[src/voice/guide.ts](echoshala-student-portal/src/voice/guide.ts)**
  - Uses: `src/audio/index.ts`, `src/state/settings.ts`, `src/voice/commands.ts`
  - Packages: `react`
  - Used by: `src/components/Player.tsx`, `src/components/Quiz.tsx`, `src/components/layout/AssistBar.tsx`, `src/components/layout/HelpDialog.tsx`, `src/components/layout/useCommandRunner.ts`, `src/explore/DiagramExplorer.tsx`, `src/explore/EquationExplorer.tsx`, `src/explore/GraphExplorer.tsx`, `src/explore/TableExplorer.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/LearnPages.tsx`, `src/pages/LessonPage.tsx`, `src/pages/LoginPage.tsx`, `src/pages/OfflinePage.tsx`, `src/pages/RescuePages.tsx`, `src/pages/SettingsPage.tsx`, `src/pages/TwinPage.tsx`
- **[src/voice/recognition.ts](echoshala-student-portal/src/voice/recognition.ts)**
  - Uses: `src/content/types.ts`, `src/services/api.ts`
  - Used by: `src/components/AskPanel.tsx`, `src/components/layout/AssistBar.tsx`
- **[src/voice/tapGuide.ts](echoshala-student-portal/src/voice/tapGuide.ts)**
  - Uses: `src/audio/index.ts`, `src/content/types.ts`, `src/i18n/index.ts`, `src/state/settings.ts`
  - Used by: `src/App.tsx`
- **[tests/core.test.ts](echoshala-student-portal/tests/core.test.ts)**
  - Uses: `src/audio/manager.ts`, `src/audio/sentences.ts`, `src/learning/chemistry.ts`, `src/learning/spokenMath.ts`, `src/voice/commands.ts`
  - Packages: `node:assert/strict`, `node:test`
  - Used by: none
- **[tests/student.test.ts](echoshala-student-portal/tests/student.test.ts)**
  - Uses: `src/content/adapt.ts`, `src/content/catalogue.ts`, `src/learning/insights.ts`, `src/learning/record.ts`, `src/services/api.ts`, `src/services/lessons.ts`, `src/services/library.ts`, `src/services/sync.ts`, `src/shared.ts`, `src/state/settings.ts`, `Teacher Portal: server/data/ids.ts`, `Teacher Portal: server/data/samples.ts`, `Teacher Portal: server/testing.ts`
  - Packages: `node:assert/strict`, `node:test`
  - Used by: none
- **[vite.config.ts](echoshala-student-portal/vite.config.ts)**
  - Uses: none
  - Packages: `@tailwindcss/vite`, `@vitejs/plugin-react`, `node:fs`, `vite`
  - Used by: none
