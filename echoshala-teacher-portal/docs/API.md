# API

Base address: `/api/v1`. The full description of every input and output is in [`openapi.json`](openapi.json). While developing, browse it at http://localhost:8787/api/v1/docs. After changing a route, run `npm run docs:api`.

- **Session:** signing in sets an HttpOnly cookie. Everything needs it, except the *Server* and *Sign-in* routes. The *Student Portal* routes under `/student` use a separate student cookie. The older *Student app* routes use a key.
- **Errors:** `{ "error": "A sentence for the teacher." }`, with 400 (invalid), 401 (sign in), 403 (not allowed), 404 (not found, or not yours), 409 (changed or closed meanwhile), 429 (too many requests), 502 or 503 (an outside service failed or is not set up). Provider errors and stack traces stay in the server's log.
- **Pages:** `page` and `size`, with `total` and `pages` in the reply.
- **Editing:** send the version's `updatedAt` back as `baseUpdatedAt`. If someone saved in between, the reply is 409 and nothing is overwritten.
- **Limit:** 300 requests a minute for each address. Sign-in also locks after 8 failures.
- **Other websites:** no CORS headers are sent, so browsers let only the portal's own address read replies.

## Student app

The Student Portal does **not** use these. They are for another server that needs approved lessons, and exist only when `STUDENT_APP_KEY` is set. That **server** sends `Authorization: Bearer <key>`. The key opens every student's replies, so it must never be in the app itself.

Only approved versions are returned. Changes in progress are never included.

## Routes

### Server

| Route | Purpose |
|---|---|
| `GET /health` | Whether the server and database answer |
| `GET /config` | What is set up |

### Sign-in

| Route | Purpose |
|---|---|
| `POST /auth/login` | Sign in. Sets an HttpOnly cookie |
| `POST /auth/password/forgot` | Email a link to choose a new password |
| `POST /auth/password/reset` | Choose a new password with an emailed link |
| `POST /auth/logout` | Sign out |

### Student app

| Route | Purpose |
|---|---|
| `GET /student-app/lessons` | The last approved version of each EchoMap |
| `GET /student-app/lessons/{id}/audio` | The finished recordings of a lesson |
| `GET /student-app/audio/{id}` | One recording, as an audio file |
| `GET /student-app/students/{code}/answers` | Teachers’ replies to one student |

### Student Portal

Errors here also carry a `code`: `signed_out`, `wrong_details`, `locked`, `too_many`, `not_available`, `not_found`, `conflict`, `no_speech`, `not_heard` or `bad_audio`. The app shows its own words for each.

| Route | Does |
|---|---|
| `GET /student/config` | What is set up |
| `POST /student/auth/login` | Sign in with the student ID and PIN. Sets an HttpOnly cookie |
| `POST /student/auth/logout` | Sign out |
| `GET /student/me` | Who is signed in, and their settings |
| `PATCH /student/me` | Change the language or settings. Only the settings that are sent change |
| `GET /student/catalogue` | Subjects, chapters and topics that have an approved lesson |
| `GET /student/lessons/{topicId}/{part}` | One part of the approved lesson. Parts are saved separately for offline use |
| `GET /student/audio/{id}` | One recording of an approved lesson |
| `POST /student/sync` | Send what the student did. The same event sent twice is saved once, and one bad event does not stop the others |
| `GET /student/events` | The student’s events in the order they arrived, for a new device |
| `GET /student/twin` | Progress, strengths, gaps and habits, worked out from the student’s own events |
| `GET /student/questions` | The student’s own questions and their replies, newest first |
| `POST /student/questions` | Ask about a lesson. Approved text answers if it can. Otherwise the teacher does |
| `GET /student/questions/{id}` | One question |
| `POST /student/questions/{id}/teacher` | Send the question to the teacher after all |
| `POST /student/questions/{id}/seen` | The student has opened the reply |
| `POST /student/voice` | Turn a short recording into text. Send the sound itself, up to 30 seconds. Nothing is stored |

### Account

| Route | Purpose |
|---|---|
| `GET /auth/me` | The signed-in teacher |
| `PATCH /me` | Change the profile or settings |
| `GET /me/activity` | The teacher’s own latest actions |
| `GET /notifications` | The latest notifications |
| `POST /notifications/read` | Mark every notification as read |
| `GET /me/privacy` | Open sessions and data requests |
| `POST /me/sessions/end-others` | Sign out everywhere else |
| `POST /me/password` | Change the password |
| `POST /me/export` | Export everything stored about the account |
| `POST /me/requests` | Ask for a correction or for deletion |
| `POST /me/requests/{id}/withdraw` | Withdraw a request |

### Dashboard

| Route | Purpose |
|---|---|
| `GET /teacher/dashboard` | Everything on the dashboard, counted at one moment |
| `GET /teacher/activity` | Recent work on EchoMaps, and the teacher’s own work with students |

### EchoMaps

| Route | Purpose |
|---|---|
| `GET /echomaps` | Search, filter, sort and page through the library |
| `POST /echomaps` | Start an empty EchoMap to fill in by hand |
| `GET /echomaps/filters` | What the library can be filtered by |
| `GET /echomaps/published` | The last approved version of each EchoMap |
| `GET /catalogue` | Chapters and topics |
| `GET /samples` | Saved sample passages |
| `POST /echomaps/generate` | Draft an EchoMap from a passage. 202: an AI job was started. 201: a saved sample was used |
| `GET /jobs/{id}` | How far a drafting job has got |
| `GET /echomaps/{id}` | One EchoMap with its passage, versions, reports and history |
| `GET /echomaps/{id}/versions` | Every version, without its content |
| `GET /echomaps/{id}/edits` | Every edit: the old value, the new value, who and when |

### Review

| Route | Purpose |
|---|---|
| `PATCH /echomaps/{id}` | Save edits. Editing an approved EchoMap starts a new version |
| `POST /echomaps/{id}/review` | Verify or reopen one section |
| `POST /echomaps/{id}/flag` | Dismiss or reopen a flag |
| `POST /echomaps/{id}/submit` | Tell the other teachers this draft is ready |
| `POST /echomaps/{id}/request-revision` | Mark sections that must change |
| `POST /echomaps/{id}/verify` | Check again, with the rules and with the AI if one is set up |
| `POST /echomaps/{id}/redraft` | Let the AI redraft the sections marked for changes |
| `POST /echomaps/{id}/reject` | Reject this version. A reason is required |
| `POST /echomaps/{id}/approve` | Approve this version, so students receive it |

### Audio

| Route | Purpose |
|---|---|
| `GET /audio/{echomapId}` | The lesson script and recordings of the last approved version |
| `POST /audio/{echomapId}/generate` | Make the recordings that are missing. Finished ones are kept |
| `GET /audio/files/{id}` | One recording, as an audio file |

### Students

| Route | Purpose |
|---|---|
| `GET /teacher/students` | The teacher’s own students |
| `GET /teacher/students/{id}` | One student, with finished lessons |
| `PATCH /teacher/students/{id}` | Change a student’s details |
| `POST /teacher/students/{id}/pin` | Give a student a new PIN. The old one stops working and the student is signed out |
| `GET /teacher/students/{id}/progress` | Topics, mastery, repeated mistakes, gaps, Concept Rescue and activity |
| `POST /teacher/students/{id}/status` | Agree with, or override, a suggested learning status |

### Questions

| Route | Purpose |
|---|---|
| `GET /teacher/questions` | Search, filter and page through students’ questions |
| `GET /teacher/questions/{id}` | One question with its replies |
| `POST /teacher/questions/{id}/reply` | Reply by text. Earlier replies are kept |
| `POST /teacher/questions/{id}/resolve` | Mark an answered question as resolved |

### Assignments

| Route | Purpose |
|---|---|
| `GET /teacher/assignments` | The teacher’s assignments, newest first |
| `POST /teacher/assignments` | Set work for chosen students |
| `GET /teacher/assignments/{id}` | One assignment, with who has handed it in |
| `PATCH /teacher/assignments/{id}` | Change, close or reopen an assignment |
| `GET /teacher/assignments/{id}/submissions` | What students handed in, newest first |
