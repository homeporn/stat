import { supabaseRest } from '@/lib/supabase/server'

interface SessionRow {
  id: string
  played_at: string
  description: string | null
}

interface ParticipantRow {
  id: string
  player: { id: string; name: string; nickname: string | null }
}

interface MovementRow {
  id: string
  player_id: string
  amount: number
  created_at: string
  player: { id: string; name: string; nickname: string | null }
}

async function getSessionData(sessionId: string) {
  const [session] = await supabaseRest.select<SessionRow>('sessions', '*', { id: sessionId })
  if (!session) return null

  const [participants, buyIns, cashOuts] = await Promise.all([
    supabaseRest.select<ParticipantRow>('session_players', 'id,player:players(id,name,nickname)', { session_id: sessionId }),
    supabaseRest.select<MovementRow>('buy_ins', 'id,player_id,amount,created_at,player:players(id,name,nickname)', { session_id: sessionId }, { column: 'created_at', ascending: true }),
    supabaseRest.select<MovementRow>('cash_outs', 'id,player_id,amount,created_at,player:players(id,name,nickname)', { session_id: sessionId }, { column: 'created_at', ascending: true }),
  ])

  return {
    id: session.id,
    date: session.played_at,
    description: session.description,
    players: participants.map((row) => ({ id: row.id, player: row.player })),
    buyIns: buyIns.map((row) => ({
      id: row.id,
      playerId: row.player_id,
      amount: Number(row.amount),
      createdAt: row.created_at,
      player: row.player,
    })),
    cashOuts: cashOuts.map((row) => ({
      id: row.id,
      playerId: row.player_id,
      amount: Number(row.amount),
      createdAt: row.created_at,
      player: row.player,
    })),
  }
}

export async function listSessions() {
  const sessions = await supabaseRest.select<SessionRow>('sessions', 'id', undefined, { column: 'played_at', ascending: false })
  const enriched = await Promise.all(sessions.map(({ id }) => getSessionData(id)))
  return enriched.filter((item): item is NonNullable<typeof item> => item !== null)
}

export async function getSessionById(id: string) {
  return getSessionData(id)
}

export async function createSession(input: { date: string; description?: string | null; playerIds: string[] }) {
  const created = await supabaseRest.insert<SessionRow>('sessions', {
    played_at: input.date,
    description: input.description?.trim() || null,
  })

  const session = created[0]
  if (!session) throw new Error('Failed to create session')

  if (input.playerIds.length > 0) {
    await supabaseRest.insert('session_players', input.playerIds.map((playerId) => ({ session_id: session.id, player_id: playerId })))
  }

  return getSessionData(session.id)
}

export async function updateSession(id: string, input: { date: string; description?: string | null; playerIds?: string[] }) {
  await supabaseRest.update('sessions', { played_at: input.date, description: input.description?.trim() || null, updated_at: new Date().toISOString() }, { id })

  if (input.playerIds) {
    await supabaseRest.delete('session_players', { session_id: id })
    if (input.playerIds.length > 0) {
      await supabaseRest.insert('session_players', input.playerIds.map((playerId) => ({ session_id: id, player_id: playerId })))
    }
  }

  return getSessionData(id)
}

export async function deleteSession(id: string): Promise<void> {
  await supabaseRest.delete('sessions', { id })
}

export async function addBuyIn(sessionId: string, input: { playerId: string; amount: number }) {
  const rows = await supabaseRest.insert<MovementRow>('buy_ins', {
    session_id: sessionId,
    player_id: input.playerId,
    amount: input.amount,
  })

  const created = rows[0]
  const joined = await supabaseRest.select<MovementRow>('buy_ins', 'id,player_id,amount,created_at,player:players(id,name,nickname)', { id: created.id })
  const row = joined[0]

  return {
    id: row.id,
    sessionId,
    playerId: row.player_id,
    amount: Number(row.amount),
    createdAt: row.created_at,
    player: row.player,
  }
}

export async function addCashOut(sessionId: string, input: { playerId: string; amount: number }) {
  const rows = await supabaseRest.insert<MovementRow>('cash_outs', {
    session_id: sessionId,
    player_id: input.playerId,
    amount: input.amount,
  })

  const created = rows[0]
  const joined = await supabaseRest.select<MovementRow>('cash_outs', 'id,player_id,amount,created_at,player:players(id,name,nickname)', { id: created.id })
  const row = joined[0]

  return {
    id: row.id,
    sessionId,
    playerId: row.player_id,
    amount: Number(row.amount),
    createdAt: row.created_at,
    player: row.player,
  }
}

export async function deleteBuyIn(id: string): Promise<void> {
  await supabaseRest.delete('buy_ins', { id })
}

export async function deleteCashOut(id: string): Promise<void> {
  await supabaseRest.delete('cash_outs', { id })
}
