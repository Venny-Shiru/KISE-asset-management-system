'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, Check, ClipboardCheck, Plus, Wrench, X } from 'lucide-react'

type AssetChoice = {
  assetTag: string
  name: string
  assignedTo: string | null
  location: string | null
  status: string
}

type MaintenanceStatus = 'scheduled' | 'overdue' | 'completed'

type MaintenanceRecord = {
  id: number
  assetTag: string
  assetName: string
  assignedTo: string | null
  location: string | null
  scheduleYear: number
  halfYear: number
  scheduledDate: string
  status: MaintenanceStatus
  osUpdated: string | null
  antivirusStatus: string | null
  otherCoreUpdates: string | null
  computerDomainName: string | null
  decemberMaintenance: string | null
  comment: string | null
  obsoleteItem: string | null
  completedAt: string | null
}

type HalfYearOption = {
  value: string
  year: number
  halfYear: number
  label: string
  startDate: string
  endDate: string
}

const checklistFields = [
  { key: 'osUpdated', label: 'OS Updated', required: true, maxLength: 120 },
  { key: 'antivirusStatus', label: 'Antivirus (Bit)', required: true, maxLength: 120 },
  { key: 'otherCoreUpdates', label: 'Other Core Updates', required: true, maxLength: 120 },
  { key: 'computerDomainName', label: 'Comp Domain Name', required: false, maxLength: 255 },
  { key: 'decemberMaintenance', label: 'December 2026 Maintenance', required: true, maxLength: 120 },
  { key: 'obsoleteItem', label: 'Obsolete Item', required: false, maxLength: 120 },
] as const

function localDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function upcomingHalfYears(): HalfYearOption[] {
  const now = new Date()
  const currentHalfStartMonth = Math.floor(now.getMonth() / 6) * 6

  return Array.from({ length: 6 }, (_, offset) => {
    const start = new Date(now.getFullYear(), currentHalfStartMonth + offset * 6, 1)
    const year = start.getFullYear()
    const halfYear = start.getMonth() < 6 ? 1 : 2
    const end = new Date(year, start.getMonth() + 6, 0)
    return {
      value: `${year}-H${halfYear}`,
      year,
      halfYear,
      label: `H${halfYear} ${year}`,
      startDate: localDate(start),
      endDate: localDate(end),
    }
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isAssetChoice(value: unknown): value is AssetChoice {
  if (!isRecord(value)) return false
  return typeof value.assetTag === 'string'
    && typeof value.name === 'string'
    && (value.assignedTo === null || typeof value.assignedTo === 'string')
    && (value.location === null || typeof value.location === 'string')
    && typeof value.status === 'string'
}

function isMaintenanceRecord(value: unknown): value is MaintenanceRecord {
  if (!isRecord(value)) return false
  return typeof value.id === 'number'
    && typeof value.assetTag === 'string'
    && typeof value.assetName === 'string'
    && (value.assignedTo === null || typeof value.assignedTo === 'string')
    && (value.location === null || typeof value.location === 'string')
    && typeof value.scheduleYear === 'number'
    && typeof value.halfYear === 'number'
    && typeof value.scheduledDate === 'string'
    && (value.status === 'scheduled' || value.status === 'overdue' || value.status === 'completed')
    && (value.osUpdated === null || typeof value.osUpdated === 'string')
    && (value.antivirusStatus === null || typeof value.antivirusStatus === 'string')
    && (value.otherCoreUpdates === null || typeof value.otherCoreUpdates === 'string')
    && (value.computerDomainName === null || typeof value.computerDomainName === 'string')
    && (value.decemberMaintenance === null || typeof value.decemberMaintenance === 'string')
    && (value.comment === null || typeof value.comment === 'string')
    && (value.obsoleteItem === null || typeof value.obsoleteItem === 'string')
    && (value.completedAt === null || typeof value.completedAt === 'string')
}

async function readJson(response: Response) {
  const payload: unknown = await response.json().catch(() => null)
  if (!isRecord(payload)) throw new Error('The maintenance service returned an invalid response.')
  if (!response.ok) {
    throw new Error(typeof payload.error === 'string' ? payload.error : 'The request could not be completed.')
  }
  return payload
}

export default function ICTMaintenanceManager({ search }: { search: string }) {
  const halfYears = upcomingHalfYears()
  const [records, setRecords] = useState<MaintenanceRecord[]>([])
  const [assets, setAssets] = useState<AssetChoice[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | MaintenanceStatus>('all')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [checklistRecord, setChecklistRecord] = useState<MaintenanceRecord | null>(null)
  const [scheduleAssetTag, setScheduleAssetTag] = useState('')
  const [halfYearValue, setHalfYearValue] = useState(halfYears[0]?.value ?? '')
  const [scheduledDate, setScheduledDate] = useState(() => localDate(new Date()))

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.all([
      fetch('/api/ict-maintenance', { cache: 'no-store' }).then(readJson),
      fetch('/api/assets?type=ict', { cache: 'no-store' }).then(readJson),
    ])
      .then(([maintenancePayload, assetPayload]) => {
        if (!active) return
        if (
          !Array.isArray(maintenancePayload.maintenance)
          || !maintenancePayload.maintenance.every(isMaintenanceRecord)
          || !Array.isArray(assetPayload.assets)
          || !assetPayload.assets.every(isAssetChoice)
        ) {
          throw new Error('The maintenance service returned invalid records.')
        }
        setRecords(maintenancePayload.maintenance)
        setAssets(assetPayload.assets.filter((asset) => asset.status !== 'retired'))
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Maintenance records could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const currentHalfYear = halfYears[0]
  const selectedHalfYear = halfYears.find((period) => period.value === halfYearValue) ?? currentHalfYear
  const today = localDate(new Date())
  const dateMinimum = selectedHalfYear?.value === currentHalfYear?.value && today > selectedHalfYear.startDate
    ? today
    : selectedHalfYear?.startDate
  const currentHalfYearRecords = records.filter((record) =>
    record.scheduleYear === currentHalfYear?.year && record.halfYear === currentHalfYear?.halfYear,
  )
  const overdueCount = records.filter((record) => record.status === 'overdue').length
  const scheduledCount = currentHalfYearRecords.filter((record) => record.status === 'scheduled').length
  const completedCount = currentHalfYearRecords.filter((record) => record.status === 'completed').length
  const visibleRecords = records
    .filter((record) => {
      const matchesSearch = [
        record.assetTag,
        record.assetName,
        record.assignedTo ?? '',
        record.location ?? '',
        `H${record.halfYear} ${record.scheduleYear}`,
      ].join(' ').toLowerCase().includes(search.toLowerCase())
      return matchesSearch && (statusFilter === 'all' || record.status === statusFilter)
    })
    .sort((left, right) => left.scheduledDate.localeCompare(right.scheduledDate))

  function showNotice(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  function openScheduleForm() {
    const firstHalfYear = halfYears[0]
    setScheduleAssetTag('')
    setHalfYearValue(firstHalfYear?.value ?? '')
    setScheduledDate(today >= (firstHalfYear?.startDate ?? today) ? today : (firstHalfYear?.startDate ?? today))
    setError('')
    setScheduleOpen(true)
  }

  async function submitSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedHalfYear) {
      setError('Choose a half-year period.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const payload = await readJson(await fetch('/api/ict-maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetTag: scheduleAssetTag,
          scheduleYear: selectedHalfYear.year,
          halfYear: selectedHalfYear.halfYear,
          scheduledDate,
        }),
      }))
      const createdRecord = payload.maintenance
      if (!isMaintenanceRecord(createdRecord)) {
        throw new Error('The maintenance service returned an invalid schedule.')
      }
      setRecords((current) => [createdRecord, ...current])
      setScheduleOpen(false)
      showNotice(`${selectedHalfYear.label} maintenance scheduled.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The maintenance schedule could not be saved.')
    } finally {
      setSubmitting(false)
    }
  }

  async function submitChecklist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!checklistRecord || checklistRecord.status === 'completed') return

    const form = new FormData(event.currentTarget)
    const formValue = (name: string) => String(form.get(name) ?? '')
    setSubmitting(true)
    setError('')
    try {
      const payload = await readJson(await fetch('/api/ict-maintenance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: checklistRecord.id,
          osUpdated: formValue('osUpdated'),
          antivirusStatus: formValue('antivirusStatus'),
          otherCoreUpdates: formValue('otherCoreUpdates'),
          computerDomainName: formValue('computerDomainName'),
          decemberMaintenance: formValue('decemberMaintenance'),
          comment: formValue('comment'),
          obsoleteItem: formValue('obsoleteItem'),
        }),
      }))
      const updatedRecord = payload.maintenance
      if (!isMaintenanceRecord(updatedRecord)) {
        throw new Error('The maintenance service returned an invalid checklist.')
      }
      setRecords((current) => current.map((record) =>
        record.id === updatedRecord.id ? updatedRecord : record,
      ))
      setChecklistRecord(null)
      showNotice('Six-month maintenance checklist saved.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The maintenance checklist could not be saved.')
    } finally {
      setSubmitting(false)
    }
  }

  function changeHalfYear(value: string) {
    setHalfYearValue(value)
    const nextHalfYear = halfYears.find((period) => period.value === value)
    if (!nextHalfYear) return
    setScheduledDate(value === currentHalfYear?.value && today > nextHalfYear.startDate ? today : nextHalfYear.startDate)
  }

  return <>
    <section className="stats-grid">
      <article className="stat-card"><div className="stat-top"><span>Scheduled this half-year</span><span className="stat-icon blue"><CalendarDays size={17} /></span></div><div className="stat-value">{currentHalfYearRecords.length.toLocaleString()}</div><div className="stat-note">{currentHalfYear?.label ?? 'Current half-year'}</div></article>
      <article className="stat-card"><div className="stat-top"><span>Overdue</span><span className="stat-icon rose"><Wrench size={17} /></span></div><div className="stat-value">{overdueCount.toLocaleString()}</div><div className="stat-note">Needs maintenance</div></article>
      <article className="stat-card"><div className="stat-top"><span>Awaiting checklist</span><span className="stat-icon amber"><ClipboardCheck size={17} /></span></div><div className="stat-value">{scheduledCount.toLocaleString()}</div><div className="stat-note">Scheduled this half-year</div></article>
      <article className="stat-card"><div className="stat-top"><span>Completed</span><span className="stat-icon green"><Check size={17} /></span></div><div className="stat-value">{completedCount.toLocaleString()}</div><div className="stat-note">This half-year</div></article>
    </section>

    <section className="panel assets-panel inventory-panel">
      <div className="assets-heading inventory-heading">
        <div><h2>Six-month ICT maintenance</h2><p>Schedule each asset once per half-year period, then record its maintenance checklist when service is performed.</p></div>
        <button type="button" className="primary-button" disabled={assets.length === 0} onClick={openScheduleForm}><Plus size={15} /> Schedule maintenance</button>
      </div>
      <div className="inventory-toolbar">
        <label>Status<select aria-label="Filter maintenance by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'all' | MaintenanceStatus)}><option value="all">All records</option><option value="scheduled">Scheduled</option><option value="overdue">Overdue</option><option value="completed">Completed</option></select></label>
      </div>

      {error && !scheduleOpen && !checklistRecord && <div className="inventory-alert" role="alert">{error}</div>}
      {assets.length === 0 && !loading && <div className="empty-state">Add an ICT asset before scheduling maintenance.</div>}
      {loading ? <div className="empty-state">Loading maintenance schedule...</div> : visibleRecords.length === 0 ? <div className="empty-state">No maintenance records match this view. Schedule an asset for the current or next half-year.</div> : (
        <div className="table-scroll"><table><thead><tr><th>Schedule</th><th>Asset</th><th>Assigned to</th><th>Location</th><th>Half-year</th><th>Due</th><th>Status</th><th>Checklist</th></tr></thead>
          <tbody>{visibleRecords.map((record) => <tr key={record.id}>
            <td>ICT-MNT-{String(record.id).padStart(5, '0')}</td>
            <td><strong>{record.assetName}</strong><br /><span className="maintenance-asset-tag">{record.assetTag}</span></td>
            <td>{record.assignedTo || 'Unassigned'}</td>
            <td>{record.location || '—'}</td>
            <td>H{record.halfYear} {record.scheduleYear}</td>
            <td>{record.scheduledDate}</td>
            <td><span className={`status-pill ${record.status === 'completed' ? 'status-use' : record.status === 'overdue' ? 'status-repair' : 'status-due'}`}><i />{record.status === 'completed' ? 'Completed' : record.status === 'overdue' ? 'Overdue' : 'Scheduled'}</span></td>
            <td><button className="outline-button inventory-assign-button" type="button" onClick={() => { setChecklistRecord(record); setError('') }}>{record.status === 'completed' ? 'View checklist' : 'Complete checklist'}</button></td>
          </tr>)}</tbody>
        </table></div>
      )}
      {!loading && <div className="table-footer"><span>Showing <strong>{visibleRecords.length}</strong> of <strong>{records.length}</strong> maintenance records</span></div>}
    </section>

    {scheduleOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setScheduleOpen(false) }}>
      <section className="asset-modal asset-modal-ict maintenance-modal" role="dialog" aria-modal="true" aria-labelledby="schedule-maintenance-title">
        <div className="modal-heading"><div><span className="modal-kicker">SIX-MONTH SCHEDULE</span><h2 id="schedule-maintenance-title">Schedule ICT maintenance</h2><p>One maintenance schedule per asset for each half-year period.</p></div><button className="icon-button" type="button" onClick={() => setScheduleOpen(false)} aria-label="Close dialog"><X size={18} /></button></div>
        <form onSubmit={submitSchedule}>
          <label>ICT asset<select required value={scheduleAssetTag} onChange={(event) => setScheduleAssetTag(event.target.value)}><option value="">Choose an ICT asset</option>{assets.map((asset) => <option key={asset.assetTag} value={asset.assetTag}>{asset.name} · {asset.assetTag}</option>)}</select></label>
          <div className="maintenance-schedule-grid">
            <label>Half-year<select required value={halfYearValue} onChange={(event) => changeHalfYear(event.target.value)}>{halfYears.map((period) => <option key={period.value} value={period.value}>{period.label}</option>)}</select></label>
            <label>Scheduled date<input required type="date" min={dateMinimum} max={selectedHalfYear?.endDate} value={scheduledDate} onChange={(event) => setScheduledDate(event.target.value)} /></label>
          </div>
          {error && <div className="inventory-alert" role="alert">{error}</div>}
          <div className="modal-actions"><button type="button" className="outline-button" disabled={submitting} onClick={() => setScheduleOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={submitting}>{submitting ? 'Saving...' : <><CalendarDays size={15} /> Schedule</>}</button></div>
        </form>
      </section>
    </div>}

    {checklistRecord && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !submitting) setChecklistRecord(null) }}>
      <section className="asset-modal asset-modal-ict maintenance-modal" role="dialog" aria-modal="true" aria-labelledby="maintenance-checklist-title">
        <div className="modal-heading"><div><span className="modal-kicker">{checklistRecord.assetTag} · H{checklistRecord.halfYear} {checklistRecord.scheduleYear}</span><h2 id="maintenance-checklist-title">{checklistRecord.status === 'completed' ? 'Maintenance checklist' : 'Complete maintenance checklist'}</h2><p>{checklistRecord.assetName} · Scheduled {checklistRecord.scheduledDate}</p></div><button className="icon-button" type="button" onClick={() => setChecklistRecord(null)} aria-label="Close dialog"><X size={18} /></button></div>
        <form key={checklistRecord.id} onSubmit={submitChecklist}>
          <div className="maintenance-checklist-grid">
            {checklistFields.map(({ key, label, required, maxLength = 120 }) => <label key={key}>{label}<input name={key} required={required && checklistRecord.status !== 'completed'} maxLength={maxLength} defaultValue={checklistRecord[key] ?? ''} readOnly={checklistRecord.status === 'completed'} /></label>)}
            <label className="maintenance-comment-field">Comment<textarea name="comment" maxLength={4000} rows={3} defaultValue={checklistRecord.comment ?? ''} readOnly={checklistRecord.status === 'completed'} /></label>
          </div>
          {error && <div className="inventory-alert" role="alert">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="outline-button" disabled={submitting} onClick={() => setChecklistRecord(null)}>Close</button>
            {checklistRecord.status !== 'completed' && <button type="submit" className="primary-button" disabled={submitting}>{submitting ? 'Saving...' : <><Check size={15} /> Save checklist</>}</button>}
          </div>
        </form>
      </section>
    </div>}

    {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </>
}
