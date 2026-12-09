# mikoAMD Portal

Next.js profile and utility portal with BetaBotz AI, BetaBotz media downloader, optional user accounts, personal profiles, and customizable animated backgrounds.

## Environment variables

Add these in Vercel → Project → Settings → Environment Variables:

- `BETABOTZ_API_KEY`: API key from https://api.betabotz.eu.org. This is required for AI Center and Media Downloader. Keep it server-side.
- `BETABOTZ_BASE_URL`: Optional. Defaults to `https://api.betabotz.eu.org`.
- `DATABASE_URL`: PostgreSQL connection string from a managed database provider (for example Neon or Supabase). Required for persistent accounts and profile sync.
- `SESSION_SECRET`: Random secret with at least 32 characters. Required for secure login sessions.

If `DATABASE_URL` or `SESSION_SECRET` is missing, the website still works in Guest Mode. Login and registration remain disabled instead of pretending that LocalStorage is secure authentication.

When `DATABASE_URL` is present, the build runs `prisma db push` to apply the schema.

## BetaBotz integrations

- AI Center: `POST /api/search/openai-custom` with a system prompt and conversation messages.
- Media Downloader: `GET /api/download/allin?url=...` and normalizes the returned `result.medias` links.
- AI Image Generator: uses BetaBotz `openai-image` and keeps the key server-side.

Some BetaBotz API keys require IP whitelisting. If requests fail even with a valid key, check the API dashboard for the key's access policy and Vercel's outbound IP requirements.

## User features

- Guest mode does not require registration.
- Registration/login uses PostgreSQL, scrypt password hashes, and an HTTP-only signed session cookie.
- Each account has its own display name, username, avatar URL, bio, and appearance preferences.
- AI chat history and productivity notes/checklists are namespaced per account in the current browser. They are not cloud-synchronized yet.
- Background options: Aurora, Starfield, Neon Grid, Floating Orbs, Gradient Mesh, Clean, plus a custom HTTPS background image URL. Accent colors, motion, and theme can also be changed.

## Development

```bash
npm install
npm run dev
```

To enable account features locally, configure `DATABASE_URL` and `SESSION_SECRET` in `.env.local`.
