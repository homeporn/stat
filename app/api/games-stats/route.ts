import { NextResponse } from 'next/server'
import { listGamesStats } from '@/lib/data/stats'

export async function GET() {
  try {
    const gamesStats = await listGamesStats()
    return NextResponse.json(gamesStats)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch games statistics', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
