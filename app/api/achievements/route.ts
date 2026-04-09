import { NextResponse } from 'next/server'
import { getAchievements } from '@/lib/data/achievements'

export async function GET() {
  try {
    const achievements = await getAchievements()
    return NextResponse.json(achievements)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch achievements', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
