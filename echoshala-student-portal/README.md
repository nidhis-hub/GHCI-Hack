# EchoShala Student Portal

A voice-guided learning website for blind Class 9 students. It is a prototype that runs entirely in the browser. It is separate from the Teacher Portal, and neither app reads the other's data.

## Run it

You need Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5174 and choose a language, then how you use your device. On the sign-in page, press the button that fills in a made-up student:

- **Asha** (ES-01) has some made-up learning history.
- **Nikhil** (ES-06) starts with none.

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Tests the learning logic |
| `npm run lint` | Checks the code style |
| `npm run build` then `npm run preview` | Runs the finished version at http://localhost:4174. Use this one to test offline use. |

## What is real and what is simulated

| Part | Status |
|---|---|
| Reading aloud, graph sounds, vibration | Real, using the device's own voices. Vibration needs a supported phone and browser. |
| Voice commands | Real, using the browser's speech recognition. It may send sound to the browser's maker and usually needs the internet. Every command also has a button. |
| Progress, answers, bookmarks, Concept Rescue | Real, saved only in this browser |
| Saving lessons for offline use | Real. The short wait between parts is added so that Pause can be shown. |
| Sign-in | Simulated. There are no real accounts, and it protects nothing. |
| Asha's history, the teacher's message | Made up |
| Lesson approval | Simulated. **No teacher has checked these lessons.** |
| Sync and sharing with teachers | Not built. The app says that records are waiting on this device. |

No AI is used. Suggestions come from fixed rules in `src/learning/insights.ts`, and each one states its reason.

## Before real students use it

- A fluent speaker should check all Marathi and Hindi text. Some Hindi sentences use masculine forms for "you".
- A teacher should check every lesson.
- Blind students should test it with a real screen reader. Use [the test script](docs/SCREEN_READER_TEST.md).
- Many devices have no Marathi voice. The app then reads Marathi with a Hindi voice and says so in Settings.

## Who speaks

The student chooses one of three ways to use the app:

- **With a screen reader:** TalkBack or VoiceOver reads the app. EchoShala speaks only lessons and other things the student asks to hear. Its messages go to the screen reader instead.
- **Speak everything:** the first tap says what something is, and the second tap uses it. The bar at the bottom always acts on the first tap.
- **I can see the screen:** normal taps, with optional spoken guidance.

All sound goes through `src/audio/manager.ts`, which plays one thing at a time.

## Where things are

| Folder | Contents |
|---|---|
| `src/content` | Subjects, lessons, concepts and made-up students |
| `src/audio`, `src/voice` | Speech, sounds, page guidance and commands |
| `src/explore` | Diagram, graph, equation and table activities |
| `src/learning` | Progress records, strengths, gaps and suggestions |
| `src/services` | Lesson loading, downloads and device storage |
| `src/pages` | The screens |

`npm run dev` and `npm run build` write the approved lessons to `public/content`. Unapproved versions are left out.

## Connecting a server later

No server addresses have been invented. These are the places to change:

- **Lessons:** `src/services/lessons.ts` loads each lesson. A server must send only approved versions.
- **Sign-in:** `src/pages/LoginPage.tsx` checks the made-up students.
- **Progress:** `src/learning/record.ts` saves each student's record under a student ID, not a name.
