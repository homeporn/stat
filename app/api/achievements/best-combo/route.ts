import { NextRequest, NextResponse } from 'next/server'
import { removeBestCombo, setBestCombo } from '@/lib/data/achievements'
import { getPlayerById } from '@/lib/data/players'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { playerId } = body

    if (!playerId) {
      return NextResponse.json({ error: 'Player ID is required' }, { status: 400 })
    }

    const player = await getPlayerById(playerId)
    if (!player) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 })
    }

    await setBestCombo(playerId)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to set best combo achievement', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const playerId = searchParams.get('playerId')

    if (!playerId) {
      return NextResponse.json({ error: 'Player ID is required' }, { status: 400 })
    }

    await removeBestCombo(playerId)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to remove best combo achievement', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
