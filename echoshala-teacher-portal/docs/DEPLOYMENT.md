# Deployment

Nothing is deployed yet. One service serves the API and the Teacher Portal. The Student Portal is a set of files on its own address.

## Accounts

| Service | Needed for | Settings |
|---|---|---|
| Supabase | Database, passwords, recordings | `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` |
| Anthropic, Google Gemini or Groq | Drafting and checking | `AI_PROVIDER`, `AI_MODEL`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` or `GROQ_API_KEY` |
| Sarvam AI | Recordings, and understanding students' speech | `SARVAM_API_KEY` |
| Bhashini (optional) | Backup voice | `BHASHINI_USER_ID`, `BHASHINI_API_KEY`, `BHASHINI_PIPELINE_ID` |
| Render, or any Node host | Running the portal | `PORTAL_URL` |

Only Supabase and `PORTAL_URL` are required to start in production. Bhashini's documentation describes its free access as for proof-of-concept use, so production needs an agreement with them.

## Supabase

1. **Authentication > Sign In / Providers:** turn off new sign-ups.
2. **Authentication > URL Configuration:** set the Site URL to `PORTAL_URL` and add `<PORTAL_URL>/reset-password` to the redirect URLs.
3. Copy `.env.example` to `.env`. Fill in the four Supabase settings, `PORTAL_URL`, `TEACHER_EMAIL` and `TEACHER_PASSWORD`. Use the *session pooler* connection string.
4. Run:

```sh
npm run db:migrate   # tables, access rules and the private recordings bucket
npm run db:seed      # one teacher and the demonstration data, only if there is no teacher yet
```

Supabase's own email service sends only a few messages an hour. Set up SMTP before real teachers depend on password resets.

## Host

| Setting | Value |
|---|---|
| Build | `npm ci --include=dev && npm run build` |
| Start | `npm start` |
| Health check | `/api/v1/health` |
| Node | 22.18 or later |

Enter the settings in the host's own secret store, not in a file. The server does not start if a setting is wrong or a migration is waiting.

Run **one** instance. Sign-in lockouts and request limits are kept in memory, so each extra instance would count separately.

To host the portal elsewhere, forward `/api/*` to this service. The cookie works only when both share one address.

## Student Portal

1. In `echoshala-student-portal`, run `npm ci && npm run build`. The `echoshala-teacher-portal` folder must be beside it.
2. Serve `dist` from any static host over **https**. The microphone and offline use need it.
3. Send unknown addresses to `index.html`, and forward `/api/*` to the server above. The cookie works only when both share one address.
4. For each student, press **New PIN** in the Teacher Portal.

Request limits count by visitor address. Behind a second proxy the server may see one address for everybody, so check this before a whole class signs in.

## Before a school uses it

- Review privacy law and parental consent, and decide how long to keep records.
- Check chapters and topics against the textbook, and replace the demonstration data.
- Have Hindi and Marathi text checked by fluent speakers.
- Set up database backups. The free Supabase plan pauses unused projects.
