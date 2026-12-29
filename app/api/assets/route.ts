import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/php-auth'
import {
  canManageInventory,
  fetchInventoryService,
  inventoryServiceResponse,
  type InventoryQueryType,
  type InventoryType,
} from '@/lib/inventory-api'

export const runtime = 'nodejs'

function isInventoryType(value: unknown): value is InventoryType {
  return value === 'assistive' || value === 'ict'
}

function isInventoryQueryType(value: string): value is InventoryQueryType {
  return value === 'all' || isInventoryType(value)
}

function sameOrigin(request: NextRequest) {
  return request.headers.get('origin') === request.nextUrl.origin
}

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })

  const type = request.nextUrl.searchParams.get('type') ?? 'assistive'
  if (!isInventoryQueryType(type)) {
    return NextResponse.json({ error: 'Choose a valid inventory type.' }, { status: 400 })
  }
  if (!canManageInventory(user.role, type)) {
    return NextResponse.json({ error: 'You do not have access to this inventory.' }, { status: 403 })
  }

  try {
    const response = await fetchInventoryService(`assets.php?type=${type}`)
    if (!response) return NextResponse.json({ error: 'Inventory service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'Inventory service is temporarily unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'This asset request could not be verified.' }, { status: 403 })
  }

  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })

  let payload: unknown
  try {
    const body = await request.text()
    if (body.length > 8192) return NextResponse.json({ error: 'The asset request is too large.' }, { status: 413 })
    payload = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Enter valid asset details.' }, { status: 400 })
  }

  if (!payload || typeof payload !== 'object' || !isInventoryType((payload as Record<string, unknown>).inventoryType)) {
    return NextResponse.json({ error: 'Choose a valid inventory type.' }, { status: 400 })
  }

  const asset = payload as Record<string, unknown>
  const inventoryType = asset.inventoryType
  if (!isInventoryType(inventoryType)) {
    return NextResponse.json({ error: 'Choose a valid inventory type.' }, { status: 400 })
  }
  if (!canManageInventory(user.role, inventoryType)) {
    return NextResponse.json({ error: 'You do not have access to this inventory.' }, { status: 403 })
  }
  for (const field of ['name'] as const) {
    if (typeof asset[field] !== 'string') {
      return NextResponse.json({ error: 'Enter valid asset details.' }, { status: 400 })
    }
  }
  if (asset.assetTag !== undefined && typeof asset.assetTag !== 'string') {
    return NextResponse.json({ error: 'Enter valid asset details.' }, { status: 400 })
  }
  if (inventoryType === 'assistive' && typeof asset.category !== 'string') {
    return NextResponse.json({ error: 'Enter valid asset details.' }, { status: 400 })
  }
  for (const field of [
    'category',
    'serialNumber',
    'monitorId',
    'monitorSerialNumber',
    'location',
    'assignedTo',
  ] as const) {
    if (asset[field] !== undefined && typeof asset[field] !== 'string') {
      return NextResponse.json({ error: 'Enter valid asset details.' }, { status: 400 })
    }
  }
  if (asset.isLaptop !== undefined && asset.isLaptop !== null && typeof asset.isLaptop !== 'boolean') {
    return NextResponse.json({ error: 'Enter valid asset details.' }, { status: 400 })
  }

  try {
    const response = await fetchInventoryService('assets.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...asset, assetTag: asset.assetTag ?? '', inventoryType, createdBy: user.id }),
    })
    if (!response) return NextResponse.json({ error: 'Inventory service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'Inventory service is temporarily unavailable.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'This asset request could not be verified.' }, { status: 403 })
  }

  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Enter valid assignment details.' }, { status: 400 })
  }

  if (!payload || typeof payload !== 'object' || !isInventoryType((payload as Record<string, unknown>).inventoryType)) {
    return NextResponse.json({ error: 'Choose a valid inventory type.' }, { status: 400 })
  }

  const assignment = payload as Record<string, unknown>
  const inventoryType = assignment.inventoryType
  if (!isInventoryType(inventoryType)) {
    return NextResponse.json({ error: 'Choose a valid inventory type.' }, { status: 400 })
  }
  if (!canManageInventory(user.role, inventoryType)) {
    return NextResponse.json({ error: 'You do not have access to this inventory.' }, { status: 403 })
  }
  if (typeof assignment.assetTag !== 'string' || typeof assignment.assignedTo !== 'string') {
    return NextResponse.json({ error: 'Enter an asset tag and assignee.' }, { status: 400 })
  }

  try {
    const response = await fetchInventoryService('assets.php', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(assignment),
    })
    if (!response) return NextResponse.json({ error: 'Inventory service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'Inventory service is temporarily unavailable.' }, { status: 503 })
  }
}
