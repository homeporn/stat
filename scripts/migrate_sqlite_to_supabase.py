#!/usr/bin/env python3
"""One-time migration from legacy SQLite schema to Supabase/Postgres."""

import json
import os
import sqlite3
import sys
import urllib.request

SQLITE_PATH = os.environ.get("SQLITE_PATH", "./dev.db")
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
  print("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required", file=sys.stderr)
  sys.exit(1)

headers = {
  "apikey": SUPABASE_SERVICE_ROLE_KEY,
  "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
  "Content-Type": "application/json",
  "Prefer": "return=representation",
}


def post_rows(table: str, rows):
  if not rows:
    return []

  req = urllib.request.Request(
    f"{SUPABASE_URL}/rest/v1/{table}",
    data=json.dumps(rows).encode("utf-8"),
    headers=headers,
    method="POST",
  )
  with urllib.request.urlopen(req) as resp:
    return json.loads(resp.read().decode("utf-8"))


conn = sqlite3.connect(SQLITE_PATH)
conn.row_factory = sqlite3.Row

players = [dict(row) for row in conn.execute("select id, name, nickname, emoji, createdAt as created_at, updatedAt as updated_at from players")]
sessions = [dict(row) for row in conn.execute("select id, date as played_at, description, createdAt as created_at, updatedAt as updated_at from sessions")]
session_players = [dict(row) for row in conn.execute("select id, sessionId as session_id, playerId as player_id from session_players")]
buy_ins = [dict(row) for row in conn.execute("select id, sessionId as session_id, playerId as player_id, amount, createdAt as created_at from buy_ins")]
cash_outs = [dict(row) for row in conn.execute("select id, sessionId as session_id, playerId as player_id, amount, createdAt as created_at from cash_outs")]

best_combo = conn.execute("select playerId as player_id from session_players where 1=0").fetchall()
# Legacy flag lookup
legacy_best_combo = conn.execute("select id as player_id from players where hasBestCombo = 1 limit 1").fetchone()

print(f"Migrating from {SQLITE_PATH}")
print(f"players={len(players)} sessions={len(sessions)} session_players={len(session_players)} buy_ins={len(buy_ins)} cash_outs={len(cash_outs)}")

post_rows("players", players)
post_rows("sessions", sessions)
post_rows("session_players", session_players)
post_rows("buy_ins", buy_ins)
post_rows("cash_outs", cash_outs)

if legacy_best_combo:
  post_rows(
    "achievement_events",
    [
      {
        "achievement_key": "best_combo",
        "player_id": legacy_best_combo["player_id"],
        "is_active": True,
      }
    ],
  )

print("Done")
