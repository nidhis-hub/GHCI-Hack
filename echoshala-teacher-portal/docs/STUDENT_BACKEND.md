# Student backend

The student side of the shared server. It uses the Teacher Portal's database, EchoMap format and approvals. The first design is in [STUDENT_AUDIT.md](STUDENT_AUDIT.md).

## From teacher to student

```mermaid
sequenceDiagram
  participant T as Teacher Portal
  participant S as Server and database
  participant P as Student Portal
  T->>S: Passage
  S-->>T: Draft EchoMap and report
  T->>S: Review and approve
  Note over S: Only versions with status Approved are readable by portal_student
  P->>S: Sign in with ID and PIN
  P->>S: Catalogue, then a lesson
  S-->>P: Newest approved version
  P->>S: Events (sent now, or after being offline)
  S-->>T: Progress, mastery, gaps
  P->>S: Question
  S-->>P: Approved text, or "sent to your teacher"
  T->>S: Reply
  S-->>P: Reply, marked as new
```

Editing an approved EchoMap starts a new version. Students keep the old one until the new one is approved.

## Code

| File | Does |
|---|---|
| `shared/student.ts` | Lesson format, events, and the rules that turn events into progress. Used by the server **and** the Student Portal |
| `shared/graph.ts` | Graph sounds and the comparison of a drawn graph, by arithmetic |
| `server/routes/student.ts` | The API |
| `server/student/access.ts` | PINs, sessions, lockouts |
| `server/student/library.ts` | Approved lessons, and how ideas build on each other |
| `server/student/events.ts` | Checks events, saves them, and fills the teacher's tables |
| `server/student/answers.ts` | Finds approved text that answers a question |

## Sign-in

- There is no self-registration. A teacher opens a student's page, presses **New PIN** and gives the student the ID and PIN. The PIN is shown once.
- A new PIN ends the old one and signs the student out everywhere.
- Five wrong PINs lock the account for 15 minutes. Twenty lock it until the teacher makes a new PIN.
- Each student has a Supabase Auth account. Its password is made from the PIN and a stored random secret, so a PIN alone cannot sign in to Supabase.
- The session is an HttpOnly cookie. The server never takes a student's ID from the page.

## Events

The app sends what the student did to `POST /student/sync`. Each event has an ID made on the device, so sending it twice saves it once.

- `student_events` only grows. Neither side can change it.
- The server trusts only which option was chosen. It works out the concept and whether the answer was right.
- Unknown lessons or items are refused one by one, and the rest are saved.
- The device clock orders a student's own actions. The server also keeps its own time and order.

Mastery of a concept is `100 × right ÷ counted`, over the last 10 answers (`window` in `LEARNING_RULES`).

## Which concept a question tests

EchoMaps do not say. The server looks for a concept's name in the question, then the right option, then the explanation, and uses the first of these that names exactly one. Otherwise, an EchoMap with one concept uses that one, and any other counts the answer for the whole topic.

## Concept Rescue

It is offered after a wrong quick-check answer, the same wrong option twice, or two wrong answers without two right ones since.

```mermaid
flowchart LR
  W[Wrong answers on Velocity] --> N[Prerequisites in the approved EchoMap]
  N --> M{Approved concept with that name?}
  M -->|yes| L[Its explanation, example and questions]
  M -->|no| Y[The approved reason, and Ask a question]
  L --> B[Back to the same question]
  Y --> B
  B --> R[Result saved for student and teacher]
```

No AI takes part. Matching is by exact name, so the teacher should spell a prerequisite like the concept it refers to.

## Questions

1. The AI sees the question and the numbered approved passages, but nothing about the student. It may only name passages.
2. The student gets those passages word for word. One made-up number discards the whole reply.
3. Doubt, failure or no AI key sends the question to the teacher. Questions clearly about something else are politely declined, and can still be sent to the teacher.

## Voice

The app uses Sarvam if `SARVAM_API_KEY` is set, and otherwise the browser's own speech recognition. Sound is passed on and not stored. Words that fit no option, or several, lead to "say it again or press a button". Answering has no time limit. One recording stops after 25 seconds, because Sarvam accepts 30.

## Offline

```mermaid
flowchart LR
  A[Student acts] --> O[Waiting list in IndexedDB]
  O --> S[POST /student/sync]
  S --> E[GET /student/events]
  E --> C[Confirmed record in IndexedDB]
  E -->|event came back| X[Removed from the waiting list]
```

The screen shows the confirmed record plus the waiting list. Nothing leaves the waiting list until the server sends it back or refuses it, so a lost connection cannot lose or double an answer.

Saved lessons, the record and earlier replies work offline. Signing in, asking questions and Sarvam need the internet.

## Access

The server reads as the database role `portal_student`, and Row Level Security limits it to the signed-in student. It can read only approved versions and finished recordings, without review notes, and cannot write lessons.

## Known limits

- Only concept text is in three languages. Activities and questions are in English, by the owner's decision of 23 December 2026.
- A wrong answer gets the teacher-approved explanation. AI does not explain it.
- Assignments are not shown to students.
- Progress that was made up for the Teacher Portal's demonstration has no events behind it, so the student does not see it.
- Recordings are saved offline only in the student's chosen language.
- A student cannot delete their server record. The teacher files a deletion request.
