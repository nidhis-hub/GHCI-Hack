# Database

PostgreSQL. Supabase when hosted, PGlite (PostgreSQL inside Node) for development and tests. Both use the files in [`supabase/migrations`](../supabase/migrations). The second one, `20261223200000_student_backend.sql`, adds the student side and deletes nothing.

## Tables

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

| Table | Holds |
|---|---|
| `profiles`, `teacher_profiles` | Accounts. On Supabase, `profiles.id` is the Supabase Auth user. The view `teachers` joins the two |
| `portal_sessions` | Signed-in devices. Only a hash of each token |
| `chapters`, `topics` | The catalogue. A chapter number stays empty until someone checks it against the textbook |
| `echomaps`, `echomap_versions` | Lessons and every version of them. The view `echomap_library` has one row per lesson |
| `generation_jobs`, `ai_attempts` | Drafts in progress, and every call to an AI model, including failures |
| `verification_reports` | The result of each check |
| `echomap_edit_history` | Every edit: field, old value, new value, editor, time |
| `approval_logs` | Every approval, rejection, revision request and submission, with reasons |
| `lesson_compilations`, `audio_assets` | Building an approved lesson, and each recording with its own state |
| `practice_questions` | Questions copied from the approved version |
| `student_profiles`, `student_teachers` | Students, and which teacher may see them |
| `topic_completions`, `learning_sessions`, `progress_events` | Finished topics, activity and single answers |
| `student_concept_mastery` | A score per concept |
| `learning_status_decisions` | Each time a teacher agrees with or overrides a suggested status |
| `assignments`, `assignment_students`, `assignment_submissions` | Not used. Left from *Assign Work*, which was removed from the portal |
| `student_questions`, `teacher_replies` | Questions, approved answers and every reply |
| `student_access`, `student_sessions` | Student sign-in: the account, failed tries, and hashed session tokens |
| `student_events` | Everything a student does, in order. Never changed. `progress_events`, `learning_sessions`, `student_concept_mastery` and `topic_completions` are filled from it |
| `notifications`, `data_requests`, `audit_log` | Messages, correction or deletion requests, and the activity log |

Keys are UUIDs. Records that must keep their order also have a counter, `seq`.

## Rules the database enforces

- An approved or rejected version cannot be changed or deleted.
- A lesson has at most one version in progress.
- An approval needs a name and a time. Approval, its log entry, the practice questions and the lesson job are saved together or not at all.
- Reports, edits, decisions and the audit log cannot be rewritten.
- The same recording cannot be stored twice.

## Who can read what

- **The browser never connects to the database.** Supabase's `anon` and `authenticated` roles have no access to any table, view or function here. New tables stay closed to them. After adding a function, revoke it from `public`, because PostgreSQL opens new functions to everyone.
- **Student records are read as `portal_teacher`**, a role that cannot sign in. The server names the teacher, and Row Level Security returns only that teacher's students. Accounts with `access = 'admin'` reach all.
- **Students are served as `portal_student`**, another role that cannot sign in. It sees one student's own records and approved versions only, and cannot write lessons.
- Recordings are in the private storage bucket `lesson-audio`. The server passes them on after checking the session.

## Deleting

- Deleting a student removes their activity, answers, mastery, questions, submissions and statuses.
- Teachers, lessons, versions and logs are not deleted. Suspend a teacher with `status = 'suspended'`.
- How long to keep children's records is undecided. Decide it before a school pilot.

## Changing the structure

Add a new file to `supabase/migrations` with a later date in its name. Never edit a file that has been applied to a database you want to keep. `npm run db:migrate` applies waiting files in order, each completely or not at all, and records them in `portal_meta.migrations`.
