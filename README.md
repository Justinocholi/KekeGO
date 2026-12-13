# Kekego Monorepo

> On-demand commercial tricycle (Keke Napep) hailing, charter, and delivery platform for the Nigerian market, starting in Nasarawa State.

## Deploy the React web app on Vercel

Use one Vercel project for the rider page, driver dashboard and booking API. Import the repository with the **Next.js** preset, Node 24, and the repository root (`.`) as Root Directory. Clear dashboard overrides for install, build and output so Vercel uses `vercel.json`. The web build runs `pnpm run build:web`, compiles the shared packages and emits `apps/admin/.next`. The full monorepo build additionally requires Prisma generation for the independent API.

For bookings, create a Turso database and add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` as server-side Vercel environment variables. Configure `KEKE_DRIVERS` as described below. Use separate databases for preview and production and redeploy after changing variables. The first request creates the trip tables. Existing local rides stay in the local SQLite file unless migrated separately.

Verify the home page and `/driver`. A JSON POST to `/api/trips` with body `{"action":"refresh"}` should return HTTP 200 with history and offers. A 503 indicates missing or unavailable trip storage. The separate operations dashboard also requires `NEXT_PUBLIC_API_URL` pointing to the deployed Fastify service.

## Web booking pilot

Use Node 24 and pnpm 10.33.0. From the repository root run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The Next.js app serves booking at `/`, dispatch at `/driver`, and the shared trip endpoint at `/api/trips`. Its cash booking flow runs independently of the Fastify and Prisma services. Use a single instance and persist the writable SQLite directory (`apps/admin/.keke-data` by default, `KEKE_DATA_DIR` to override, or mount a writable volume at `/data` in the admin container). Protect it as it contains phone numbers and trip records.

Set server-only `KEKE_DRIVERS` in `apps/admin/.env.local` or the host environment to a JSON array of approved drivers. Each object needs string fields `name`, `phone`, `plate`, `zone` and `code`. Use a unique plate and a unique random access code per driver generated with `openssl rand -hex 24`. Share each code privately. Restart after changing the roster. The plate identifies the driver's trip history. An empty roster leaves requests unmatched.

For a trial use separate browser profiles. Sign in at `/driver` and go online. In the rider profile choose the driver's zone, two stops and a phone number. Request the ride, accept it as the driver and mark arrival. Read the PIN from the rider screen to start the trip. Confirm cash collection at the destination. The rider's history is tied to that browser's cookie.

The eight proposed zones, stops and provisional ₦700 flat fare are in `apps/admin/src/lib/trips.ts`. Confirm local permissions, stops and pricing before taking public bookings. The pilot uses manual trip status updates and cash, with no GPS tracking or payment processing.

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
