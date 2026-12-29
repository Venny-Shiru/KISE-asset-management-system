'use client'

import { useEffect, useState } from 'react'
import { Check, ClipboardCheck, Clock3, Wrench } from 'lucide-react'

type RepairStatus = 'submitted' | 'assessment' | 'awaiting_parts' | 'in_repair' | 'completed'

type RepairRecord = {
  id: number
  ticketNumber: string
  clientName: string
  schoolName: string
  phoneNumber: string
  assetTag: string | null
  issueType: string
  issueDescription: string
  source: 'ussd'
  status: RepairStatus
  createdAt: string
  updatedAt: string
}

const statusLabels: Record<RepairStatus, string> = {
  submitted: 'Submitted',
  assessment: 'Assessment',
  awaiting_parts: 'Awaiting parts',
  in_repair: 'In repair',
  completed: 'Completed',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isRepairStatus(value: unknown): value is RepairStatus {
  return value === 'submitted'
    || value === 'assessment'
    || value === 'awaiting_parts'
    || value === 'in_repair'
    || value === 'completed'
}

function isRepairRecord(value: unknown): value is RepairRecord {
  if (!isRecord(value)) return false
  return typeof value.id === 'number'
    && typeof value.ticketNumber === 'string'
    && typeof value.clientName === 'string'
    && typeof value.schoolName === 'string'
    && typeof value.phoneNumber === 'string'
    && (value.assetTag === null || typeof value.assetTag === 'string')
    && typeof value.issueType === 'string'
    && typeof value.issueDescription === 'string'
    && value.source === 'ussd'
    && isRepairStatus(value.status)
    && typeof value.createdAt === 'string'
    && typeof value.updatedAt === 'string'
}

async function readJson(response: Response) {
  const payload: unknown = await response.json().catch(() => null)
  if (!isRecord(payload)) throw new Error('The repair service returned an invalid response.')
  if (!response.ok) {
    throw new Error(typeof payload.error === 'string' ? payload.error : 'The request could not be completed.')
  }
  return payload
}

function Stat({ label, value, note, icon: Icon, tone }: {
  label: string
  value: string
  note: string
  icon: typeof Wrench
  tone: string
}) {
  return <article className="stat-card">
    <div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={17} /></span></div>
    <div className="stat-value">{value}</div>
    <div className="stat-note">{note}</div>
  </article>
}

export default function RepairsManager({ search }: { search: string }) {
  const [records, setRecords] = useState<RepairRecord[]>([])
  const [pendingStatuses, setPendingStatuses] = useState<Record<number, RepairStatus>>({})
  const [statusFilter, setStatusFilter] = useState<'all' | RepairStatus>('all')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/repairs', { cache: 'no-store' })
      .then(readJson)
      .then((payload) => {
        if (!Array.isArray(payload.repairs) || !payload.repairs.every(isRepairRecord)) {
          throw new Error('The repair service returned invalid ticket data.')
        }
        if (active) setRecords(payload.repairs)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Repair tickets could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const visibleRecords = records.filter((record) => {
    const searchText = [
      record.ticketNumber,
      record.clientName,
      record.schoolName,
      record.phoneNumber,
      record.assetTag ?? '',
      record.issueType,
      record.issueDescription,
      statusLabels[record.status],
    ].join(' ').toLowerCase()
    return searchText.includes(search.toLowerCase())
      && (statusFilter === 'all' || record.status === statusFilter)
  })
  const submittedCount = records.filter((record) => record.status === 'submitted').length
  const openCount = records.filter((record) => record.status !== 'completed').length
  const awaitingPartsCount = records.filter((record) => record.status === 'awaiting_parts').length
  const completedCount = records.filter((record) => record.status === 'completed').length

  async function saveStatus(record: RepairRecord) {
    const status = pendingStatuses[record.id]
    if (!status || status === record.status) return

    setSavingId(record.id)
    setError('')
    try {
      const payload = await readJson(await fetch('/api/repairs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: record.id, status }),
      }))
      const updatedRepair = payload.repair
      if (!isRepairRecord(updatedRepair)) {
        throw new Error('The repair service returned an invalid ticket update.')
      }
      setRecords((current) => current.map((item) => item.id === record.id ? updatedRepair : item))
      setPendingStatuses((current) => {
        const next = { ...current }
        delete next[record.id]
        return next
      })
      setNotice(`${record.ticketNumber} status updated.`)
      window.setTimeout(() => setNotice(''), 3500)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The repair status could not be updated.')
    } finally {
      setSavingId(null)
    }
  }

  return <>
    <section className="stats-grid">
      <Stat label="Repair reports" value={loading ? '—' : records.length.toLocaleString()} note="Submitted by clients through USSD" icon={Wrench} tone="blue" />
      <Stat label="New submissions" value={loading ? '—' : submittedCount.toLocaleString()} note="Awaiting assessment" icon={ClipboardCheck} tone="amber" />
      <Stat label="Open repairs" value={loading ? '—' : openCount.toLocaleString()} note="Not yet completed" icon={Clock3} tone="rose" />
      <Stat label="Completed" value={loading ? '—' : completedCount.toLocaleString()} note={`${awaitingPartsCount.toLocaleString()} awaiting parts`} icon={Check} tone="green" />
    </section>

    <section className="panel assets-panel inventory-panel">
      <div className="assets-heading inventory-heading">
        <div><h2>Client repair reports</h2><p>USSD submissions appear here automatically. Review the issue details and update each ticket as work progresses.</p></div>
      </div>
      <div className="inventory-toolbar">
        <label>Status<select aria-label="Filter repair tickets by status" value={statusFilter} onChange={(event) => {
          const value = event.target.value
          if (value === 'all' || isRepairStatus(value)) setStatusFilter(value)
        }}>
          <option value="all">All tickets</option>
          {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
      </div>
      {error && <div className="inventory-alert" role="alert">{error}</div>}
      {loading ? <div className="empty-state">Loading repair tickets...</div> : visibleRecords.length === 0 ? <div className="empty-state">No client repair reports match this view.</div> : (
        <div className="table-scroll"><table><thead><tr>
          <th>Ticket</th><th>Client</th><th>Phone</th><th>School / institution</th><th>Asset ID</th><th>Issue</th><th>Submitted</th><th>Status</th><th>Update status</th>
        </tr></thead><tbody>{visibleRecords.map((record) => {
          const nextStatus = pendingStatuses[record.id] ?? record.status
          const statusTone = record.status === 'completed' ? 'status-use' : record.status === 'awaiting_parts' || record.status === 'in_repair' ? 'status-repair' : 'status-due'
          return <tr key={record.id}>
            <td>{record.ticketNumber}</td>
            <td><strong>{record.clientName}</strong></td>
            <td>{record.phoneNumber}</td>
            <td>{record.schoolName}</td>
            <td>{record.assetTag || 'Not provided'}</td>
            <td><strong>{record.issueType}</strong><br />{record.issueDescription}</td>
            <td>{record.createdAt.replace('T', ' ').slice(0, 16)}</td>
            <td><span className={`status-pill ${statusTone}`}><i />{statusLabels[record.status]}</span></td>
            <td><div className="repair-status-actions">
              <select aria-label={`Set status for ${record.ticketNumber}`} value={nextStatus} onChange={(event) => {
                const status = event.target.value
                if (isRepairStatus(status)) {
                  setPendingStatuses((current) => ({ ...current, [record.id]: status }))
                }
              }}>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button type="button" className="outline-button" disabled={savingId === record.id || nextStatus === record.status} onClick={() => void saveStatus(record)}>
                {savingId === record.id ? 'Saving...' : 'Save'}
              </button>
            </div></td>
          </tr>
        })}</tbody></table></div>
      )}
      {!loading && <div className="table-footer"><span>Showing <strong>{visibleRecords.length}</strong> of <strong>{records.length}</strong> tickets</span></div>}
    </section>
    {notice && <div className="toast" role="status"><Check size={16} />{notice}</div>}
  </>
}
