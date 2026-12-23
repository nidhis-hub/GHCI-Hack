# Testing

```sh
npm test          # server, database and wording
npm run lint
npm run build     # includes the type check
```

Each test gets its own PostgreSQL in memory, so nothing needs to be installed or cleaned up.

| File | Covers |
|---|---|
| `server/workflow.test.ts` | Sign-in to approved lesson with recordings and a new version, plus reports, assignments, questions, learning status and request limits |
| `server/portal.test.ts` | Sign-in, permissions, Row Level Security, review rules, drafting jobs, library, dashboard, account |
| `server/speech.test.ts`, `server/supabase.test.ts` | What is sent to Sarvam, Bhashini and Supabase Auth, and how replies are read |
| `server/student.test.ts` | The Student Portal's API: sign-in and lockout, approved versions only, sync, Concept Rescue, questions, voice, and that no student reaches another's data |
| `server/language.test.ts` | Every server message exists in English, Hindi and Marathi |

The Student Portal has its own tests. They run its code against this server, including the way from passage to student and back:

```sh
cd ../echoshala-student-portal && npm test
```

## What is a stand-in

No test calls a real outside service. AI, speech, Supabase Auth and Storage are replaced by stand-ins, so passing tests do not prove that your keys or accounts work. [PROGRESS.md](PROGRESS.md) lists what has been tried for real.

## Check by hand after adding keys

1. **AI:** draft an EchoMap from a new passage. The report should name the checking model.
2. **Sarvam:** approve an EchoMap and play one recording in each language. Ask a fluent speaker to listen.
3. **Sarvam, listening:** in the Student Portal, press Speak and answer a question in each language.
4. **AI, questions:** as a student, ask something the lesson answers, something it does not, and something unrelated.
5. **Student accounts:** make a PIN with *New PIN* and sign in as that student.
6. **Supabase:** sign in, reset a password by email, restart the server and check that everything is still there.
