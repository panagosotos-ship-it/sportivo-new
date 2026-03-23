# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health` (full path: `/api/health`)
- Depends on: `@workspace/db`, `@workspace/api-zod`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.

## Match Recording & Stats System

### Database tables (lib/db/src/schema/matches.ts)
- `matches` — core match record (sport, venue, court, booking/game link, score, status)
- `match_participants` — who played and which team (TEAM_A / TEAM_B / NONE)
- `player_stats` — per-user per-sport aggregates (gamesPlayed, wins, losses, draws, ELO rating, sportsmanship)
- `player_ratings` — post-match sportsmanship ratings (1–5) with optional feedback tags
- `match_reports` — bad behavior / no-show reports (reporter, reported, reason, status)

### API routes (artifacts/api-server/src/routes/matches.ts)
- `GET /matches` — authenticated user's match history
- `POST /matches/from-booking/:id` — create match record from a booking (idempotent)
- `POST /matches/from-game/:id` — create match record from an open game (organizer only)
- `GET /matches/:id` — match detail with participants
- `PATCH /matches/:id/result` — submit final score + team assignments → auto-updates stats
- `POST /matches/:id/rate` — sportsmanship ratings for other participants
- `POST /matches/:id/report` — report a player
- `GET /matches/stats/me` — current user's stats per sport
- `GET /matches/stats/:userId` — any user's stats per sport

### Stats logic
- When a match result is submitted: per-participant rows in player_stats are upserted
- Winner team: +20 ELO, +1 win | Loser team: -20 ELO, +1 loss | Draw: no ELO change, +1 draw
- Win rate = (wins / gamesPlayed) × 100 (computed at query time)
- Sportsmanship score = average of all ratings received, updated after each rating submission

### Mobile screens
- `app/match/[id].tsx` — match detail (score, teams, actions)
- `app/match/[id]/submit-result.tsx` — enter score + assign teams by tapping players
- `app/match/[id]/rate-players.tsx` — star ratings + feedback tag chips
- `app/match/history.tsx` — filterable match history list
- `app/match/new.tsx` — redirect stub that calls from-booking/from-game and navigates to detail
- Profile screen — stats bar in header + per-sport ELO table + "Ιστορικό Αγώνων" menu item
- Booking detail — "Αρχείο Αγώνα" button appears after game time has passed

## Gamification System

### Database additions (lib/db/src/schema/gamification.ts)
- `points_events` — audit log of point awards (userId, event type, points, metadata)
- `referrals` — referral tracking (referrerId, referredId, completedAt)
- `teams` — player-created teams (name, sport, maxMembers, createdBy)
- `team_members` — team membership (teamId, userId, role: LEADER/MEMBER)
- `users.points` (int) + `users.referralCode` (text unique) columns added

### Points constants (artifacts/api-server/src/helpers/points.ts)
| Event | Points |
|---|---|
| GAME_PLAYED | 20 |
| GAME_WON | 50 |
| GAME_DRAW | 10 |
| OPEN_GAME_JOINED | 10 |
| OPEN_GAME_FILLED | 50 |
| REFERRAL_COMPLETED | 100 |
| FIRST_BOOKING | 30 |
| SPORTSMANSHIP_BONUS | 15 |

### Tiers
| Tier | Min Points |
|---|---|
| Bronze 🥉 | 0 |
| Silver 🥈 | 200 |
| Gold 🥇 | 600 |
| Elite 💎 | 1500 |

### New API routes
- `GET /leaderboard` — ranked player list (optional `?sport=` filter) with tier/points/isMe flags
- `GET /teams` — list teams; `POST /teams` — create team
- `POST /teams/:id/join` / `POST /teams/:id/leave` — team membership
- `GET /referrals/my-code` — fetch own referral code; `POST /referrals/apply` — apply a code
- `POST /games/check-cancellations` — auto-cancel OPEN games with <minPlayers & <2h to start

### Stats API change
`GET /matches/stats/me` now returns `{ points, tier, tierColor, tierEmoji, referralCode, sportStats[] }` (was a plain array before)

### Games API urgency fields
Each game now returns: `spotsLeft`, `spotsUntilMin`, `isFull`, `hoursUntilStart`, `hoursUntilCutoff`, `isPastCutoff`, `willAutoCancel`

### Mobile gamification screens
- Profile screen — tier badge + points bar + leaderboard shortcut + referral code share card
- `app/leaderboard.tsx` — ranked leaderboard with podium (top 3) + sport filter tabs
- `GameCard.tsx` — urgency badges (filling fast / auto-cancel risk / starts soon)

## Sportivo Mobile App Features

### Map (Mapbox)
- `artifacts/mobile/components/map/VenueMapView.web.tsx` — interactive Mapbox map (web only)
- `artifacts/mobile/components/map/VenueMapView.tsx` — native fallback (list view)
- Token: `MAPBOX_PUBLIC_KEY` secret → forwarded as `EXPO_PUBLIC_MAPBOX_TOKEN` via dev script
- Venue markers (🏟 green circle), open game markers (⚽ lime square)
- Clicking a marker shows a preview popup card
- Map only shows venues/games matching active sport filter
- Location button centers map on user's GPS position

### Share
- `artifacts/mobile/hooks/useShare.ts` — wraps React Native `Share` API + web `navigator.share` + clipboard fallback
- Share buttons on: VenueCard, GameCard, venue detail overlay, game detail header

### Favorites
- Heart button on VenueCard in search list (requires auth)
- Heart button in venue detail header overlay
- Heart button in map venue preview popup
- Backend: `POST/DELETE /api/favorites/:venueId`

### Location
- `artifacts/mobile/hooks/useLocation.ts` — wraps `expo-location`
- Crosshair button in search header → requests permission → centers map on GPS

### Data
- 10 venues total in DB (6 fictional + 4 real Athens venues)
- **Real Athens venues added** (script: `scripts/src/seed-real-venues.ts`):
  - **Telekom Center Athens** — Sports Hall, real website images from `telekomcenterathens.gr`, BASKETBALL, `38.0344, 23.7811`
  - **Campeon Football Club** — FOOTBALL_5X5 + 7x7, Gerakas, `38.0369992, 23.8094246`
  - **Football Club 55** — FOOTBALL_5X5 + 7x7, Vrilissia, `38.0422358, 23.823755`
  - **Padel Place Marousi** — 6 WPT PADEL courts (3 indoor), phone: 698 598 5000, `38.0422308, 23.8229283`
- Venues API (`GET /api/venues`) returns `latitude`, `longitude`
- Games API (`GET /api/games`) returns `latitude`, `longitude` (from venue)
