import { supabaseRest } from '@/lib/supabase/server'
import type { Player } from '@/lib/domain'

export async function listPlayers(): Promise<Player[]> {
  return supabaseRest.select<Player>('players', '*', undefined, { column: 'name', ascending: true })
}

export async function getPlayerById(id: string): Promise<Player | null> {
  const rows = await supabaseRest.select<Player>('players', '*', { id })
  return rows[0] ?? null
}

export async function createPlayer(input: {
  name: string
  nickname?: string | null
  emoji?: string | null
}): Promise<Player> {
  const rows = await supabaseRest.insert<Player>('players', {
    name: input.name.trim(),
    nickname: input.nickname?.trim() || null,
    emoji: input.emoji?.trim() || null,
  })
  return rows[0]
}

export async function updatePlayer(
  id: string,
  input: { name: string; nickname?: string | null; emoji?: string | null },
): Promise<Player> {
  const rows = await supabaseRest.update<Player>(
    'players',
    {
      name: input.name.trim(),
      nickname: input.nickname?.trim() || null,
      emoji: input.emoji?.trim() || null,
      updated_at: new Date().toISOString(),
    },
    { id },
  )

  return rows[0]
}

export async function deletePlayer(id: string): Promise<void> {
  await supabaseRest.delete('players', { id })
}
