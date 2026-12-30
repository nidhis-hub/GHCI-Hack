# EchoShala

**Education that understands you.** A science classroom that blind students can hear.

EchoShala turns a textbook passage into a lesson that a blind student can listen to and explore. AI writes the first draft. A teacher checks and approves every lesson before a student gets it. The name joins *echo* (sound) and *shala* (school).

## Why

Science textbooks explain much of their content with diagrams, graphs and tables, which leaves blind students out. Students in rural areas also face weak internet, unfamiliar English terms and little extra help.

EchoShala is for:

- **Blind and visually impaired students** above Class 7. The current lessons are at Class 8 and 9 level.
- **Students in rural communities** who need lessons that work offline and in their own language.
- **Their teachers**, who stay in control of what is taught.

## What it does

**Student Portal**

- Plays graphs as sound: a higher note means a higher value
- Lets students explore a diagram part by part, by finger or with buttons
- Has a mode for screen reader users, and a mode that speaks everything
- Teaches the earlier idea a student missed (Concept Rescue)
- Shows students their own progress (Learning Twin)
- Keeps saved lessons working offline

**Teacher Portal**

- Drafts a lesson from pasted text, using AI
- Flags possible mistakes, such as numbers that are not in the passage or an unbalanced equation
- Lets the teacher edit, verify and approve each lesson
- Shows progress, repeated mistakes and learning gaps
- Collects students' questions for the teacher to answer

## How it works

```mermaid
flowchart LR
  P[Textbook passage] --> A[AI draft] --> C[Rule checks and AI check] --> T[Teacher approves] --> S[Student listens and explores]
```

Both portals share one server and one database.

| Part | Technology |
|---|---|
| Portals | React, TypeScript, Vite, Tailwind CSS |
| Server | Node.js, Fastify, Zod |
| Database and sign-in | PostgreSQL and Supabase |
| AI | Groq, Claude or Gemini, chosen in the settings |
| Speech | The device's own voices. Sarvam AI and Bhashini are built in and need keys |

## Run it

You need Git and [Node.js](https://nodejs.org) 22.18 or later. No keys or accounts are needed: without them, EchoShala uses a local practice database, made-up students and saved sample lessons.

**1. Get the code**

```sh
git clone https://github.com/nidhis-hub/GHCI-Hack.git
cd GHCI-Hack
```

**2. Start the server and the Teacher Portal**

```sh
cd echoshala-teacher-portal
npm install
npm run dev
```

Open http://localhost:5173. The practice sign-in is shown on the page.

**3. Start the Student Portal** in a second terminal, from the `GHCI-Hack` folder

```sh
cd echoshala-student-portal
npm install
npm run dev
```

Open http://localhost:5174. Choose a language and how you use your device, then pick one of the made-up students.

**To try offline lessons,** stop the Student Portal, run `npm run build` and then `npm run preview` in the same folder, and open http://localhost:4174. Keep the server running until your lesson is saved. Saved lessons do not reopen offline with `npm run dev`.

**Things to try**

1. As a student, open *Distance-time graph of a bus* and hear the whole graph.
2. Open *Structure of the heart*. Go through its four layers: the chambers, the valves, the blood vessels, and the whole heart, where you follow the blood in twelve steps.
3. In the bus lesson, choose *Check yourself* and give the same wrong answer twice. Concept Rescue teaches the missing idea, then brings you back.
4. As the teacher, open *Water level in a well*. The checker has found a wrong number, planted for this demonstration.
5. Fix it, verify each section and approve the lesson. It then appears for the student.

To use a real AI provider or a hosted database, see the [Teacher Portal guide](echoshala-teacher-portal/README.md).

## Safe and responsible AI

- No AI lesson reaches a student without a teacher's approval.
- The AI never writes answers to students. It only picks sentences a teacher has approved, or passes the question to the teacher.
- Students' names, IDs and accessibility details are not sent to the AI.
- Database rules limit teachers to their own students, and students to their own record.

## Current status and limitations

EchoShala is a working prototype.

| Works | Not done yet |
|---|---|
| Both portals on one shared server | Permanent hosting |
| AI drafting and checking, tried with Groq | Review of the AI's lessons by science teachers |
| Offline lessons and sync | Tests by blind students, on phones and with screen readers |
| Main lesson text in English, Hindi and Marathi | Activities and questions in Hindi and Marathi, except in the heart lesson. Fluent speakers have not checked the translations |
| Reading aloud with the device's own voice | Recorded voices, which are tested only against stand-ins |
| Made-up students for the demonstration | Sign-up for real students |

Lessons are drafted from text only. EchoShala does not read PDFs or pictures yet.

## Find your way around

| Folder | Contents |
|---|---|
| [`echoshala-student-portal`](echoshala-student-portal/README.md) | The website for students |
| [`echoshala-teacher-portal`](echoshala-teacher-portal/README.md) | The website for teachers, and the server for both portals |
| [`echoshala-teacher-portal/docs`](echoshala-teacher-portal/docs) | API, database, testing and deployment guides |
| [Screen reader test](echoshala-student-portal/docs/SCREEN_READER_TEST.md) | The test plan for blind testers |
| [The heart lesson](echoshala-student-portal/docs/HEART_LESSON.md) | How it works, what has been checked, and its limits |

## What we believe

Education should not be limited by the resources a student has, the language they speak or the way they experience the world. Every student deserves a chance to understand, learn and grow, in a way that works for them.
