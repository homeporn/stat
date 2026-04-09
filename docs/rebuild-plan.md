# Rebuild audit and plan

## Current-state audit (legacy)

### Problems discovered

1. Runtime storage coupled to local SQLite file (`./dev.db` or `/data/dev.db`) with schema bootstrapping in app process.
2. Data logic duplicated across many route handlers with hand-written SQL in each endpoint.
3. Stats computed ad-hoc per request, including N+1 queries in `/api/stats` and `/api/games-stats`.
4. Achievement state (`hasBestCombo`) mixed into `players` table instead of event/domain model.
5. No explicit migration artifacts for schema evolution.
6. UI pages depend on endpoint response shapes coupled to SQLite implementation details.

### What was reusable

- Existing domain entities: players, sessions, participants, buy-ins, cash-outs.
- Existing UI flows and routes (players, sessions, stats, games-stats).
- Existing authentication middleware and routes (kept as-is for now).

### What was removed / replaced

- `lib/db.ts` (SQLite runtime, schema bootstrap, ID generation).
- API test route (`app/api/test/route.ts`).
- All direct SQL in app route handlers replaced by centralized data-access modules.

## Target architecture

- `app/*` — UI and route handlers only.
- `lib/data/*` — data-access services (single point for table/view operations).
- `lib/supabase/server.ts` — Supabase REST client wrapper.
- `supabase/001_initial_schema.sql` — canonical schema + views.
- `scripts/migrate_sqlite_to_supabase.py` — one-time legacy import.

## Data model (Supabase/Postgres)

Core tables:

- `players`
- `sessions`
- `session_players`
- `buy_ins`
- `cash_outs`
- `achievement_events`

Derived views:

- `player_stats` (player aggregates + per-session JSON)
- `session_player_bankroll` (bankroll per player per session)
- `player_money_leaderboard` (top buy-ins/cash-outs/profit)
- `current_best_combo` (active best combo holder)

## Migration strategy (SQLite -> Supabase)

1. Apply `supabase/001_initial_schema.sql` to target project.
2. Stop writes to old app (maintenance window).
3. Run `scripts/migrate_sqlite_to_supabase.py` with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, optional `SQLITE_PATH`.
4. Validate record counts and critical aggregates (`player_stats`, `session_player_bankroll`).
5. Switch app env to Supabase and deploy.
6. Keep SQLite snapshot as rollback artifact for limited time.

## API strategy

Kept existing public endpoint URLs to reduce frontend churn, but internals rewritten to use centralized data layer.

- `/api/players*`
- `/api/sessions*`
- `/api/stats`
- `/api/games-stats`
- `/api/achievements*`

No route-level raw SQL remains.

## Post-rebuild follow-ups

1. Introduce typed generated DB types from Supabase if CI allows tooling.
2. Replace hardcoded auth with Supabase Auth or separate secure auth provider.
3. Add pagination and filtering for large datasets.
4. Add integration tests against disposable Supabase instance.
