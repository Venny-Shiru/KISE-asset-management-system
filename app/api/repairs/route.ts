import { NextRequest, NextResponse } from 'next/server'
import { canAccessSection, getAuthenticatedUser } from '@/lib/php-auth'
import { fetchInventoryService, inventoryServiceResponse } from '@/lib/inventory-api'

export const runtime = 'nodejs'

const repairStatuses = ['submitted', 'assessment', 'awaiting_parts', 'in_repair', 'completed'] as const
type RepairStatus = (typeof repairStatuses)[number]

function sameOrigin(request: NextRequest) {
  return request.headers.get('origin') === request.nextUrl.origin
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isRepairStatus(value: unknown): value is RepairStatus {
  return typeof value === 'string' && repairStatuses.some((status) => status === value)
}

export async function GET() {
  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })
  if (!canAccessSection(user.role, 'repairs')) {
    return NextResponse.json({ error: 'You do not have access to repair tickets.' }, { status: 403 })
  }

  try {
    const response = await fetchInventoryService('repairs.php')
    if (!response) return NextResponse.json({ error: 'Repair service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'Repair tickets are temporarily unavailable.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'This repair update could not be verified.' }, { status: 403 })
  }

  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })
  if (!canAccessSection(user.role, 'repairs')) {
    return NextResponse.json({ error: 'You do not have access to repair tickets.' }, { status: 403 })
  }

  let payload: unknown
  try {
    const body = await request.text()
    if (body.length > 4096) return NextResponse.json({ error: 'The repair update is too large.' }, { status: 413 })
    payload = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Enter a valid repair update.' }, { status: 400 })
  }

  if (!isRecord(payload)) {
    return NextResponse.json({ error: 'Choose a valid repair ticket status.' }, { status: 400 })
  }
  if (typeof payload.id !== 'number' || !Number.isInteger(payload.id) || !isRepairStatus(payload.status)) {
    return NextResponse.json({ error: 'Choose a valid repair ticket status.' }, { status: 400 })
  }

  try {
    const response = await fetchInventoryService('repairs.php', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, updatedBy: user.id }),
    })
    if (!response) return NextResponse.json({ error: 'Repair service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'The repair update is temporarily unavailable.' }, { status: 503 })
  }
}
