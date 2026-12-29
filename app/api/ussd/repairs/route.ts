import { timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { fetchInventoryService } from '@/lib/inventory-api'

export const runtime = 'nodejs'

function textResponse(message: string, status = 200) {
  return new NextResponse(message, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function matchesSecret(provided: string, expected: string) {
  const providedBuffer = Buffer.from(provided)
  const expectedBuffer = Buffer.from(expected)
  return providedBuffer.length === expectedBuffer.length && timingSafeEqual(providedBuffer, expectedBuffer)
}

function field(payload: Record<string, unknown>, ...names: string[]) {
  for (const name of names) {
    if (typeof payload[name] === 'string') return payload[name]
  }
  return null
}

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.KISE_USSD_CALLBACK_SECRET?.trim() ?? ''
  if (expectedSecret.length < 32) {
    return textResponse('END Repair reporting is not configured.', 503)
  }
  if (!matchesSecret(request.headers.get('x-kise-ussd-secret') ?? '', expectedSecret)) {
    return textResponse('END Request could not be verified.', 403)
  }

  let rawBody: string
  try {
    rawBody = await request.text()
  } catch {
    return textResponse('END Invalid callback request.', 400)
  }
  if (rawBody.length === 0 || rawBody.length > 8192) {
    return textResponse('END Invalid callback request.', rawBody.length > 8192 ? 413 : 400)
  }

  let payload: Record<string, unknown>
  try {
    if (request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
      const parsed: unknown = JSON.parse(rawBody)
      if (!isRecord(parsed)) return textResponse('END Invalid callback request.', 400)
      payload = parsed
    } else {
      payload = Object.fromEntries(new URLSearchParams(rawBody))
    }
  } catch {
    return textResponse('END Invalid callback request.', 400)
  }

  const sessionId = field(payload, 'sessionId', 'session_id', 'sessionid')
  const phoneNumber = field(payload, 'phoneNumber', 'phone_number', 'phone')
  const text = field(payload, 'text')
  if (
    sessionId === null || sessionId.length > 128
    || phoneNumber === null || phoneNumber.length > 32
    || text === null || text.length > 1500
  ) {
    return textResponse('END Invalid callback fields.', 400)
  }

  try {
    const response = await fetchInventoryService('ussd-repairs.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, phoneNumber, text }),
    })
    if (!response) return textResponse('END Repair reporting is unavailable.', 503)
    const responseText = await response.text()
    return response.ok
      ? textResponse(responseText, response.status)
      : textResponse('END Repair reporting is unavailable.', response.status)
  } catch {
    return textResponse('END Repair reporting is temporarily unavailable.', 503)
  }
}
