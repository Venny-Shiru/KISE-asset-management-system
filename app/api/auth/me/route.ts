import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/php-auth'

export const runtime = 'nodejs'

export async function GET() {
  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })
  return NextResponse.json({ user }, { headers: { 'Cache-Control': 'no-store' } })
}
