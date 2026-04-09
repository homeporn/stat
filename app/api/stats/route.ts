import { NextResponse } from 'next/server'
import { listPlayerStats } from '@/lib/data/stats'

export async function GET() {
  try {
    const stats = await listPlayerStats()
    return NextResponse.json(stats)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch statistics', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
