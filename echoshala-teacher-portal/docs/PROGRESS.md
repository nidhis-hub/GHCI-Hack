# Progress

Updated 23 December 2026.

| Phase | Contents | State |
|---|---|---|
| 1 | Database: 30 tables, access rules, demonstration data | Done, locally and on the hosted Supabase project |
| 2 | API under `/api/v1`: checked input and output, limits, description | Done |
| 3 | EchoMap drafting, verification reports, edit history, decisions, comparison | Done with stand-in AI |
| 4 | Lesson building, recordings, students, questions | Done with stand-in speech |
| 5 | Portal connected, in English, Hindi and Marathi | Done |
| 6 | Guides, settings and this tracker | Done |
| 7 | Hosted project: demonstration data and sign-in | Done |
| 8 | AI, speech and hosting accounts | **Waiting**, see below |

## Student Portal and its backend

| Phase | Contents | State |
|---|---|---|
| 1 | Audit and design | Done |
| 2 | Database and sign-in | Done locally. **The hosted database still needs `npm run db:migrate`** |
| 3 | Catalogue and lessons | Done |
| 4 | Diagrams, graphs, equations, tables | Done |
| 5 | Voice and keypad practice | Done with stand-in speech |
| 6 | Concept Rescue | Done |
| 7 | Learning Twin | Done |
| 8 | Questions and replies | Done with stand-in AI. Without a key, all questions go to the teacher |
| 9 | Offline lessons and sync | Done |
| 10 | Student Portal connected | Done |
| 11 | Whole-system tests and guides | Done locally |

## Tested

| Check | Result |
|---|---|
| `npm test` | 72 of 72 pass |
| Student Portal `npm test` | 17 of 17 pass, 7 of them against the real server code |
| Student Portal in headless Chrome | Sign-in, lessons, all activity kinds, wrong answers to Concept Rescue and back, question and reply, download, offline use, sync, expired session, sign-out. Nine pages in Hindi and Marathi at 390 px |
| Type check, lint, build | Clean. The build warns that the main script is over 500 kB |
| `npm audit` | No known problems |
| Real browser (headless Chrome), desktop | Draft, edit, check again, submit, verify, approve, failed recording and retry, playback, new version, comparison, learning status, questions, expired session |
| Hosted Supabase tables | Identical to the migration file. Browser roles reach nothing, a teacher sees only their own students, approved versions and the log cannot be changed. The recordings bucket is private |
| Phone width (390 px), Hindi and Marathi | Six pages, nothing wider than the screen |

## Not tried for real

| Integration | State | Needs |
|---|---|---|
| Supabase password reset email, and storing recordings | Tested against stand-ins. Seeding and sign-in work on the hosted project | One reset by email. A speech key, for the recordings |
| Claude, Gemini | Tested with a stand-in | A key |
| Groq | Drafting and checking tried with real calls on 24 December 2026. Sorting students' questions only with a stand-in | A teacher's judgement of the lessons |
| Sarvam | Request matches its documentation; tested with a stand-in | A key |
| Bhashini | Same, but its documentation leaves out details | Three credentials |
| Student accounts on Supabase Auth | Tested against a stand-in and on the local server | The migration, then one new PIN |
| Student Portal on phones, with TalkBack or VoiceOver | Not tried | The [test script](../../echoshala-student-portal/docs/SCREEN_READER_TEST.md) |
| Hosting | Not deployed | A decision and an account |

## Undecided

1. **PDF and photo upload.** Only `.txt` files and pasted text work. The PRD puts uploads later.
2. **Keeping records.** How long children's records are kept.
3. **Names.** The PRD asks for pseudonymous IDs. The portal shows made-up full names.

## Decisions made

| Decision | Reason |
|---|---|
| Kept Node's test runner instead of adding Vitest | It already held the tests |
| Removed *Assign Work* | The portal is for following students' progress and reviewing EchoMaps. The project owner asked for it. The database tables are kept but unused |
| Approved lessons are available as text even if recording fails | A failed recording must not undo an approval |
| No CORS headers | The portal and API share one address |
| One migration file instead of two | The hosted database was still empty |
| Diagram, graph, equation, table and question text stays in English only | Project owner, 23 December 2026. This differs from the PRD, which asks for every lesson in three languages |
| One demonstration teacher | Project owner, 23 December 2026 |
| The team checks the Hindi and Marathi wording itself | Project owner, 23 December 2026. Not checked yet |
