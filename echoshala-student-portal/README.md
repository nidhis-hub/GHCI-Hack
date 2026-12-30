# EchoShala Student Portal

A voice-guided learning website for blind Class 9 students. Students see only lessons that a teacher approved in the Teacher Portal, and teachers see their progress and questions.

## Run it

You need Node.js 22.18 or newer. Keep the folder `echoshala-teacher-portal` beside this one, because both apps share some rules.

1. Start the server, which also opens the Teacher Portal:

```bash
cd echoshala-teacher-portal
npm install
npm run dev
```

2. In a second window, start this app:

```bash
cd echoshala-student-portal
npm install
npm run dev
```

3. Open http://localhost:5174 and choose a language, then how you use your device.
4. Sign in:
   - **Local test database:** press a button that fills in a made-up student.
   - **Hosted database:** in the Teacher Portal, open a student, press **New PIN**, and use that ID and PIN. Run `npm run db:migrate` in the teacher folder first.

If the server runs elsewhere, set its address: `ECHOSHALA_SERVER=http://localhost:8787 npm run dev`. This app needs no keys.

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Tests this app against the real server code. Needs `npm install` in the teacher folder |
| `npm run lint` | Checks the code style |
| `npm run demo:audio` | Makes the Dashboard demo's recordings again (Mac only) |
| `npm run heart:files` | Rewrites the heart's translation list and tactile pages after a change |
| `npm run build` then `npm run preview` | Runs the finished version at http://localhost:4174. Use this one to test offline use. |

## How it works

| Part | How |
|---|---|
| Lessons | From the server, approved versions only |
| Reading aloud | The lesson's recordings if there are any, otherwise the device's own voices |
| Speech | Sarvam if the server has a key, otherwise the browser's recognition. Every command also has a button |
| Progress | Saved on the device first, then sent. Nothing is lost or counted twice after a break in the connection |
| Offline | Downloaded lessons, answers and earlier replies work without internet |
| Questions | Answered with approved text, or sent to the teacher |
| Suggestions | Fixed rules in `src/learning/insights.ts`. Each one states its reason |

The design is in [the student backend guide](../echoshala-teacher-portal/docs/STUDENT_BACKEND.md). Lessons that were once built into this app are in `drafts/`. No teacher has approved them, and the app does not use them.

## Before real students use it

- A fluent speaker should check all Marathi and Hindi text. Some Hindi sentences use masculine forms for "you".
- Blind students should test it with a real screen reader. Use [the test script](docs/SCREEN_READER_TEST.md).
- A science teacher should check the heart lesson. [What has and has not been checked](docs/HEART_LESSON.md) is listed.
- Many devices have no Marathi voice. The app then reads Marathi with a Hindi voice and says so in Settings.

## The first screen

The language page comes first every time the app is opened, in a new tab or window. Loading the page again in the same tab does not bring it back. A signed-in student then goes straight on. After signing out, everyone also chooses again how to use the app, because the next student on a shared device may be someone else. The rule is in `welcomedStore` in `src/state/settings.ts`.

## Who speaks

The student chooses one of three ways to use the app:

- **With a screen reader:** TalkBack or VoiceOver reads the app. EchoShala speaks only lessons and other things the student asks to hear. Its messages go to the screen reader instead.
- **Speak everything:** every option is spoken before it is used. On a phone, one finger explores, a double tap selects the last thing heard, and two fingers scroll. With a mouse, the first click names something and the second uses it.
- **I can see the screen:** normal taps and clicks, with optional spoken guidance.

## Moving with the keyboard

These keys work on every page, except with a screen reader, which needs them itself.

| Key | What it does |
|---|---|
| Right and Left | Next and previous option. Moving never selects. |
| Escape | Selects the option. In a text box, it ends typing. |
| Space | Goes to the five buttons at the bottom, and back |

`src/voice/navigate.ts` reads the page itself, so a new page needs nothing extra if it uses real buttons, links and fields. Two attributes are optional: `data-hint` adds a short purpose, and `data-late` marks something that should not be offered first.

Put every text box inside `<SpeakIt>`, which adds the button for filling it by voice.

**How to use EchoShala** on the first page and the Dashboard plays a short recorded demo. Its words are in `src/content/accessDemo.ts`. After changing them, run `npm run demo:audio` on a Mac. The recordings use Apple's voices, which Apple's licence limits to personal, non-commercial use. Replace them with a person's voice, or voices you have rights to, before wider use. On a Mac there is no Marathi voice, so a Hindi one reads the Marathi demo.

All sound goes through `src/audio/manager.ts`, which plays one thing at a time.

## Where things are

| Folder | Contents |
|---|---|
| `src/content` | The lesson format, and names of chapters in three languages |
| `src/audio`, `src/voice` | Speech, sounds, page guidance and commands |
| `src/explore` | Diagram, graph, equation and table activities |
| `src/learning` | Progress records, strengths, gaps and suggestions |
| `src/services` | Server calls, sync, downloads and device storage |
| `src/pages` | The screens |
