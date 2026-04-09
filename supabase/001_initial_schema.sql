create extension if not exists pgcrypto;

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nickname text,
  emoji text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  played_at timestamptz not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists session_players (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (session_id, player_id)
);

create table if not exists buy_ins (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create table if not exists cash_outs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create table if not exists achievement_events (
  id uuid primary key default gen_random_uuid(),
  achievement_key text not null,
  player_id uuid not null references players(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  revoked_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists achievement_events_one_best_combo_active
  on achievement_events (achievement_key)
  where achievement_key = 'best_combo' and is_active = true;

create view player_money_leaderboard as
select
  p.id as player_id,
  p.name as player_name,
  p.nickname as player_nickname,
  p.emoji as player_emoji,
  coalesce(sum(b.amount), 0)::numeric(12,2) as total_buy_ins,
  coalesce(sum(c.amount), 0)::numeric(12,2) as total_cash_outs,
  (coalesce(sum(c.amount), 0) - coalesce(sum(b.amount), 0))::numeric(12,2) as profit
from players p
left join buy_ins b on p.id = b.player_id
left join cash_outs c on p.id = c.player_id
group by p.id;

create view session_player_bankroll as
select
  sp.session_id,
  s.played_at,
  sp.player_id,
  p.name as player_name,
  p.nickname as player_nickname,
  coalesce(sum(b.amount), 0)::numeric(12,2) as buy_ins_total,
  coalesce(sum(c.amount), 0)::numeric(12,2) as cash_out_total,
  (coalesce(sum(c.amount), 0) - coalesce(sum(b.amount), 0))::numeric(12,2) as bankroll
from session_players sp
join sessions s on s.id = sp.session_id
join players p on p.id = sp.player_id
left join buy_ins b on b.session_id = sp.session_id and b.player_id = sp.player_id
left join cash_outs c on c.session_id = sp.session_id and c.player_id = sp.player_id
group by sp.session_id, s.played_at, sp.player_id, p.name, p.nickname;

create view current_best_combo as
select
  ae.player_id,
  p.name as player_name,
  ae.awarded_at
from achievement_events ae
join players p on p.id = ae.player_id
where ae.achievement_key = 'best_combo' and ae.is_active = true
order by ae.awarded_at desc
limit 1;

create view player_stats as
with per_session as (
  select
    sp.player_id,
    sp.session_id,
    s.played_at,
    coalesce(sum(b.amount), 0)::numeric(12,2) as buy_ins,
    coalesce(sum(c.amount), 0)::numeric(12,2) as cash_outs,
    (coalesce(sum(c.amount), 0) - coalesce(sum(b.amount), 0))::numeric(12,2) as profit
  from session_players sp
  join sessions s on s.id = sp.session_id
  left join buy_ins b on b.session_id = sp.session_id and b.player_id = sp.player_id
  left join cash_outs c on c.session_id = sp.session_id and c.player_id = sp.player_id
  group by sp.player_id, sp.session_id, s.played_at
)
select
  p.id as player_id,
  p.name as player_name,
  p.nickname as player_nickname,
  p.emoji as player_emoji,
  coalesce(sum(per_session.buy_ins), 0)::numeric(12,2) as total_buy_ins,
  coalesce(sum(per_session.cash_outs), 0)::numeric(12,2) as total_cash_outs,
  coalesce(sum(per_session.profit), 0)::numeric(12,2) as profit,
  count(per_session.session_id)::int as sessions_count,
  count(*) filter (where per_session.profit > 0)::int as winning_sessions,
  count(*) filter (where per_session.profit < 0)::int as losing_sessions,
  count(*) filter (where per_session.profit = 0)::int as breakeven_sessions,
  coalesce(round((count(*) filter (where per_session.profit > 0)::numeric / nullif(count(per_session.session_id), 0)::numeric) * 100, 2), 0)::numeric(6,2) as win_rate,
  coalesce(
    json_agg(
      json_build_object(
        'sessionId', per_session.session_id,
        'date', per_session.played_at,
        'profit', per_session.profit,
        'buyIns', per_session.buy_ins,
        'cashOuts', per_session.cash_outs
      )
      order by per_session.played_at desc
    ) filter (where per_session.session_id is not null),
    '[]'::json
  ) as session_stats
from players p
left join per_session on per_session.player_id = p.id
group by p.id;
