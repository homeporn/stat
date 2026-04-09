import { NextRequest, NextResponse } from 'next/server'
import { createSession, listSessions } from '@/lib/data/sessions'

export async function GET() {
  try {
    const sessions = await listSessions()
    return NextResponse.json(sessions)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch sessions', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { date, description, playerIds } = body

    if (!date) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 })
    }

    if (!playerIds || !Array.isArray(playerIds) || playerIds.length === 0) {
      return NextResponse.json({ error: 'At least one player is required' }, { status: 400 })
    }

    const session = await createSession({ date, description, playerIds })
    return NextResponse.json(session, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create session', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
