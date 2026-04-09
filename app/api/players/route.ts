import { NextRequest, NextResponse } from 'next/server'
import { createPlayer, listPlayers } from '@/lib/data/players'

export async function GET() {
  try {
    const players = await listPlayers()
    return NextResponse.json(players)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch players', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, nickname, emoji } = body

    if (!name || name.trim() === '') {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const player = await createPlayer({ name, nickname, emoji })
    return NextResponse.json(player, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create player', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
