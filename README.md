# Stat — Next.js + Supabase

Приложение для ведения статистики домашних игр после полной миграции с SQLite на Supabase Postgres.

## Стек

- Next.js 16 (App Router)
- TypeScript
- Supabase (Postgres + REST)
- Tailwind CSS

## Что изменилось

- Удалён legacy слой `better-sqlite3` + локальная `dev.db` как runtime storage.
- Все route handlers работают только через Supabase.
- Логика агрегаций вынесена в SQL views (`player_stats`, `session_player_bankroll`, `player_money_leaderboard`, `current_best_combo`).
- Бизнес-логика доступа к данным вынесена в `lib/data/*`.

## ENV

Создайте `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

## Запуск

```bash
npm install
npm run dev
```

## Схема БД

- Миграция схемы: `supabase/001_initial_schema.sql`
- One-time импорт SQLite → Supabase: `scripts/migrate_sqlite_to_supabase.py`

```bash
python3 scripts/migrate_sqlite_to_supabase.py
```

Дополнительно:

- `SQLITE_PATH` — путь к legacy sqlite файлу (по умолчанию `./dev.db`)
- `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY` — для REST-записи

## Структура

- `app/api/*` — тонкие route handlers
- `lib/data/*` — data access layer
- `lib/supabase/server.ts` — единая точка инициализации клиента
- `supabase/*.sql` — DDL + views
- `scripts/*` — служебная миграция legacy данных
