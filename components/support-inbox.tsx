'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, LoaderCircle } from 'lucide-react'

type SupportRequest = {
  id: number
  reference: string
  requestType: 'ticket' | 'feedback'
  subject: string
  message: string
  status: 'open' | 'in_progress' | 'resolved'
  createdAt: string
  submittedBy: string
  submittedByEmail: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isSupportRequest(value: unknown): value is SupportRequest {
  if (!isRecord(value)) return false
  return typeof value.id === 'number'
    && typeof value.reference === 'string'
    && (value.requestType === 'ticket' || value.requestType === 'feedback')
    && typeof value.subject === 'string'
    && typeof value.message === 'string'
    && (value.status === 'open' || value.status === 'in_progress' || value.status === 'resolved')
    && typeof value.createdAt === 'string'
    && typeof value.submittedBy === 'string'
    && (typeof value.submittedByEmail === 'string' || value.submittedByEmail === null)
}

function formatDate(value: string) {
  const date = new Date(value.includes('T') ? value : value.replace(' ', 'T'))
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export default function SupportInbox({ search }: { search: string }) {
  const [requests, setRequests] = useState<SupportRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/support', { cache: 'no-store' })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null)
        if (!response.ok || !isRecord(payload) || !Array.isArray(payload.requests) || !payload.requests.every(isSupportRequest)) {
          throw new Error(isRecord(payload) && typeof payload.error === 'string' ? payload.error : 'The support inbox returned invalid data.')
        }
        if (active) setRequests(payload.requests)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Support requests could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return requests
    return requests.filter((request) =>
      [request.reference, request.requestType, request.subject, request.message, request.submittedBy, request.submittedByEmail ?? '', request.status]
        .some((value) => value.toLocaleLowerCase().includes(query)),
    )
  }, [requests, search])

  async function updateStatus(request: SupportRequest, status: SupportRequest['status']) {
    setUpdating(request.id)
    setError('')
    try {
      const response = await fetch('/api/support', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: request.id, status }),
      })
      const payload: unknown = await response.json().catch(() => null)
      if (!response.ok || !isRecord(payload) || !isSupportRequest(payload.request)) {
        throw new Error(isRecord(payload) && typeof payload.error === 'string' ? payload.error : 'The request status could not be updated.')
      }
      const updatedRequest = payload.request
      setRequests((current) => current.map((item) => item.id === request.id ? updatedRequest : item))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The request status could not be updated.')
    } finally {
      setUpdating(null)
    }
  }

  return <section className="panel assets-panel module-table support-inbox">
    <div className="assets-heading"><div><h2>Support requests</h2><p>Review user-submitted tickets and feedback, then update their status.</p></div><span className="support-count">{requests.length} total</span></div>
    {error && <div className="inventory-alert support-inbox-alert" role="alert">{error}</div>}
    {loading
      ? <div className="empty-state"><LoaderCircle size={16} className="support-spinner" /> Loading support requests…</div>
      : filteredRequests.length === 0
        ? <div className="empty-state">{requests.length ? 'No support requests match your search.' : 'No tickets or feedback have been submitted yet.'}</div>
        : <div className="table-scroll"><table className="support-table">
          <thead><tr><th>REFERENCE</th><th>TYPE</th><th>SUBJECT & DETAILS</th><th>SUBMITTED BY</th><th>DATE</th><th>STATUS</th></tr></thead>
          <tbody>{filteredRequests.map((request) => <tr key={request.id}>
            <td><strong>{request.reference}</strong></td>
            <td><span className={`support-type support-type-${request.requestType}`}>{request.requestType === 'ticket' ? 'Ticket' : 'Feedback'}</span></td>
            <td><div className="support-request-details"><strong>{request.subject}</strong><p>{request.message}</p></div></td>
            <td><strong>{request.submittedBy}</strong>{request.submittedByEmail && <small className="support-email">{request.submittedByEmail}</small>}</td>
            <td>{formatDate(request.createdAt)}</td>
            <td><label className="support-status-label"><select aria-label={`Update status for ${request.reference}`} value={request.status} disabled={updating === request.id} onChange={(event) => { void updateStatus(request, event.target.value as SupportRequest['status']) }}>
              <option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option>
            </select>{updating === request.id && <LoaderCircle size={13} className="support-spinner" />}</label></td>
          </tr>)}</tbody>
        </table></div>}
    <div className="table-footer"><span>Showing <strong>{filteredRequests.length}</strong> of <strong>{requests.length}</strong> requests</span></div>
  </section>
}
