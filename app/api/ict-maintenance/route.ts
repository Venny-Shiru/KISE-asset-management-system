import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/php-auth'
import {
  canManageInventory,
  fetchInventoryService,
  inventoryServiceResponse,
} from '@/lib/inventory-api'

export const runtime = 'nodejs'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function sameOrigin(request: NextRequest) {
  return request.headers.get('origin') === request.nextUrl.origin
}

async function readJson(request: NextRequest): Promise<Record<string, unknown> | NextResponse> {
  try {
    const body = await request.text()
    if (body.length > 8192) {
      return NextResponse.json({ error: 'The maintenance request is too large.' }, { status: 413 })
    }
    const payload: unknown = JSON.parse(body)
    return isRecord(payload)
      ? payload
      : NextResponse.json({ error: 'Enter valid maintenance details.' }, { status: 400 })
  } catch {
    return NextResponse.json({ error: 'Enter valid maintenance details.' }, { status: 400 })
  }
}

export async function GET() {
  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })
  if (!canManageInventory(user.role, 'ict')) {
    return NextResponse.json({ error: 'You do not have access to ICT maintenance.' }, { status: 403 })
  }

  try {
    const response = await fetchInventoryService('ict-maintenance.php')
    if (!response) return NextResponse.json({ error: 'Inventory service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'ICT maintenance is temporarily unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'This maintenance request could not be verified.' }, { status: 403 })
  }

  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })
  if (!canManageInventory(user.role, 'ict')) {
    return NextResponse.json({ error: 'You do not have access to ICT maintenance.' }, { status: 403 })
  }

  const parsed = await readJson(request)
  if (parsed instanceof NextResponse) return parsed
  const payload = parsed
  if (
    typeof payload.assetTag !== 'string'
    || typeof payload.scheduledDate !== 'string'
    || typeof payload.scheduleYear !== 'number'
    || !Number.isInteger(payload.scheduleYear)
    || typeof payload.halfYear !== 'number'
    || !Number.isInteger(payload.halfYear)
    || (payload.halfYear !== 1 && payload.halfYear !== 2)
  ) {
    return NextResponse.json({ error: 'Enter a valid ICT asset, half-year period, and scheduled date.' }, { status: 400 })
  }

  try {
    const response = await fetchInventoryService('ict-maintenance.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, createdBy: user.id }),
    })
    if (!response) return NextResponse.json({ error: 'Inventory service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'ICT maintenance is temporarily unavailable.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'This checklist request could not be verified.' }, { status: 403 })
  }

  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })
  if (!canManageInventory(user.role, 'ict')) {
    return NextResponse.json({ error: 'You do not have access to ICT maintenance.' }, { status: 403 })
  }

  const parsed = await readJson(request)
  if (parsed instanceof NextResponse) return parsed
  const payload = parsed
  if (
    typeof payload.id !== 'number'
    || !Number.isInteger(payload.id)
    || ['osUpdated', 'antivirusStatus', 'otherCoreUpdates', 'decemberMaintenance'].some(
      (field) => typeof payload[field] !== 'string',
    )
    || (payload.comment !== undefined && typeof payload.comment !== 'string')
    || (payload.obsoleteItem !== undefined && typeof payload.obsoleteItem !== 'string')
  ) {
    return NextResponse.json({ error: 'Complete the required maintenance checklist fields.' }, { status: 400 })
  }

  try {
    const response = await fetchInventoryService('ict-maintenance.php', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!response) return NextResponse.json({ error: 'Inventory service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'ICT maintenance is temporarily unavailable.' }, { status: 503 })
  }
}
