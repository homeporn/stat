import { NextRequest, NextResponse } from 'next/server'
import { deletePlayer, getPlayerById, updatePlayer } from '@/lib/data/players'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const player = await getPlayerById(id)

    if (!player) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 })
    }

    return NextResponse.json(player)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch player', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, nickname, emoji } = body

    if (!name || name.trim() === '') {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const player = await updatePlayer(id, { name, nickname, emoji })
    return NextResponse.json(player)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update player', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await deletePlayer(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete player', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
