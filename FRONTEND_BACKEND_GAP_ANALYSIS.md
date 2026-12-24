# EchoShala: frontend and backend gap analysis

> **Update, 24 December 2026.** After this audit, Groq was added as an AI provider and tried with real drafts, and the privacy page and the outdated Teacher Portal messages were corrected in all three languages. The text below still describes the project as it was at commit `d363d3f`.

Made on 24 December 2026 from commit `d363d3f`, branch `student-backend`. Every row was compared with the source code: the page, the request it sends, the route that answers, and the tables behind it. Documentation only; no code was changed.

**In short:** 27 of 47 audited features work from the screen to the database. 8 more are fully written, but depend on an AI key, a speech key, an email sender or a real phone that nobody has tried yet. The largest true gaps are **adding real students** and **assignments on the student side**. One conflict must be solved before an AI key is added: [the privacy page says student questions are not sent to AI, but the code sends them](#5-problems-that-need-a-decision).

Related documents: [project report](COMPLETE_PROJECT_DEVELOPMENT_REPORT.md) · [every file explained](COMPLETE_CODEBASE_FILE_DOCUMENTATION.md) · [dependency map](PROJECT_FILE_DEPENDENCY_MAP.md)

## Contents

1. [Categories and totals](#1-categories-and-totals)
2. [Overview table](#2-overview-table)
3. [Every feature in detail](#3-every-feature-in-detail)
4. [Mock data, fixed text and unused endpoints](#4-mock-data-fixed-text-and-unused-endpoints)
5. [Problems that need a decision](#5-problems-that-need-a-decision)
6. [Missing backend requirements](#6-missing-backend-requirements)
7. [Prioritised integration roadmap](#7-prioritised-integration-roadmap)

## 1. Categories and totals

Category E needs an automated test or a recorded browser check that passes through both layers. "Tested with a stand-in" means that a small fake replaced the outside service in the test. That proves our side, not the real service. Such features are counted separately, so that they do not look finished.

| Category | Meaning | Features |
|---|---|---|
| **A** | Frontend complete, backend missing | 0 |
| **B** | Frontend and backend exist, but integration is missing | 0 |
| **C** | Backend exists, frontend integration incomplete | 3 |
| **D** | Both layers partially implemented | 4 |
| **E** | Fully integrated and functional | 27 |
| **E, untried** | Connected in code, but the outside service or device has never been tried | 8 |
| **F** | Neither layer meaningfully implemented | 5 |
| | **Total** | **47** |

| Question | Count | Which |
|---|---|---|
| Fully integrated | 27 | Category E |
| Integrated in code, outside part untried | 8 | Forgotten password; Draft an EchoMap with AI from any passage; AI check and AI redraft of a section; Lesson recordings; Ask a question, answered from the lesson; Voice commands in the browser; Voice commands through the speech service; Spoken guidance and one-finger use |
| Frontend only, backend missing | 0 | None found. No page sends a request to an address that does not exist |
| Backend only | 3 | Start an EchoMap by hand; List of old versions; Keyed interface for another student app |
| Partially integrated | 4 | Show the teacher the student's feedback; Learning materials list of a student; Assignments, teacher side; Correction and deletion requests |
| Not implemented | 5 | Upload a PDF or a photo of a textbook page; Enrol a real student; Assignments, student side; Profile picture; Administrator area |
| Show mock or seeded data | 13 | These overlap with the rows above. See [section 4](#4-mock-data-fixed-text-and-unused-endpoints) |

## 2. Overview table

| Feature | Frontend Status | Backend Status | Database Status | Integration Status | Missing Work | Priority |
|---|---|---|---|---|---|---|
| Teacher: Sign-in and sign-out of teachers | Complete | Complete | Complete | Connected and tested | None | Low |
| Teacher: Forgotten password | Complete | Complete | Complete | Connected, tested with a stand-in | No missing code. A real email has never been sent | High |
| Teacher: Dashboard | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: EchoMap library: search, filter, sort | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: Draft an EchoMap from a saved sample | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: Draft an EchoMap with AI from any passage | Complete | Complete | Complete | Connected, tested with a stand-in | No missing code. Never run against Claude or Gemini | Critical |
| Teacher: Upload a PDF or a photo of a textbook page | `.txt` only, read in the browser | Not implemented | Not implemented | None | File upload, text reading (OCR), page choice, storage | Medium |
| Teacher: Edit an EchoMap and see every change | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: Verify sections, flags, submit, request changes, reject, approve | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: Rule check of a lesson | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: AI check and AI redraft of a section | Complete | Complete | Complete | Connected, tested with a stand-in | No missing code. Never run against a real AI | High |
| Teacher: Start an EchoMap by hand | Missing | Complete | Complete | Not connected | A button or form. The server part is ready | Medium |
| Teacher: List of old versions | Another endpoint is used | Complete | Complete | Not connected, not needed today | Endpoint has no caller | Low |
| Teacher: Lesson recordings | Complete | Complete | Complete | Connected, tested with a stand-in | No missing code. No real recording has been made. Storage in Supabase untried | High |
| Teacher: Student list and class progress | Complete | Complete | Complete | Connected and tested | None | Low |
| Teacher: Edit a student | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: Give a student a PIN | Complete | Complete | Complete | Connected and tested. Also worked on the hosted project on 23 December | None | None |
| Teacher: Enrol a real student | Missing | Demonstration only | Tables exist | None | A real sign-up. By design, teachers cannot add students (a test checks it), and `register()` waits for a sign-up service that does not exist | Critical |
| Teacher: Learning record and learning status | Complete | Complete | Complete | Connected and tested | The page does not refresh by itself | Low |
| Teacher: Show the teacher the student's feedback | Student side sends it. Teacher side missing | Stored, not readable by teachers | Complete | Half connected | Repository query, response field, panel | Medium |
| Teacher: Learning materials list of a student | Part is fixed text | Recording state is not in the response | Exists in `audio_assets` | Partly connected | The line about recordings is a fixed sentence: always "not available yet" | Medium |
| Teacher: Assignments, teacher side | Complete | Complete for teachers | Complete | Teacher side only | Students never see the work, see the next row | High |
| Student: Assignments, student side | Missing | Missing | Tables exist, no student access | None | Routes, database rights, page, offline handling, optional voice answers | High |
| Teacher: Student questions: read, reply, resolve | Complete | Complete | Complete | Connected and tested | The list does not refresh by itself | Low |
| Teacher: Notifications | Complete | Complete | Complete | Connected and tested | Messages about new students come only from demonstration sign-ups | Low |
| Teacher: Profile and general settings | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: Profile picture | Initials only; the photo property is never filled | Not implemented | Not implemented | None | Upload, storage, column | Low |
| Teacher: Privacy: password, other sessions, export, activity | Complete | Complete | Complete | Connected and tested | None | None |
| Teacher: Correction and deletion requests | Sending is complete. No admin page | Sending only | Complete | Half connected | Nobody can see or finish a request in the app | Medium |
| Teacher: Administrator area | Missing | Only the access rule exists | Partly | None | Pages and endpoints | Medium |
| Student: Sign-in and sign-out of students | Complete | Complete | Complete | Connected and tested. Also worked on the hosted project on 23 December | None | None |
| Student: Subjects, chapters, topics | Complete | Complete | No column for translated titles | Connected and tested | Names of new topics appear in English only: 16 titles are translated in a fixed list | Medium |
| Student: Listen to a lesson | Complete | Complete | Complete | Connected and tested with the device voice | None | High |
| Student: Explore diagrams, graphs, equations and tables | Complete | Complete | Complete | Connected and tested | Text of these activities is English only (decided). The count of explored parts restarts after a reload | Low |
| Student: Questions with feedback | Complete | Complete | Complete | Connected and tested | None | None |
| Student: Concept Rescue | Complete | Complete | Complete | Connected and tested | Finds an idea only if the name matches exactly | Medium |
| Student: My Learning Twin | Complete | Complete | Complete | Connected through sync and tested | Advice comes from rules, not from AI | Low |
| Student: Ask a question, answered from the lesson | Complete | Complete | Complete | Connected, tested with a stand-in | No missing code. Never run against a real AI. The privacy page says questions are not sent | Critical |
| Student: Ask the teacher and read the reply | Complete | Complete | Complete | Connected and tested | Needs the internet to send | Low |
| Student: Voice commands in the browser | Complete | Not needed | Not needed | On the device. Not tried with a real microphone | Tested only with simulated speech | High |
| Student: Voice commands through the speech service | Complete | Complete | Not needed | Connected, tested with a stand-in | No missing code. Never run against Sarvam | High |
| Student: Spoken guidance and one-finger use | Complete | Not needed | Not needed | On the device. Not tried on phones | Never tried with TalkBack or VoiceOver, or by a blind student | Critical |
| Student: Offline lessons | Complete | Complete | Complete | Connected and tested | None | None |
| Student: Sync of offline work | Complete | Complete | Complete | Connected and tested | None | None |
| Student: Settings on every device | Complete | Complete | Complete | Connected and tested | None | None |
| Student: Student feedback buttons | Complete | Complete | Complete | Connected and tested up to the database | Used for the student's own advice. Teachers do not see it | Medium |
| Server: Keyed interface for another student app | None | Complete | Complete | Not connected. Off unless `STUDENT_APP_KEY` is set | No caller. The Student Portal uses `/student` instead | Low |

## 3. Every feature in detail

Endpoints start with `/api/v1`. Frontend paths start from the app's own folder.

### 3.1 Sign-in and sign-out of teachers

| | |
|---|---|
| Portal and page | Teacher: Login page |
| Files | [src/pages/LoginPage.tsx](echoshala-teacher-portal/src/pages/LoginPage.tsx), [src/components/layout/AppShell.tsx](echoshala-teacher-portal/src/components/layout/AppShell.tsx) |
| What the user expects | Check email and password, keep the teacher signed in |
| Backend endpoint | POST /auth/login, POST /auth/logout, GET /auth/me |
| Connected? | Yes |
| Database support | `profiles`, `teacher_profiles`, `portal_sessions` |
| Mock data? | One seeded teacher account |
| What is missing | None |
| Work needed | Move the attempt counter from memory to the database before running more than one server |
| Depends on | – |
| Priority | Low |
| Category | **E**: Fully integrated and functional |

### 3.2 Forgotten password

| | |
|---|---|
| Portal and page | Teacher: Reset password page |
| Files | [src/pages/ResetPasswordPage.tsx](echoshala-teacher-portal/src/pages/ResetPasswordPage.tsx) |
| What the user expects | Send an email link and accept a new password |
| Backend endpoint | POST /auth/password/forgot, POST /auth/password/reset |
| Connected? | Yes |
| Database support | `portal_sessions`, Supabase Auth |
| Mock data? | No |
| What is missing | No missing code. A real email has never been sent |
| Work needed | Set up an SMTP sender in Supabase, set `PORTAL_URL`, send one real reset |
| Depends on | Email account |
| Priority | High |
| Category | **E, untried**: Connected in code, but the outside service or device has never been tried |

### 3.3 Dashboard

| | |
|---|---|
| Portal and page | Teacher: Home |
| Files | [src/pages/DashboardPage.tsx](echoshala-teacher-portal/src/pages/DashboardPage.tsx) |
| What the user expects | Counts, latest EchoMaps, students, questions |
| Backend endpoint | GET /teacher/dashboard |
| Connected? | Yes |
| Database support | `echomap_library`, `student_profiles` and others |
| Mock data? | Seeded demonstration records, read through the real API |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.4 EchoMap library: search, filter, sort

| | |
|---|---|
| Portal and page | Teacher: EchoMap library |
| Files | [src/pages/LibraryPage.tsx](echoshala-teacher-portal/src/pages/LibraryPage.tsx) |
| What the user expects | Find lessons |
| Backend endpoint | GET /echomaps, GET /echomaps/filters |
| Connected? | Yes |
| Database support | `echomap_library` |
| Mock data? | Seeded demonstration records, read through the real API |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.5 Draft an EchoMap from a saved sample

| | |
|---|---|
| Portal and page | Teacher: New EchoMap |
| Files | [src/pages/NewMapPage.tsx](echoshala-teacher-portal/src/pages/NewMapPage.tsx) |
| What the user expects | Make a draft without an AI key |
| Backend endpoint | GET /samples, POST /echomaps/generate |
| Connected? | Yes |
| Database support | `echomaps`, `echomap_versions` |
| Mock data? | **Yes.** The seven drafts are written in `server/data/samples.ts`, not made by AI |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.6 Draft an EchoMap with AI from any passage

| | |
|---|---|
| Portal and page | Teacher: New EchoMap |
| Files | [src/pages/NewMapPage.tsx](echoshala-teacher-portal/src/pages/NewMapPage.tsx) |
| What the user expects | Turn a pasted passage into a structured lesson |
| Backend endpoint | POST /echomaps/generate, GET /jobs/{id}, GET /catalogue |
| Connected? | Yes |
| Database support | `generation_jobs`, `ai_attempts`, `echomap_versions` |
| Mock data? | No. Without a key the server answers 503 |
| What is missing | No missing code. Never run against Claude or Gemini |
| Work needed | Add a key, draft real textbook passages, have a science teacher judge the results |
| Depends on | AI account; the privacy page |
| Priority | Critical |
| Category | **E, untried**: Connected in code, but the outside service or device has never been tried |

### 3.7 Upload a PDF or a photo of a textbook page

| | |
|---|---|
| Portal and page | Teacher: New EchoMap |
| Files | [src/pages/NewMapPage.tsx](echoshala-teacher-portal/src/pages/NewMapPage.tsx) |
| What the user expects | Read a textbook file |
| Backend endpoint | None |
| Connected? | No |
| Database support | None |
| Mock data? | No |
| What is missing | File upload, text reading (OCR), page choice, storage |
| Work needed | Upload endpoint with size and type checks, private bucket, text extraction, a check of the text by the teacher, tests |
| Depends on | Decision by the team |
| Priority | Medium |
| Category | **F**: Neither layer meaningfully implemented |

### 3.8 Edit an EchoMap and see every change

| | |
|---|---|
| Portal and page | Teacher: Review page |
| Files | [src/pages/ReviewPage.tsx](echoshala-teacher-portal/src/pages/ReviewPage.tsx), [src/components/echomap/ItemEditor.tsx](echoshala-teacher-portal/src/components/echomap/ItemEditor.tsx), [src/components/echomap/ChangeList.tsx](echoshala-teacher-portal/src/components/echomap/ChangeList.tsx) |
| What the user expects | Save edits, warn if someone else edited |
| Backend endpoint | PATCH /echomaps/{id}, GET /echomaps/{id}/edits |
| Connected? | Yes |
| Database support | `echomap_versions`, `echomap_edit_history` |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.9 Verify sections, flags, submit, request changes, reject, approve

| | |
|---|---|
| Portal and page | Teacher: Review page |
| Files | [src/pages/ReviewPage.tsx](echoshala-teacher-portal/src/pages/ReviewPage.tsx), [src/components/echomap/DecisionDialogs.tsx](echoshala-teacher-portal/src/components/echomap/DecisionDialogs.tsx) |
| What the user expects | No lesson reaches students without a teacher |
| Backend endpoint | POST /echomaps/{id}/review, flag, submit, request-revision, reject, approve |
| Connected? | Yes |
| Database support | `echomap_versions`, `approval_logs`, `verification_reports` |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.10 Rule check of a lesson

| | |
|---|---|
| Portal and page | Teacher: Review page |
| Files | [src/components/echomap/ReportPanel.tsx](echoshala-teacher-portal/src/components/echomap/ReportPanel.tsx) |
| What the user expects | Find mistakes that rules can find |
| Backend endpoint | POST /echomaps/{id}/verify |
| Connected? | Yes |
| Database support | `verification_reports` |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.11 AI check and AI redraft of a section

| | |
|---|---|
| Portal and page | Teacher: Review page |
| Files | [src/components/echomap/ReportPanel.tsx](echoshala-teacher-portal/src/components/echomap/ReportPanel.tsx), [src/pages/ReviewPage.tsx](echoshala-teacher-portal/src/pages/ReviewPage.tsx) |
| What the user expects | A second AI reading, and a new draft of marked sections |
| Backend endpoint | POST /echomaps/{id}/verify, POST /echomaps/{id}/redraft |
| Connected? | Yes |
| Database support | `verification_reports`, `ai_attempts` |
| Mock data? | No |
| What is missing | No missing code. Never run against a real AI |
| Work needed | Same as AI drafting |
| Depends on | AI account |
| Priority | High |
| Category | **E, untried**: Connected in code, but the outside service or device has never been tried |

### 3.12 Start an EchoMap by hand

| | |
|---|---|
| Portal and page | Teacher: New EchoMap |
| Files | None |
| What the user expects | Write a lesson without AI |
| Backend endpoint | POST /echomaps |
| Connected? | No |
| Database support | `echomaps`, `echomap_versions` |
| Mock data? | No |
| What is missing | A button or form. The server part is ready |
| Work needed | A "start empty" choice on the New EchoMap page that calls the endpoint |
| Depends on | – |
| Priority | Medium |
| Category | **C**: Backend exists, frontend integration incomplete |

### 3.13 List of old versions

| | |
|---|---|
| Portal and page | Teacher: Review page |
| Files | [src/pages/ReviewPage.tsx](echoshala-teacher-portal/src/pages/ReviewPage.tsx) |
| What the user expects | See earlier versions |
| Backend endpoint | GET /echomaps/{id}/versions |
| Connected? | No. The page gets its history from GET /echomaps/{id} |
| Database support | `echomap_versions` |
| Mock data? | No |
| What is missing | Endpoint has no caller |
| Work needed | Use it or remove it |
| Depends on | – |
| Priority | Low |
| Category | **C**: Backend exists, frontend integration incomplete |

### 3.14 Lesson recordings

| | |
|---|---|
| Portal and page | Teacher: Review page |
| Files | [src/components/echomap/AudioPanel.tsx](echoshala-teacher-portal/src/components/echomap/AudioPanel.tsx) |
| What the user expects | Make and play natural speech for approved lessons |
| Backend endpoint | GET /audio/{echomapId}, POST /audio/{echomapId}/generate, GET /audio/files/{id} |
| Connected? | Yes |
| Database support | `lesson_compilations`, `audio_assets`, private bucket |
| Mock data? | No |
| What is missing | No missing code. No real recording has been made. Storage in Supabase untried |
| Work needed | Add a Sarvam key, record one lesson per language, listen, check storage |
| Depends on | Speech account |
| Priority | High |
| Category | **E, untried**: Connected in code, but the outside service or device has never been tried |

### 3.15 Student list and class progress

| | |
|---|---|
| Portal and page | Teacher: Students |
| Files | [src/pages/StudentsPage.tsx](echoshala-teacher-portal/src/pages/StudentsPage.tsx), [src/components/students/StudentTable.tsx](echoshala-teacher-portal/src/components/students/StudentTable.tsx), [src/components/students/ClassProgress.tsx](echoshala-teacher-portal/src/components/students/ClassProgress.tsx) |
| What the user expects | See the class |
| Backend endpoint | GET /teacher/students |
| Connected? | Yes |
| Database support | `student_profiles`, `topic_completions` and others |
| Mock data? | Seeded demonstration records, read through the real API |
| What is missing | None |
| Work needed | Correct the "Demonstration data" text |
| Depends on | – |
| Priority | Low |
| Category | **E**: Fully integrated and functional |

### 3.16 Edit a student

| | |
|---|---|
| Portal and page | Teacher: Student page |
| Files | [src/components/students/StudentDialog.tsx](echoshala-teacher-portal/src/components/students/StudentDialog.tsx) |
| What the user expects | Nickname, class, language, accessibility |
| Backend endpoint | PATCH /teacher/students/{id} |
| Connected? | Yes |
| Database support | `student_profiles` |
| Mock data? | Seeded demonstration records, read through the real API |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.17 Give a student a PIN

| | |
|---|---|
| Portal and page | Teacher: Student page |
| Files | [src/components/students/PinDialog.tsx](echoshala-teacher-portal/src/components/students/PinDialog.tsx) |
| What the user expects | Make sign-in possible |
| Backend endpoint | POST /teacher/students/{id}/pin |
| Connected? | Yes |
| Database support | `student_access`, Supabase Auth |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.18 Enrol a real student

| | |
|---|---|
| Portal and page | Teacher: Students |
| Files | None |
| What the user expects | Enrol a child |
| Backend endpoint | None. Only POST /demo/signup, in development |
| Connected? | No |
| Database support | `student_profiles`, `student_teachers` |
| Mock data? | **Yes.** Only mock sign-ups from `server/data/registrations.ts` |
| What is missing | A real sign-up. By design, teachers cannot add students (a test checks it), and `register()` waits for a sign-up service that does not exist |
| Work needed | Choose the way: a sign-up service that calls `register()` in `server/repositories/students.ts`, or a teacher form. Then consent record, code generation, tests |
| Depends on | Decision on names, consent and record keeping |
| Priority | Critical |
| Category | **F**: Neither layer meaningfully implemented |

### 3.19 Learning record and learning status

| | |
|---|---|
| Portal and page | Teacher: Student page |
| Files | [src/components/students/LearningPanel.tsx](echoshala-teacher-portal/src/components/students/LearningPanel.tsx) |
| What the user expects | See gaps and decide the next level |
| Backend endpoint | GET /teacher/students/{id}/progress, POST /teacher/students/{id}/status |
| Connected? | Yes |
| Database support | `progress_events`, `student_concept_mastery`, `learning_sessions`, `learning_status_decisions` |
| Mock data? | Seeded demonstration records, read through the real API |
| What is missing | The page does not refresh by itself |
| Work needed | Optional: refresh every minute or on return to the page |
| Depends on | – |
| Priority | Low |
| Category | **E**: Fully integrated and functional |

### 3.20 Show the teacher the student's feedback

| | |
|---|---|
| Portal and page | Teacher: Student page |
| Files | None |
| What the user expects | See "I understood this", "diagram was hard" and similar |
| Backend endpoint | None for teachers |
| Connected? | No |
| Database support | Stored as events in `student_events` |
| Mock data? | No |
| What is missing | Repository query, response field, panel |
| Work needed | Add feedback to the progress response and to `LearningPanel` |
| Depends on | – |
| Priority | Medium |
| Category | **D**: Both layers partially implemented |

### 3.21 Learning materials list of a student

| | |
|---|---|
| Portal and page | Teacher: Student page |
| Files | [src/components/students/MaterialsPanel.tsx](echoshala-teacher-portal/src/components/students/MaterialsPanel.tsx) |
| What the user expects | What the student can use |
| Backend endpoint | GET /teacher/students/{id} |
| Connected? | Partly |
| Database support | `echomap_versions` |
| Mock data? | No |
| What is missing | The line about recordings is a fixed sentence: always "not available yet" |
| Work needed | Return the recording state and show it |
| Depends on | – |
| Priority | Medium |
| Category | **D**: Both layers partially implemented |

### 3.22 Assignments, teacher side

| | |
|---|---|
| Portal and page | Teacher: Assign Work |
| Files | [src/pages/AssignmentsPage.tsx](echoshala-teacher-portal/src/pages/AssignmentsPage.tsx) |
| What the user expects | Create and change work, see what was handed in |
| Backend endpoint | GET, POST /teacher/assignments, PATCH /teacher/assignments/{id}, GET …/submissions |
| Connected? | Yes |
| Database support | `assignments`, `assignment_students`, `assignment_submissions` |
| Mock data? | **Yes.** Every submission is seed data |
| What is missing | Students never see the work, see the next row |
| Work needed | See the next row |
| Depends on | Assignments, student side |
| Priority | High |
| Category | **D**: Both layers partially implemented |

### 3.23 Assignments, student side

| | |
|---|---|
| Portal and page | Student: no page |
| Files | None |
| What the user expects | See work, do it, hand it in |
| Backend endpoint | None |
| Connected? | No |
| Database support | Tables exist, but `portal_student` has no right to them |
| Mock data? | No |
| What is missing | Routes, database rights, page, offline handling, optional voice answers |
| Work needed | `GET /student/assignments`, `POST /student/assignments/:id/submission`, migration with rights and policies, page with voice commands, tests |
| Depends on | – |
| Priority | High |
| Category | **F**: Neither layer meaningfully implemented |

### 3.24 Student questions: read, reply, resolve

| | |
|---|---|
| Portal and page | Teacher: Questions |
| Files | [src/pages/QuestionsPage.tsx](echoshala-teacher-portal/src/pages/QuestionsPage.tsx) |
| What the user expects | Answer what the lesson could not |
| Backend endpoint | GET /teacher/questions, POST …/reply, POST …/resolve |
| Connected? | Yes |
| Database support | `student_questions`, `teacher_replies` |
| Mock data? | Seeded demonstration records, read through the real API |
| What is missing | The list does not refresh by itself |
| Work needed | Correct the old wording; optional refresh |
| Depends on | – |
| Priority | Low |
| Category | **E**: Fully integrated and functional |

### 3.25 Notifications

| | |
|---|---|
| Portal and page | Teacher: Bell in the header |
| Files | [src/components/layout/Notifications.tsx](echoshala-teacher-portal/src/components/layout/Notifications.tsx) |
| What the user expects | Messages about new events |
| Backend endpoint | GET /notifications, POST /notifications/read |
| Connected? | Yes |
| Database support | `notifications` |
| Mock data? | Seeded demonstration records, read through the real API |
| What is missing | Messages about new students come only from demonstration sign-ups |
| Work needed | Follows from "Enrol a real student" |
| Depends on | – |
| Priority | Low |
| Category | **E**: Fully integrated and functional |

### 3.26 Profile and general settings

| | |
|---|---|
| Portal and page | Teacher: Profile, General settings |
| Files | [src/pages/ProfilePage.tsx](echoshala-teacher-portal/src/pages/ProfilePage.tsx), [src/pages/GeneralSettingsPage.tsx](echoshala-teacher-portal/src/pages/GeneralSettingsPage.tsx) |
| What the user expects | Save details, language, theme, text size |
| Backend endpoint | PATCH /me |
| Connected? | Yes |
| Database support | `profiles`, `teacher_profiles` |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.27 Profile picture

| | |
|---|---|
| Portal and page | Teacher: Profile |
| Files | [src/components/ui/AvatarStack.tsx](echoshala-teacher-portal/src/components/ui/AvatarStack.tsx) |
| What the user expects | Show a photo |
| Backend endpoint | None |
| Connected? | No |
| Database support | No column |
| Mock data? | No |
| What is missing | Upload, storage, column |
| Work needed | Only if wanted. Initials work well |
| Depends on | Decision |
| Priority | Low |
| Category | **F**: Neither layer meaningfully implemented |

### 3.28 Privacy: password, other sessions, export, activity

| | |
|---|---|
| Portal and page | Teacher: Privacy settings |
| Files | [src/pages/PrivacySettingsPage.tsx](echoshala-teacher-portal/src/pages/PrivacySettingsPage.tsx) |
| What the user expects | Control over the account |
| Backend endpoint | GET /me/privacy, POST /me/password, /me/sessions/end-others, /me/export, GET /me/activity |
| Connected? | Yes |
| Database support | `portal_sessions`, `audit_log` |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.29 Correction and deletion requests

| | |
|---|---|
| Portal and page | Teacher: Privacy settings |
| Files | [src/pages/PrivacySettingsPage.tsx](echoshala-teacher-portal/src/pages/PrivacySettingsPage.tsx) |
| What the user expects | Ask the administrator to act |
| Backend endpoint | POST /me/requests, POST /me/requests/{id}/withdraw |
| Connected? | Yes, for sending |
| Database support | `data_requests` |
| Mock data? | No |
| What is missing | Nobody can see or finish a request in the app |
| Work needed | Admin page and endpoints, or a written procedure in Supabase |
| Depends on | Admin role |
| Priority | Medium |
| Category | **D**: Both layers partially implemented |

### 3.30 Administrator area

| | |
|---|---|
| Portal and page | Teacher: no page |
| Files | None |
| What the user expects | Manage teachers, access, requests |
| Backend endpoint | None |
| Connected? | No |
| Database support | `profiles.access` has the value `admin` |
| Mock data? | No |
| What is missing | Pages and endpoints |
| Work needed | Teacher accounts, student-teacher links, data requests |
| Depends on | Decision on schools and roles |
| Priority | Medium |
| Category | **F**: Neither layer meaningfully implemented |

### 3.31 Sign-in and sign-out of students

| | |
|---|---|
| Portal and page | Student: Sign-in page |
| Files | [src/pages/LoginPage.tsx](echoshala-student-portal/src/pages/LoginPage.tsx) |
| What the user expects | Student ID and PIN, usable by voice and keyboard |
| Backend endpoint | POST /student/auth/login, POST /student/auth/logout, GET /student/me |
| Connected? | Yes |
| Database support | `student_access`, `student_sessions`, Supabase Auth |
| Mock data? | Demonstration students |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.32 Subjects, chapters, topics

| | |
|---|---|
| Portal and page | Student: Learn |
| Files | [src/pages/LearnPages.tsx](echoshala-student-portal/src/pages/LearnPages.tsx) |
| What the user expects | Find an approved lesson |
| Backend endpoint | GET /student/catalogue |
| Connected? | Yes |
| Database support | `chapters`, `topics`, `echomap_versions` |
| Mock data? | Seeded demonstration records, read through the real API |
| What is missing | Names of new topics appear in English only: 16 titles are translated in a fixed list |
| Work needed | Store translated titles with the topic, or make them part of the EchoMap |
| Depends on | – |
| Priority | Medium |
| Category | **E**: Fully integrated and functional |

### 3.33 Listen to a lesson

| | |
|---|---|
| Portal and page | Student: Lesson page |
| Files | [src/components/Player.tsx](echoshala-student-portal/src/components/Player.tsx) |
| What the user expects | Speech with highlighted sentences |
| Backend endpoint | GET /student/lessons/{topicId}/{part}, GET /student/audio/{id} |
| Connected? | Yes |
| Database support | `echomap_versions`, `audio_assets` |
| Mock data? | No. Without recordings the device voice reads |
| What is missing | None |
| Work needed | Recordings, see "Lesson recordings". Test Marathi and Hindi voices on real phones |
| Depends on | Speech account |
| Priority | High |
| Category | **E**: Fully integrated and functional |

### 3.34 Explore diagrams, graphs, equations and tables

| | |
|---|---|
| Portal and page | Student: Lesson page |
| Files | `src/explore/*` |
| What the user expects | Understand visuals by touch and sound |
| Backend endpoint | POST /student/sync, for the record |
| Connected? | Yes |
| Database support | `student_events` |
| Mock data? | No |
| What is missing | Text of these activities is English only (decided). The count of explored parts restarts after a reload |
| Work needed | Optional: keep the count on the device |
| Depends on | – |
| Priority | Low |
| Category | **E**: Fully integrated and functional |

### 3.35 Questions with feedback

| | |
|---|---|
| Portal and page | Student: Lesson page |
| Files | [src/components/Quiz.tsx](echoshala-student-portal/src/components/Quiz.tsx) |
| What the user expects | Practise and find gaps |
| Backend endpoint | POST /student/sync |
| Connected? | Yes |
| Database support | `progress_events`, `student_concept_mastery` |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.36 Concept Rescue

| | |
|---|---|
| Portal and page | Student: Concept Rescue |
| Files | [src/pages/RescuePages.tsx](echoshala-student-portal/src/pages/RescuePages.tsx) |
| What the user expects | Repair a missing earlier idea |
| Backend endpoint | POST /student/sync, GET /student/lessons/{topicId}/{part} |
| Connected? | Yes |
| Database support | `learning_sessions`, `student_concept_mastery` |
| Mock data? | No |
| What is missing | Finds an idea only if the name matches exactly |
| Work needed | More approved lessons with the same idea names |
| Depends on | Lesson content |
| Priority | Medium |
| Category | **E**: Fully integrated and functional |

### 3.37 My Learning Twin

| | |
|---|---|
| Portal and page | Student: My Learning Twin |
| Files | [src/pages/TwinPage.tsx](echoshala-student-portal/src/pages/TwinPage.tsx) |
| What the user expects | Progress, strong and weak ideas, advice |
| Backend endpoint | None. Calculated on the device. GET /student/twin exists but is unused |
| Connected? | Through synced events |
| Database support | `student_events` |
| Mock data? | No |
| What is missing | Advice comes from rules, not from AI |
| Work needed | Use the endpoint for the first load, or remove it |
| Depends on | – |
| Priority | Low |
| Category | **E**: Fully integrated and functional |

### 3.38 Ask a question, answered from the lesson

| | |
|---|---|
| Portal and page | Student: Ask panel |
| Files | [src/components/AskPanel.tsx](echoshala-student-portal/src/components/AskPanel.tsx) |
| What the user expects | An immediate answer from approved text |
| Backend endpoint | POST /student/questions |
| Connected? | Yes |
| Database support | `student_questions`, `ai_attempts` |
| Mock data? | No. Without a key every question goes to the teacher |
| What is missing | No missing code. Never run against a real AI. The privacy page says questions are not sent |
| Work needed | **First** correct the privacy page and get agreement. Then add a key and test with real questions |
| Depends on | AI account; privacy decision |
| Priority | Critical |
| Category | **E, untried**: Connected in code, but the outside service or device has never been tried |

### 3.39 Ask the teacher and read the reply

| | |
|---|---|
| Portal and page | Student: Ask panel, Twin |
| Files | [src/components/AskPanel.tsx](echoshala-student-portal/src/components/AskPanel.tsx), [src/components/TeacherPanel.tsx](echoshala-student-portal/src/components/TeacherPanel.tsx) |
| What the user expects | A person answers |
| Backend endpoint | POST /student/questions/{id}/teacher, POST …/seen, GET /student/questions |
| Connected? | Yes |
| Database support | `student_questions`, `teacher_replies` |
| Mock data? | No |
| What is missing | Needs the internet to send |
| Work needed | Optional: keep questions in the outbox |
| Depends on | – |
| Priority | Low |
| Category | **E**: Fully integrated and functional |

### 3.40 Voice commands in the browser

| | |
|---|---|
| Portal and page | Student: Bar at the bottom |
| Files | [src/voice/recognition.ts](echoshala-student-portal/src/voice/recognition.ts), [src/components/layout/AssistBar.tsx](echoshala-student-portal/src/components/layout/AssistBar.tsx) |
| What the user expects | Use the app by speaking |
| Backend endpoint | None. The browser recognises speech |
| Connected? | Not needed |
| Database support | Not needed |
| Mock data? | No |
| What is missing | Tested only with simulated speech |
| Work needed | Test on Android and iPhone in three languages |
| Depends on | Phones |
| Priority | High |
| Category | **E, untried**: Connected in code, but the outside service or device has never been tried |

### 3.41 Voice commands through the speech service

| | |
|---|---|
| Portal and page | Student: Bar at the bottom |
| Files | [src/voice/recognition.ts](echoshala-student-portal/src/voice/recognition.ts) |
| What the user expects | Recognition where the browser has none |
| Backend endpoint | POST /student/voice |
| Connected? | Yes |
| Database support | Nothing is stored |
| Mock data? | No |
| What is missing | No missing code. Never run against Sarvam |
| Work needed | Add a key, test with children's voices and noise |
| Depends on | Speech account |
| Priority | High |
| Category | **E, untried**: Connected in code, but the outside service or device has never been tried |

### 3.42 Spoken guidance and one-finger use

| | |
|---|---|
| Portal and page | Student: Every page |
| Files | `src/voice/*`, `src/audio/*` |
| What the user expects | Usable without sight |
| Backend endpoint | None |
| Connected? | Not needed |
| Database support | Preferences only |
| Mock data? | No |
| What is missing | Never tried with TalkBack or VoiceOver, or by a blind student |
| Work needed | Run `docs/SCREEN_READER_TEST.md` with real users |
| Depends on | Phones, testers |
| Priority | Critical |
| Category | **E, untried**: Connected in code, but the outside service or device has never been tried |

### 3.43 Offline lessons

| | |
|---|---|
| Portal and page | Student: Offline Lessons |
| Files | [src/pages/OfflinePage.tsx](echoshala-student-portal/src/pages/OfflinePage.tsx) |
| What the user expects | Learn without internet |
| Backend endpoint | GET /student/lessons/{topicId}/{part}, GET /student/audio/{id} |
| Connected? | Yes |
| Database support | IndexedDB on the device |
| Mock data? | No |
| What is missing | None |
| Work needed | Needs https in production |
| Depends on | Hosting |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.44 Sync of offline work

| | |
|---|---|
| Portal and page | Student: Every page |
| Files | [src/services/sync.ts](echoshala-student-portal/src/services/sync.ts) |
| What the user expects | No work is lost or counted twice |
| Backend endpoint | POST /student/sync, GET /student/events |
| Connected? | Yes |
| Database support | `student_events` and the teacher's tables |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.45 Settings on every device

| | |
|---|---|
| Portal and page | Student: Settings |
| Files | [src/pages/SettingsPage.tsx](echoshala-student-portal/src/pages/SettingsPage.tsx) |
| What the user expects | Keep language, speed, theme |
| Backend endpoint | PATCH /student/me |
| Connected? | Yes |
| Database support | `student_profiles.preferences` |
| Mock data? | No |
| What is missing | None |
| Work needed | None |
| Depends on | – |
| Priority | None |
| Category | **E**: Fully integrated and functional |

### 3.46 Student feedback buttons

| | |
|---|---|
| Portal and page | Student: Lesson page, Twin |
| Files | [src/components/StudentFeedback.tsx](echoshala-student-portal/src/components/StudentFeedback.tsx) |
| What the user expects | Say how the lesson went |
| Backend endpoint | POST /student/sync |
| Connected? | Yes, for sending |
| Database support | `student_events` |
| Mock data? | No |
| What is missing | Used for the student's own advice. Teachers do not see it |
| Work needed | See "Show the teacher the student's feedback" |
| Depends on | – |
| Priority | Medium |
| Category | **E**: Fully integrated and functional |

### 3.47 Keyed interface for another student app

| | |
|---|---|
| Portal and page | Server: no page |
| Files | None |
| What the user expects | Let another program read approved lessons |
| Backend endpoint | GET /student-app/*, four endpoints |
| Connected? | No |
| Database support | `echomap_versions`, `audio_assets`, `teacher_replies` |
| Mock data? | No |
| What is missing | No caller. The Student Portal uses `/student` instead |
| Work needed | Remove it, or keep it switched off. It opens all replies to whoever has the key |
| Depends on | – |
| Priority | Low |
| Category | **C**: Backend exists, frontend integration incomplete |

## 4. Mock data, fixed text and unused endpoints

### 4.1 Demonstration data

The pages do not contain invented records themselves. They ask the real API. The records behind it come from the seed (`npm run db:seed`) and are marked `demo` in the database:

| Data | Source file | Seen on |
|---|---|---|
| 1 teacher, 6 chapters, 29 topics, 6 EchoMaps, 4 questions, 2 assignments with submissions | `echoshala-teacher-portal/server/data/seed.ts` and files beside it | All teacher pages |
| 7 mock students, and 3 more for `npm run demo:signup` | `server/data/registrations.ts` | Students, Dashboard |
| 7 ready drafts used when there is no AI key | `server/data/samples.ts` | New EchoMap |

The old built-in lessons of the Student Portal are in `echoshala-student-portal/drafts/`. The app does not use them.

### 4.2 Text that is no longer true

The Student Portal is connected since commit `d363d3f`, but these Teacher Portal texts still say otherwise, in all three languages (`src/i18n/en.ts`, `hi.ts`, `mr.ts`):

| Key | What it wrongly suggests |
|---|---|
| `students.demo`, `questions.demo`, `work.demo` | That students receive nothing until the portal is connected. For assignments, the effect is still true: students do not see them |
| `notify.studentsHint`, `notify.questionsHint` | That new questions start later |
| `privacy.studentsNote` | That the Student Portal is not connected |
| `materials.noAudio` | That recordings come in a later step. It is shown even if recordings exist |

### 4.3 Elements without working logic behind them

| Element | Finding |
|---|---|
| Recording line in the materials list | Fixed sentence, see above |
| Profile photo in `AvatarStack` | Accepts a photo address, but nothing ever supplies one |
| Submissions list on *Assign Work* | Works, but only seeded submissions can appear |
| Correction and deletion requests | Saved, but nobody can handle them in the app |
| Buttons and links | None found without an action. No "coming soon" page exists |
| Settings | Every teacher setting is used somewhere in the code |

### 4.4 Endpoints that no page calls

| Endpoint | Suggestion |
|---|---|
| `GET /health` | Keep. The hosting service uses it |
| `GET /teacher/activity` | Remove. The dashboard already contains the activity |
| `POST /echomaps` | Connect: "start an empty EchoMap" |
| `GET /echomaps/published` | Remove, or use for an export |
| `GET /echomaps/{id}/versions` | Remove, or use for large histories |
| `GET /teacher/questions/{id}` | Use for a direct link from a notification |
| `GET /teacher/assignments/{id}` | Use for a direct link |
| `GET /student/twin` | Remove, or use for a faster first load |
| `GET /student/questions/{id}` | Remove, or use for a direct link |
| `GET /student-app/lessons` | Remove, or keep switched off |
| `GET /student-app/lessons/{id}/audio` | Remove, or keep switched off |
| `GET /student-app/audio/{id}` | Remove, or keep switched off |
| `GET /student-app/students/{code}/answers` | Remove, or keep switched off |

## 5. Problems that need a decision

| # | Problem | Evidence | Decision needed |
|---|---|---|---|
| 1 | **The privacy page contradicts the code.** The page lists "Student questions" among the things not sent to AI, and says it must be updated before such a feature is switched on. The server sends the text of a question to the AI as soon as an AI key is set | `privacy.not2`, `privacy.notNote` in [en.ts](echoshala-teacher-portal/src/i18n/en.ts); [answers.ts](echoshala-teacher-portal/server/student/answers.ts) | Correct the page in three languages and get the agreement needed for children's data, **or** keep questions away from AI. Do this **before** adding a key |
| 2 | Real names or codes for students. The PRD asks for pseudonymous IDs; the portal shows full (made-up) names | [PROGRESS.md](echoshala-teacher-portal/docs/PROGRESS.md) | Which names a teacher may enter |
| 3 | How long children's records are kept | Same file. No code deletes old records | A period, and who deletes |
| 4 | How real students are enrolled, and who gives consent. Today teachers cannot add students, on purpose, and no sign-up exists | [Teacher README](echoshala-teacher-portal/README.md), test "teachers cannot add students" | Teacher form, school list, or self sign-up |
| 5 | PDF and photo upload | Same file | In or out for the submission |
| 6 | Activity text in English only, although the PRD asks for three languages | Decided on 23 December 2026 | Confirm that this is acceptable to the judges and to students |
| 7 | Whether assignments stay visible for the submission if students cannot receive them | Section 3 | Build the student side, or say clearly on the page that it is a preview |

## 6. Missing backend requirements

| Requirement | Endpoints to add | Database change |
|---|---|---|
| Enrol real students | A sign-up route that calls `register()`, or `POST /teacher/students` if the team changes that rule; consent and removal | Consent record; perhaps classes and schools |
| Student assignments | `GET /student/assignments`, `POST /student/assignments/:id/submission` | Rights and policies for `portal_student` on three tables |
| Feedback for teachers | A field in `GET /teacher/students/:id/progress` | None. The events exist |
| Recording state in the materials list | A field in `GET /teacher/students/:id` | None |
| Administrator | Endpoints for teachers, links between students and teachers, requests | None or few. `access = 'admin'` exists |
| PDF and photos | Upload, text extraction | Table for uploads, private bucket |
| Translated topic names | None | A column or part of the EchoMap content |
| Cost control for AI | None | Token counts in `ai_attempts` |
| More than one server | None | Sign-in attempts and rate limits moved out of memory |

The endpoint names are suggestions. They do not exist.

## 7. Prioritised integration roadmap

Work from top to bottom. Each step is finished when its last column is true.

| Step | Work | Why now | Done when |
|---|---|---|---|
| 1 | **Done.** Merge `student-backend` into `main` | All backend work was on that branch | Confirmed on 24 December 2026 |
| 2 | Decide problem 1 and correct the privacy page and the old texts | It protects children's data, and it comes before any AI key | The page describes what the code does, in three languages |
| 3 | Test the Student Portal with TalkBack and VoiceOver, with blind users if possible | It is the purpose of the product, and it has never been tried | The test script is filled in, and blocking problems are listed |
| 4 | Host both portals, with https and `/api` forwarded | Phones need https for offline use and the microphone | Sign-in works on a phone away from the developer's network |
| 5 | Add the AI key; draft, check and approve real passages | The main idea has only run with samples | A science teacher has approved at least one AI draft |
| 6 | Add the speech key; make recordings; try voice input | Natural speech in Marathi and Hindi | One recorded lesson per language plays on a phone |
| 7 | Set up email and test one password reset | Teachers get locked out otherwise | One real email was received and used |
| 8 | Student side of assignments | A visible teacher feature has no effect today | A student hands in work and the teacher sees it, with tests |
| 9 | Enrol real students, with consent | Needed before any real class | A real student is enrolled in the chosen way and can sign in |
| 10 | Feedback for teachers, recording state, starting an empty EchoMap | Small, and the data already exists | Each is visible and tested |
| 11 | Administrator area, translated topic names, PDF upload | Needed for growth, not for a first demonstration | Each has its own acceptance criteria |
| 12 | Remove or connect the unused endpoints | Less to maintain and protect | The table in 4.4 is empty except for `/health` |
