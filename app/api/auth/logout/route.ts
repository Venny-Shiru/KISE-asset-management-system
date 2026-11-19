import { NextRequest, NextResponse } from 'next/server'
import { getPhpAuthApiUrl, PHP_SESSION_COOKIE } from '@/lib/php-auth'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'This sign-out request could not be verified.' }, { status: 403 })
  }

  const response = NextResponse.json({ message: 'Signed out.' })
  const sessionId = request.cookies.get(PHP_SESSION_COOKIE)?.value
  const apiUrl = getPhpAuthApiUrl()
  const sharedSecret = process.env.KISE_AUTH_SERVICE_SECRET?.trim()

  if (sessionId && /^[A-Za-z0-9,-]{16,128}$/.test(sessionId) && apiUrl && sharedSecret) {
    try {
      await fetch(`${apiUrl}/logout.php`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Cookie: `${PHP_SESSION_COOKIE}=${sessionId}`,
          'X-KISE-Auth-Secret': sharedSecret,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      })
    } catch {
      // The browser session is still cleared even if the PHP service is unreachable.
    }
  }

  response.cookies.set(PHP_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: request.nextUrl.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return response
}
