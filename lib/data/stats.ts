import { supabaseRest } from '@/lib/supabase/server'

interface PlayerStatsRow {
  player_id: string
  player_name: string
  player_nickname: string | null
  player_emoji: string | null
  total_buy_ins: number
  total_cash_outs: number
  profit: number
  sessions_count: number
  winning_sessions: number
  losing_sessions: number
  breakeven_sessions: number
  win_rate: number
  session_stats: Array<{ sessionId: string; date: string; profit: number }>
}

interface SessionPlayerBankrollRow {
  session_id: string
  player_id: string
  player_name: string
  player_nickname: string | null
  buy_ins_total: number
  cash_out_total: number
  bankroll: number
}

interface SessionRow {
  id: string
  played_at: string
  description: string | null
}

export async function listPlayerStats() {
  const rows = await supabaseRest.select<PlayerStatsRow>('player_stats', '*', undefined, { column: 'profit', ascending: false })

  return rows.map((row) => ({
    player: {
      id: row.player_id,
      name: row.player_name,
      nickname: row.player_nickname,
      emoji: row.player_emoji,
    },
    totalBuyIns: Number(row.total_buy_ins),
    totalCashOuts: Number(row.total_cash_outs),
    profit: Number(row.profit),
    sessionsCount: Number(row.sessions_count),
    winningSessions: Number(row.winning_sessions),
    losingSessions: Number(row.losing_sessions),
    breakevenSessions: Number(row.breakeven_sessions),
    winRate: Number(row.win_rate),
    sessionStats: row.session_stats,
  }))
}

export async function listGamesStats() {
  const [sessions, bankroll] = await Promise.all([
    supabaseRest.select<SessionRow>('sessions', 'id,played_at,description', undefined, { column: 'played_at', ascending: false }),
    supabaseRest.select<SessionPlayerBankrollRow>('session_player_bankroll', '*'),
  ])

  const grouped = new Map<string, Array<{ playerId: string; playerName: string; playerNickname: string | null; buyIns: number; cashOuts: number; bankroll: number }>>()

  for (const row of bankroll) {
    const entries = grouped.get(row.session_id) ?? []
    entries.push({
      playerId: row.player_id,
      playerName: row.player_name,
      playerNickname: row.player_nickname,
      buyIns: Number(row.buy_ins_total),
      cashOuts: Number(row.cash_out_total),
      bankroll: Number(row.bankroll),
    })
    grouped.set(row.session_id, entries)
  }

  return sessions.map((session) => ({
    sessionId: session.id,
    date: session.played_at,
    description: session.description,
    players: grouped.get(session.id) ?? [],
  }))
}
