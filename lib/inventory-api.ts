import { NextResponse } from 'next/server'
import type { AuthenticatedRole } from '@/lib/php-auth'
import { getPhpAuthApiUrl } from '@/lib/php-auth'

export type InventoryType = 'assistive' | 'ict'
export type InventoryQueryType = InventoryType | 'all'

export function canManageInventory(role: AuthenticatedRole, type: InventoryQueryType) {
  if (role === 'admin') return true
  if (type === 'all') return false
  return role === 'store' ? type === 'assistive' : type === 'ict'
}

export async function fetchInventoryService(path: string, init: RequestInit = {}) {
  const baseUrl = getPhpAuthApiUrl()
  const secret = process.env.KISE_AUTH_SERVICE_SECRET?.trim()
  if (!baseUrl || !secret || secret.length < 32) return null

  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  headers.set('X-KISE-Auth-Secret', secret)

  return fetch(`${baseUrl}/${path}`, {
    ...init,
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  })
}

export async function inventoryServiceResponse(response: Response) {
  const payload: unknown = await response.json().catch(() => null)
  if (!payload || typeof payload !== 'object') {
    return NextResponse.json({ error: 'The inventory service returned an invalid response.' }, { status: 502 })
  }

  return NextResponse.json(payload, {
    status: response.status,
    headers: { 'Cache-Control': 'no-store' },
  })
}
