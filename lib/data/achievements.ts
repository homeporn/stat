import { supabaseRest } from '@/lib/supabase/server'

interface MoneyLeaderboardRow {
  player_id: string
  player_name: string
  total_buy_ins: number
  total_cash_outs: number
}

interface CurrentBestComboRow {
  player_id: string
  player_name: string
}

export async function getAchievements() {
  const [leaderboard, bestComboRows] = await Promise.all([
    supabaseRest.select<MoneyLeaderboardRow>('player_money_leaderboard', '*'),
    supabaseRest.select<CurrentBestComboRow>('current_best_combo', '*'),
  ])

  const topCashOutPlayer = [...leaderboard].sort((a, b) => Number(b.total_cash_outs) - Number(a.total_cash_outs))[0]
  const topBuyInPlayer = [...leaderboard].sort((a, b) => Number(b.total_buy_ins) - Number(a.total_buy_ins))[0]
  const bestComboPlayer = bestComboRows[0]

  return {
    topCashOutPlayer: topCashOutPlayer
      ? {
          id: topCashOutPlayer.player_id,
          name: topCashOutPlayer.player_name,
          totalCashOuts: Number(topCashOutPlayer.total_cash_outs),
        }
      : null,
    topBuyInPlayer: topBuyInPlayer
      ? {
          id: topBuyInPlayer.player_id,
          name: topBuyInPlayer.player_name,
          totalBuyIns: Number(topBuyInPlayer.total_buy_ins),
        }
      : null,
    bestComboPlayer: bestComboPlayer
      ? {
          id: bestComboPlayer.player_id,
          name: bestComboPlayer.player_name,
        }
      : null,
  }
}

export async function setBestCombo(playerId: string) {
  await supabaseRest.update(
    'achievement_events',
    { is_active: false, revoked_at: new Date().toISOString() },
    { achievement_key: 'best_combo', is_active: true },
  )

  await supabaseRest.insert('achievement_events', {
    achievement_key: 'best_combo',
    player_id: playerId,
    awarded_at: new Date().toISOString(),
    is_active: true,
  })
}

export async function removeBestCombo(playerId: string) {
  await supabaseRest.update(
    'achievement_events',
    { is_active: false, revoked_at: new Date().toISOString() },
    { achievement_key: 'best_combo', player_id: playerId, is_active: true },
  )
}
