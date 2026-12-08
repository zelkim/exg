# Secret Santa app (exg) — implementation plan

## Context

`/Users/sean/projects/exg` is an empty git repo (origin `zelkim/exg`, nothing committed). Build a Secret Santa web app from scratch: people sign in, form groups by email invite, keep one app-wide wishlist sourced from Shopee and Lazada PH, and get an automatic, animated name draw the moment the last invitee accepts. It must run locally with one command and deploy on Coolify with only a `DATABASE_URL` plus third-party keys to supply.

Decisions confirmed with you:

- **Draw is fully automatic**: fires when a group has zero pending invites and at least 3 members. No lock step.
- **Stragglers**: invitees can decline; organizer can revoke or resend. Declined/revoked stop blocking the draw. Membership freezes after the draw.
- **Extras in v1**: group budget, manual wishlist items, email notifications. **No shareable invite link** (email invites only).
- **Team**: this session (Fable 5.2) is lead engineer; three Opus 5.5 workers run in parallel in the same checkout.

## Stack

- Next.js 16 (App Router, TypeScript, standalone output), React 19, Tailwind v4, pnpm
- Postgres 17 + Prisma 7
- Better Auth: Google OAuth + magic link (Resend), Prisma adapter
- SeaweedFS (S3 API) via `@aws-sdk/client-s3`; `sharp` for avatar resizing
- Brave Search API restricted to shopee.ph and lazada.com.ph (replaced SerpApi, then Serper, after the plan was approved)
- Motion (`motion/react`) for springs and the reveal; `dnd-kit` for keyboard-accessible wishlist reordering
- Zod for validation; Vitest for TDD (unit + integration against a dockerised test database)

## One-command setup

**Local** — `pnpm dev` does everything:

1. `scripts/ensure-env.mjs` creates `.env` from `.env.example` if missing and generates `BETTER_AUTH_SECRET`.
2. `docker compose up -d --wait` starts Postgres (host port **5440**; 5432–5437 are used by your other projects) and SeaweedFS (S3 on 8333) with fixed dev credentials.
3. `prisma migrate deploy`, then `next dev`.

No keys are needed to run locally:

| Missing key | Dev behaviour |
| --- | --- |
| `RESEND_API_KEY` | Emails (magic links, invites) are printed to the server console |
| `GOOGLE_CLIENT_ID/SECRET` | Google button hidden; magic link still works |
| `BRAVE_API_KEY` | Search returns labelled sample results from a fixture |

The S3 bucket is created on first use by the app, so there is no init step.

**Coolify** — `docker-compose.coolify.yml` with two services, `app` (multi-stage `Dockerfile`) and `seaweedfs` (persistent volume, internal network only):

- S3 credentials, `BETTER_AUTH_SECRET` and the app URL come from Coolify's generated `SERVICE_*` variables, so nothing to type.
- Images are streamed through the app at `/api/images/[...key]`, so SeaweedFS needs no public domain.
- The app container runs `prisma migrate deploy` on boot.
- You supply: `DATABASE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BRAVE_API_KEY`.

## Data model (backend owns the final schema)

- **User / Session / Account / Verification** — Better Auth tables; User adds `username` (unique), `avatarKey`, `onboardedAt`.
- **Group** — name, ownerId, `eventDate?`, `budgetAmount?` (PHP), `status` (`GATHERING` | `DRAWN`), `drawnAt?`.
- **Membership** — groupId, userId, role, `revealSeenAt?` (drives the first-open reveal). Unique per group/user.
- **Invitation** — groupId, email, token, `status` (`PENDING` | `ACCEPTED` | `DECLINED` | `REVOKED`), userId once accepted. Unique per group/email.
- **Assignment** — groupId, giverId, receiverId. Unique on (group, giver) and (group, receiver).
- **WishlistItem** — userId (app-wide, not per group), title, url, price, `imageKey`, `source` (`SERP` | `MANUAL`), merchant, note, `position`.
- **EmailLog** — unique (type, groupId, userId) so notifications are sent once.

## Core behaviour

- **Event-based draw**: `maybeDraw(groupId)` runs inside the same transaction as every event that can clear the last pending invite (accept, decline, revoke). It locks the group row, checks `GATHERING`, zero `PENDING`, 3+ members, then assigns with Sattolo's algorithm using `crypto.randomInt` (one cycle, so nobody draws themselves), sets `DRAWN`, and queues "come see who you got" emails after commit. The lock makes a double draw impossible.
- **Privacy**: a giver can read only their own receiver. No endpoint returns the full assignment list, and nobody can see who drew them. On and after the event day, the organizer can run presentation mode, which reveals pairs one at a time to the group's members. A wishlist is visible to its owner and to the person who drew them.
- **Invites**: the emailed token is the capability; whoever signs in and opens it joins, even if their sign-in email differs. Creating invites on a `DRAWN` group is rejected.
- **Wishlist images**: the product thumbnail is copied into S3 when an item is added, so wishlists don't break when Google's thumbnail URLs expire.
- **Reminders**: an hourly in-process check (`instrumentation.ts`) emails members 3 days before `eventDate`; `EmailLog` keeps it idempotent. The date has no other effect.
- **Onboarding**: first sign-in routes to username + display picture before anything else.

## Screens (one centred column, max ~480px)

Bottom tab bar: **Groups · Wishlist · Profile**.

| Route | What it shows |
| --- | --- |
| `/sign-in` | Google, magic link, check-your-email state |
| `/onboarding` | Username, display picture |
| `/` | Your groups (status, countdown), invitations waiting for you, Create group |
| `/groups/new` | Name, optional date, optional budget, invitee emails (all entered up front, with a note that the draw is automatic) |
| `/groups/[id]` gathering | Who has joined, who we're waiting on by name, "Set up your wishlist" prompt; organizer can add, resend, revoke |
| `/groups/[id]` first open after draw | The reveal: animated build-up, then recipient name, picture and wishlist |
| `/groups/[id]` afterwards | Recipient card and wishlist, countdown, budget, members |
| `/invite/[token]` | Accept or decline |
| `/wishlist` | Ordered list with drag reorder, Shopee and Lazada search sheet, manual add, edit, delete |
| `/profile` | Username, picture, sign out |

## Design direction

- The `apple-design` skill is the baseline: its always-load references (`accessibility.md`, `layout.md`, `typography.md`, `color.md`) plus `tab-bars.md`, `sheets.md`, `motion.md`, `buttons.md`, `lists-and-tables.md`, `loading.md`, `onboarding.md`, `dark-mode.md`, `branding.md`. As a web app it takes the principles and foundations, not native-only conventions.
- UI first: system font for navigation and controls, 44pt targets, 4.5:1 text contrast, light and dark following the system with no in-app toggle, spring motion with a reduced-motion fallback.
- Christmas lives in the content layer only: one editorial display face for moments, a small palette drawn from gift-wrap materials (evergreen, cranberry, paper, foil), and spot illustrations on sign-in, empty states, the waiting screen and the reveal.
- Signature element: the **gift tag**. The reveal unties a ribbon and flips a tag to show the recipient's name; the same tag shape recurs quietly on group cards.
- The UI designer writes the token table (colours with contrast figures, type scale) to `docs/design/tokens.md` before building screens.

## Team and ownership

All four work in this checkout; each writes only inside its own folders.

| Role | Model | Owns |
| --- | --- | --- |
| Lead engineer (this session) | Fable 5.2 | Scaffold, Docker/Coolify files, env script, `src/features/*/contract.ts`, `docs/`, integration and verification |
| Backend | Opus 5.5 | `prisma/`, `src/lib/` (auth, db, s3, email, serp), `src/features/*/{service,actions,queries,schema}.ts` + tests, `src/app/api/`, `src/emails/` |
| UI designer 1 | Opus 5.5 | `src/app/` (except `api/`), `src/components/`, global styles, `docs/design/` |
| Designer 2 (illustrator) | Opus 5.5 | `src/illustrations/`, `public/` icons and favicon |

How they stay unblocked:

- **Contracts first.** Before launching anyone, the lead writes typed DTOs and function signatures per feature (`auth`, `profile`, `groups`, `invitations`, `draw`, `wishlist`, `shopping`, `storage`, `notifications`), with stub bodies returning fixture data. The UI imports those paths from minute one; backend replaces the stub bodies test-first. No switch-over step.
- **Illustrations.** UI designer 1 uses `<Illustration name="…"/>`, which renders a sized placeholder until that name exists in `src/illustrations/index.ts`. Designer 2 adds finished SVG components to that registry and they appear without anyone editing a screen. Requests and status live in `docs/illustrations/requests.md`; the two designers message each other directly for briefs and hand-offs.
- **Backend method**: TDD, feature by feature in this order: auth + onboarding, groups, invitations, draw, wishlist + shopping, storage, notifications.

## Sequence

1. **Lead, alone (short)**: scaffold Next.js into the repo, add dependencies, `docker-compose.yml`, `.env.example`, `ensure-env` script, Vitest config, feature contracts with fixtures, `<Illustration>` placeholder and empty registry, design brief and illustration request file. Confirm `pnpm dev` boots.
2. **Three workers in parallel**: backend, UI designer 1, designer 2, each briefed with this plan, the contracts and their folders.
3. **Lead, integration**: remove leftover fixtures, add `Dockerfile` and `docker-compose.coolify.yml`, fix seams, run verification.

Nothing is committed or pushed unless you ask.

## Verification

- `pnpm test`: unit tests for the draw (no self-assignment, one receiver each, across many random runs and sizes 3–50) and integration tests for invite accept/decline/revoke triggering exactly one draw, including two simultaneous accepts.
- `pnpm typecheck`, `pnpm lint`, `pnpm build`.
- Drive the real app in the browser pane with three test users (magic links read from the dev server log): create a group, invite two, confirm the waiting screen names who is pending, accept both, confirm the draw fires on the last accept, watch the reveal once and confirm it doesn't replay, check that each user sees only their own recipient.
- Wishlist: search (fixture, and live if you add `BRAVE_API_KEY`), add, manual add, reorder by drag and by keyboard, confirm the giver sees the new order.
- Avatar upload round-trips through SeaweedFS and renders via `/api/images/…`.
- Light and dark, 375px and desktop widths, reduced motion, keyboard-only pass.
- `docker compose -f docker-compose.coolify.yml build` succeeds and the app container boots against the local Postgres.

Not verifiable here without your keys: real Google sign-in, real Resend delivery, live Brave results, and the actual Coolify deploy.
