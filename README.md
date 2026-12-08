# Secret Santa

Draw names with friends, share wishlists from Shopee and Lazada, and count down to opening day.

Next.js 16 · Postgres + Prisma · Better Auth (Google and magic link) · SeaweedFS for images.

## Run it locally

Requirements: Node 22+, pnpm, Docker.

```bash
pnpm install
pnpm dev
```

`pnpm dev` creates `.env`, starts Postgres (port 5440) and SeaweedFS (port 8333) in Docker, applies migrations, and starts the app at http://localhost:3000.

No keys are needed locally:

| Variable | When blank |
| --- | --- |
| `RESEND_API_KEY` | Emails, including sign-in links, are printed to the server console |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | The Google button is hidden |
| `BRAVE_API_KEY` | Shopping search returns sample results |

Add real values to `.env` to switch each one on.

Search covers Shopee and Lazada in the Philippines through the Brave Search API. Brave is a web index, so a price is whatever the listing showed when it was last crawled, and some results have none. Sale prices and vouchers are not available this way, so the price shown is often higher than what the buyer pays; the search sheet says so. Each uncached search is two paid Brave requests (one across both marketplaces, one for Lazada listings only) and runs only when it is submitted; results are kept in Postgres for a day (`SEARCH_CACHE_TTL_SECONDS`), so a repeat search by anyone is free.

`pnpm search:coverage` runs ten sample searches against Brave (ten paid requests) and prints, per marketplace, how many listings came back and how many had a picture and a price.

### Demo data

`pnpm db:seed` creates five demo users (`sean`, `bea.santos`, `migo`, `trish_r`, `paolo`) and groups in every state: `demo-gathering` (waiting on invites), `demo-reveal` (names drawn, reveal not watched) and `demo-drawn`. It is safe to run again to reset them.

In development only, `http://localhost:3000/api/dev/sign-in?as=sean` signs you in as a demo user without an email. The route returns 404 in production.

Other commands:

| Command | What it does |
| --- | --- |
| `pnpm test` | Unit and integration tests (uses the `exg_test` database) |
| `pnpm typecheck` / `pnpm lint` | Static checks |
| `pnpm db:seed` | Demo users and groups for local use |
| `pnpm db:migrate` | Create a migration after editing `prisma/schema.prisma` |
| `pnpm services:down` | Stop the Docker services |

## Deploy on Coolify

1. Create a Postgres database in Coolify and copy its connection URL. To use the internal URL, the app must share the database's network: after step 2, turn on **Advanced > Connect to Predefined Network**. Otherwise make the database public and use its public URL.
2. Add a new resource from this repository with the **Docker Compose** build pack and set the compose file to `docker-compose.coolify.yml`.
3. Set the environment variables: `DATABASE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `BRAVE_API_KEY`, and optionally `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
4. Assign a domain to the `app` service and deploy.

Coolify generates the auth secret and the storage credentials. SeaweedFS runs alongside the app on an internal network with its own volume; images are served through the app, so it needs no domain. Migrations run each time the container starts.

For Google sign-in, add `https://<your-domain>/api/auth/callback/google` as an authorised redirect URI in Google Cloud.

## Layout

| Path | Contents |
| --- | --- |
| `src/app` | Screens and API routes |
| `src/features/<feature>` | Contract types, queries, server actions, services and tests |
| `src/components` | Shared UI |
| `src/illustrations` | SVG illustrations and icons |
| `src/lib` | Auth, database, storage, email and search clients |
| `prisma` | Schema, migrations, seed |
| `docs` | Product plan, design brief and tokens, artwork list |
