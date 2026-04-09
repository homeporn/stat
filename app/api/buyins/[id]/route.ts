import { NextRequest, NextResponse } from 'next/server'
import { deleteBuyIn } from '@/lib/data/sessions'

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await deleteBuyIn(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete buy-in', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
