import { NextRequest, NextResponse } from 'next/server'
import { deleteCashOut } from '@/lib/data/sessions'

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await deleteCashOut(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete cash-out', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}
