export interface Player {
  id: string
  name: string
  nickname: string | null
  emoji: string | null
  created_at: string
  updated_at: string
}

export interface Session {
  id: string
  played_at: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface SessionPlayer {
  id: string
  session_id: string
  player_id: string
  created_at: string
}

export interface BuyIn {
  id: string
  session_id: string
  player_id: string
  amount: number
  created_at: string
}

export interface CashOut {
  id: string
  session_id: string
  player_id: string
  amount: number
  created_at: string
}
