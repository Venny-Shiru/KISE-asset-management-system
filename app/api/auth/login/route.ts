import { NextRequest, NextResponse } from 'next/server'
import { getPhpAuthApiUrl, isAuthenticatedUser, PHP_SESSION_COOKIE } from '@/lib/php-auth'

export const runtime = 'nodejs'
const sessionLifetimeSeconds = 60 * 60 * 8

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'This sign-in request could not be verified.' }, { status: 403 })
  }

  const apiUrl = getPhpAuthApiUrl()
  const sharedSecret = process.env.KISE_AUTH_SERVICE_SECRET?.trim()
  if (!apiUrl || !sharedSecret || sharedSecret.length < 32) {
    return NextResponse.json({ error: 'Sign-in is not configured yet. Deploy the PHP service and connect its URL and shared secret.' }, { status: 503 })
  }

  let credentials: unknown
  try {
    const body = await request.text()
    if (body.length > 8192) return NextResponse.json({ error: 'The sign-in request is too large.' }, { status: 413 })
    credentials = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 })
  }

  if (!credentials || typeof credentials !== 'object') {
    return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 })
  }

  const submitted = credentials as Record<string, unknown>
  if (typeof submitted.email !== 'string' || typeof submitted.password !== 'string') {
    return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 })
  }

  try {
    const upstream = await fetch(`${apiUrl}/login.php`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-KISE-Auth-Secret': sharedSecret,
      },
      body: JSON.stringify({ email: submitted.email, password: submitted.password }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    const payload: unknown = await upstream.json().catch(() => null)

    if (!upstream.ok) {
      const error = payload && typeof payload === 'object' && typeof (payload as Record<string, unknown>).error === 'string'
        ? (payload as Record<string, string>).error
        : 'The sign-in service is temporarily unavailable.'
      return NextResponse.json({ error }, { status: upstream.status >= 500 ? 503 : upstream.status })
    }

    const user = payload && typeof payload === 'object' ? (payload as Record<string, unknown>).user : null
    const sessionId = upstream.headers.get('set-cookie')?.match(/(?:^|,\s*)KISESESSID=([^;,]+)/i)?.[1]
    if (!isAuthenticatedUser(user) || !sessionId || !/^[A-Za-z0-9,-]{16,128}$/.test(sessionId)) {
      return NextResponse.json({ error: 'The sign-in service returned an invalid session.' }, { status: 502 })
    }

    const response = NextResponse.json({ user })
    response.cookies.set(PHP_SESSION_COOKIE, sessionId, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: sessionLifetimeSeconds,
    })
    return response
  } catch {
    return NextResponse.json({ error: 'The sign-in service is temporarily unavailable.' }, { status: 502 })
  }
}
