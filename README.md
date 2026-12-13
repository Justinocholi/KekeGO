# Kekego Monorepo

> On-demand commercial tricycle (Keke Napep) hailing, charter, and delivery platform for the Nigerian market, starting in Nasarawa State.

## Deploy the React web app on Vercel

Use one Vercel project for the rider page, driver dashboard and booking API. Import the repository with the **Next.js** preset, Node 24, and the repository root (`.`) as Root Directory. Clear dashboard overrides for install, build and output so Vercel uses `vercel.json`. The web build runs `pnpm run build:web`, compiles the shared packages and emits `apps/admin/.next`. The full monorepo build additionally requires Prisma generation for the independent API.

### Supabase booking setup

1. Apply [the complete booking migration](supabase/migrations/20261213000100_kekego.sql) once. In a trusted Node 24 terminal with the two public variables below and a temporary Supabase personal access token in `SUPABASE_ACCESS_TOKEN`, run `node scripts/setup-supabase.mjs` from the repository root. It sends the entire file in one request and verifies access controls. Revoke the temporary token afterwards. Alternatively, open a blank Supabase SQL Editor query, paste the whole file, then select all text from `begin;` through `commit;` before clicking Run. It creates the KekeGO tables, row-level security and the authenticated dispatch function. Existing SQLite or Turso records require a separate migration.
2. Enable email and password under Supabase Authentication. Set the Site URL to the deployed HTTPS origin and allow the rider and driver confirmation redirects at `/`, `/passenger` and `/driver`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel before building, then redeploy. For local development use `apps/admin/.env.local`. The signed session identifies each user. No privileged key is needed. Use separate databases for tests and production.
4. Register the dispatcher at `/driver`. Promote only a trusted account using its UUID from Supabase Authentication in the SQL Editor. Replace the placeholder below and verify exactly one row was updated.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"kekego_admin":true}'::jsonb
where id = 'YOUR-DISPATCHER-UUID'::uuid;
```

Sign out and back in to refresh the administrator claim. Open **Review drivers** on `/driver` to approve or reject applications. A dispatcher cannot approve their own application. Riders choose stops at `/` and sign in to confirm. Drivers see their cash earnings in **My trips**. The booking pages refresh every 3.5 seconds. Keep the zone list and flat fare in the migration in sync with `apps/admin/src/lib/trips.ts` when changing prices or stops.

When both Supabase variables are absent, existing installations can still use local SQLite or the legacy `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` and `KEKE_DRIVERS` settings. The independent operations dashboard uses `NEXT_PUBLIC_API_URL` for Fastify.

## Local pilot without Supabase

Use Node 24 and pnpm 10.33.0. From the repository root run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The Next.js app serves booking at `/`, dispatch at `/driver`, and the shared trip endpoint at `/api/trips`. Its cash booking flow runs independently of the Fastify and Prisma services. Use a single instance and persist the writable SQLite directory (`apps/admin/.keke-data` by default, `KEKE_DATA_DIR` to override, or mount a writable volume at `/data` in the admin container). Protect it as it contains phone numbers and trip records.

Set server-only `KEKE_DRIVERS` in `apps/admin/.env.local` or the host environment to a JSON array of approved drivers. Each object needs string fields `name`, `phone`, `plate`, `zone` and `code`. Use a unique plate and a unique random access code per driver generated with `openssl rand -hex 24`. Share each code privately. Restart after changing the roster. The plate identifies the driver's trip history. An empty roster leaves requests unmatched.

For a trial use separate browser profiles. Sign in at `/driver` and go online. In the rider profile choose the driver's zone, two stops and a phone number. Request the ride, accept it as the driver and mark arrival. Read the PIN from the rider screen to start the trip. Confirm cash collection at the destination. The rider's history is tied to that browser's cookie.

### Karu booking

Karu (Nasarawa) and Karu FCT (Abuja) have separate driver queues. Existing Karu registrations stay in Nasarawa. Reapply the full Supabase setup SQL, including the updated dispatch function, before deploying these stops.

On HTTPS, **Find nearest pickup** uses the browser Geolocation API once. Riders confirm a suggested stop within 3 km. Only approximate landmark coordinates go to the free [OSRM demo routing service](https://github.com/Project-OSRM/osrm-backend/blob/master/docs/http.md#route-service) from the browser. Driving times exclude traffic and driver arrival. An unavailable route never blocks booking. Validate the approximate landmark centres in `apps/admin/app/Karu.tsx` locally and provision a dedicated router before scaling beyond pilot traffic. Directions links open a landmark search in Google Maps.

The nine proposed zones, stops and provisional ₦700 flat fare are in `apps/admin/src/lib/trips.ts`. Confirm local permissions, stops and pricing before taking public bookings. The pilot uses manual trip status updates and cash, with no continuous tracking or payment processing.

## Monorepo Architecture

```text
kekego/
├── apps/
│   ├── api/            # Fastify + TypeScript backend modular monolith (REST + Socket.IO)
│   ├── admin/          # Next.js 14 back-office administration portal
│   ├── passenger/      # React Native / Expo passenger mobile & PWA application
│   └── driver/         # React Native / Expo driver partner mobile & PWA cockpit
│
├── packages/
│   ├── shared/         # Shared domain models, brand design tokens, enums, DTOs
│   ├── validation/     # Shared Zod validation schemas
│   ├── database/       # Prisma schema, migrations, PostGIS client utilities
│   └── config/         # Shared TypeScript, ESLint, and Prettier configurations
│
├── infrastructure/     # Deployment configurations & geofence spatial definitions
├── docs/               # System design specifications & ADRs
└── package.json        # Root pnpm workspaces configuration
```

## Optional Fastify API setup

### Prerequisites
- Node.js >= 20 (v22.14.0 recommended)
- pnpm >= 9 (v10.33.0 recommended)
- PostgreSQL with PostGIS (for Phase 2+)
- Redis (for Phase 8+)

### Setup
```bash
# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env

# Typecheck all packages and apps
pnpm typecheck

# Lint all packages and apps
pnpm lint

# Start API in development mode
pnpm --filter @kekego/api dev
```

## Available Scripts
- `pnpm dev`: Starts the web app with its booking API.
- `pnpm build` and `pnpm start`: Build and serve the web app.
- `pnpm build:all`: Builds the shared libraries, database package, Fastify API and web app.
- `pnpm lint`: Lints all code in the workspace.
- `pnpm typecheck`: Runs strict TypeScript type-checking across all packages.
- `pnpm test`: Runs test suites.
