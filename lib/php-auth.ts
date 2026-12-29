import { cookies } from 'next/headers'

export const PHP_SESSION_COOKIE = 'KISESESSID'
const roleValues = ['admin', 'store', 'ict'] as const
export type AuthenticatedRole = (typeof roleValues)[number]

export type AuthenticatedUser = {
  id: number
  name: string
  email: string
  role: AuthenticatedRole
}

export function isAuthenticatedRole(value: unknown): value is AuthenticatedRole {
  return typeof value === 'string' && roleValues.includes(value as AuthenticatedRole)
}

export function getPhpAuthApiUrl() {
  const configuredUrl = process.env.KISE_PHP_AUTH_API_URL?.trim()
  if (!configuredUrl) return null

  try {
    const url = new URL(configuredUrl)
    const localHosts = ['localhost', '127.0.0.1', '[::1]']
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && localHosts.includes(url.hostname))) return null
    return url.toString().replace(/\/+$/, '')
  } catch {
    return null
  }
}

export function isAuthenticatedUser(value: unknown): value is AuthenticatedUser {
  if (!value || typeof value !== 'object') return false
  const user = value as Record<string, unknown>
  return typeof user.id === 'number'
    && Number.isInteger(user.id)
    && typeof user.name === 'string'
    && user.name.trim().length > 0
    && typeof user.email === 'string'
    && isAuthenticatedRole(user.role)
}

export function canAccessSection(role: AuthenticatedRole, section: string) {
  const allowedSections: Record<AuthenticatedRole, string[]> = {
    admin: ['assets', 'schools', 'distributions', 'repairs', 'maintenance', 'locations', 'reports', 'settings', 'ict-assets', 'ict-maintenance', 'support-inbox'],
    store: ['assets', 'schools', 'distributions', 'repairs', 'maintenance', 'locations'],
    ict: ['reports', 'ict-assets', 'ict-maintenance'],
  }
  return allowedSections[role].includes(section)
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const apiUrl = getPhpAuthApiUrl()
  const sharedSecret = process.env.KISE_AUTH_SERVICE_SECRET?.trim()
  if (!apiUrl || !sharedSecret || sharedSecret.length < 32) return null

  const sessionId = (await cookies()).get(PHP_SESSION_COOKIE)?.value
  if (!sessionId || !/^[A-Za-z0-9,-]{16,128}$/.test(sessionId)) return null

  try {
    const response = await fetch(`${apiUrl}/me.php`, {
      headers: {
        Accept: 'application/json',
        Cookie: `${PHP_SESSION_COOKIE}=${sessionId}`,
        'X-KISE-Auth-Secret': sharedSecret,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return null

    const payload: unknown = await response.json()
    if (!payload || typeof payload !== 'object') return null
    const user = (payload as Record<string, unknown>).user
    return isAuthenticatedUser(user) ? user : null
  } catch {
    return null
  }
}
