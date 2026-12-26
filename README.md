# Hayyak — حيّــاك

Animated invitations with RSVP, attendance by code or QR, and certificates. Arabic, right to left.

- **Workspace** (`/app`): invitations, guest lists, sending, reminders, attendance, certificates, reports, credit, team.
- **Studio** (its own address, `STUDIO_URL`): the Hayyak team's admin: analytics, prices and discounts, orders, credit, designs, requests, team, audit log.
- **Guest pages** (`/i/…`, `/a/…`, `/c/…`): the animated invitation, registration, check-in and certificate.

Live on Netlify (two projects from this repository: the site and the Studio) with Supabase Postgres and Gmail for email. There is no payment gateway, people pay by direct transfer: the buyer picks one of the team's WhatsApp numbers (`SALES_WHATSAPP` in `src/lib/constants.ts`), which places the order and opens the chat with it. The team is emailed too, and adds the credit in the Studio when the money arrives. An order that a discount code makes free is credited at once.

## Run it on your computer

Node 22 or newer. No database to install: development uses an embedded Postgres in `.data/`.

```bash
npm install
cp .env.example .env.local
npm run seed:admin -- you@example.com "Your name"
npm run dev            # http://localhost:3000 and http://localhost:3000/studio
```

Emails, sign-in codes included, are printed in the terminal. Stop the dev server before a seed command: the embedded database has one user at a time.

## Put it online

[docs/DEPLOY.md](docs/DEPLOY.md): Netlify and Supabase, step by step, with a troubleshooting table at the end.

## How guests reach an invitation

| Invitation | How a guest opens it |
|---|---|
| Private | the personal link the organiser sends (`/i/<slug>/<token>`), as often as they like |
| Public | the shared link (`/i/<slug>`): name and email once. After that the same phone goes straight to their invitation, the same email opens it on any phone (also when registration is closed or full), and a signed-in guest goes straight to it. "مو أنت؟" under the invitation lets someone else register on the same phone |

Each registration is charged and emailed once, however many times the email is entered. Email addresses are cleaned before they are saved (Arabic digits, hidden direction marks) and misspelt domains such as `gmail.con` are refused with a suggestion: `src/lib/email.ts`.

## How it is built

| Part | What it uses |
|---|---|
| Web and API | Next.js (App Router) |
| Database | PostgreSQL through Drizzle; migrations in `drizzle/`, applied during the Netlify build |
| Email | a queue (`outbox` table) sent after each request and by the half-hourly timer; Gmail SMTP, Resend or Brevo |
| Files | images are re-encoded and kept in Postgres |
| Scheduled work | `netlify/functions/tick.mjs` calls `/api/cron/tick` every 30 minutes |

```
src/app/              routes (thin: they load data and pick a screen)
src/screens/          one file per screen: state and behaviour
src/views/            markup of each screen, converted from the design
src/ui/               shared browser code: API client, capture, pattern engine
src/lib/              code shared by browser and server: dates, email rules, Excel
src/server/api/       router and the full list of API routes (routes.ts)
src/server/services/  business rules: invitations, guests, credit, attendance, studio…
src/server/lib/       sessions, crypto, email queue, rate limits
src/server/db/        schema
scripts/              migrate, setup, first admin, demo data, secret check
tests/e2e.mjs         plays the product through the API, then attacks it
```

## When something breaks

| Where | What it tells you |
|---|---|
| Netlify → project → **Logs → Functions** | server errors: lines start with `[api]`, `[mail]` or `[scheduler]` |
| Studio → **التحليلات** → **مشاكل على أجهزة الزوار** | pages that failed or crashed on visitors' phones |
| Supabase → `outbox` table | every email: `queued`, `sending`, `sent`, or `failed` with the reason in `error` |
| The sending Gmail inbox | "address not found" bounces: the mail server accepted the message, the address does not exist |

## Accounts and levels

| Where | Level | Can do |
|---|---|---|
| Workspace | owner | everything, including credit, team and settings |
| Workspace | manager | create and send invitations, guests, attendance, certificates |
| Workspace | viewer | look only |
| Studio | founder | everything, including prices, discounts, trial workspaces and the team |
| Studio | support | analytics, orders, requests, sends and customers |
| Studio | design | customisation requests, designs and patterns |

The exact permissions are in `src/server/lib/session.ts`.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | production build |
| `npm run typecheck` | TypeScript |
| `npm run test:e2e` | about 380 product and security checks against the build (run `build` first) |
| `npm run check:secrets` | looks for secrets in what git would publish; also runs on every commit |
| `npm run db:generate` | new migration after changing the schema |
| `npm run setup` | prepares a deployment: secrets, tables, first founder, email test |
| `npm run seed:admin -- email "Name"` | first Studio founder |
| `npm run studio:reset -- email` | clears a lost Studio authenticator |
| `npm run seed:demo` | a sample workspace on your computer |

Every push runs the same checks on GitHub (`.github/workflows/check.yml`), on the embedded database and on a real Postgres.

## Security

See [docs/SECURITY.md](docs/SECURITY.md). Never commit `.env` files: they are ignored, and the repository is public.

## Fonts

The design's Thmanyah typeface is not in this repository; founders upload it in the Studio. See [docs/FONTS.md](docs/FONTS.md).
