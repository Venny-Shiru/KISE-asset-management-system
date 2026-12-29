import { NextRequest, NextResponse } from 'next/server'
import { canAccessSection, getAuthenticatedUser } from '@/lib/php-auth'
import { fetchInventoryService, inventoryServiceResponse } from '@/lib/inventory-api'

export const runtime = 'nodejs'

const requestStatuses = ['open', 'in_progress', 'resolved'] as const
type RequestStatus = (typeof requestStatuses)[number]

function sameOrigin(request: NextRequest) {
  return request.headers.get('origin') === request.nextUrl.origin
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === 'string' && requestStatuses.some((status) => status === value)
}

async function readPayload(request: NextRequest, limit: number) {
  try {
    const body = await request.text()
    if (body.length > limit) return { error: 'The request is too large.' }
    return { payload: JSON.parse(body) as unknown }
  } catch {
    return { error: 'Enter a valid request.' }
  }
}

export async function GET() {
  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })
  if (!canAccessSection(user.role, 'support-inbox')) {
    return NextResponse.json({ error: 'You do not have access to the support inbox.' }, { status: 403 })
  }

  try {
    const response = await fetchInventoryService('support.php')
    if (!response) return NextResponse.json({ error: 'Support service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'Support requests are temporarily unavailable.' }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'This support request could not be verified.' }, { status: 403 })
  }

  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })

  const { payload, error } = await readPayload(request, 24000)
  if (error) return NextResponse.json({ error }, { status: error === 'The request is too large.' ? 413 : 400 })
  if (!isRecord(payload)) return NextResponse.json({ error: 'Enter a valid support request.' }, { status: 400 })

  const requestType = payload.requestType
  const subject = typeof payload.subject === 'string' ? payload.subject.trim() : ''
  const message = typeof payload.message === 'string' ? payload.message.trim() : ''
  if (requestType !== 'ticket' && requestType !== 'feedback') {
    return NextResponse.json({ error: 'Choose a ticket or feedback.' }, { status: 400 })
  }
  if (subject.length < 3 || subject.length > 180 || message.length < 10 || message.length > 5000) {
    return NextResponse.json({ error: 'Enter a subject (3–180 characters) and details (10–5,000 characters).' }, { status: 400 })
  }

  try {
    const response = await fetchInventoryService('support.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType, subject, message, createdBy: user.id }),
    })
    if (!response) return NextResponse.json({ error: 'Support service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'Your support request could not be submitted right now.' }, { status: 503 })
  }
}

export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'This support update could not be verified.' }, { status: 403 })
  }

  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })
  if (!canAccessSection(user.role, 'support-inbox')) {
    return NextResponse.json({ error: 'You do not have access to the support inbox.' }, { status: 403 })
  }

  const { payload, error } = await readPayload(request, 4096)
  if (error) return NextResponse.json({ error }, { status: error === 'The request is too large.' ? 413 : 400 })
  if (!isRecord(payload) || typeof payload.id !== 'number' || !Number.isInteger(payload.id) || !isRequestStatus(payload.status)) {
    return NextResponse.json({ error: 'Choose a valid support request status.' }, { status: 400 })
  }

  try {
    const response = await fetchInventoryService('support.php', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: payload.id, status: payload.status, updatedBy: user.id }),
    })
    if (!response) return NextResponse.json({ error: 'Support service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'The support request update is temporarily unavailable.' }, { status: 503 })
  }
}
