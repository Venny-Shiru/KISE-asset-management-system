'use client'

import { useEffect, useState } from 'react'
import { CalendarDays, Check, Download, FileBarChart, Monitor, Package, Truck } from 'lucide-react'

type ReportsRole = 'admin' | 'ict'

type AssetRecord = {
  id: number
  assetTag: string
  inventoryType: 'assistive' | 'ict'
  name: string
  category: string
  isLaptop: boolean | null
  serialNumber: string | null
  monitorId: string | null
  monitorSerialNumber: string | null
  location: string | null
  assignedTo: string | null
  status: string
  updatedAt: string
}

type MaintenanceRecord = {
  id: number
  assetTag: string
  assetName: string
  assignedTo: string | null
  location: string | null
  scheduleYear: number
  halfYear: number
  scheduledDate: string
  status: 'scheduled' | 'overdue' | 'completed'
  osUpdated: string | null
  antivirusStatus: string | null
  otherCoreUpdates: string | null
  computerDomainName: string | null
  decemberMaintenance: string | null
  comment: string | null
  obsoleteItem: string | null
  completedAt: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isAssetRecord(value: unknown): value is AssetRecord {
  if (!isRecord(value)) return false
  return typeof value.id === 'number'
    && typeof value.assetTag === 'string'
    && (value.inventoryType === 'assistive' || value.inventoryType === 'ict')
    && typeof value.name === 'string'
    && typeof value.category === 'string'
    && (value.isLaptop === null || typeof value.isLaptop === 'boolean')
    && isNullableString(value.serialNumber)
    && isNullableString(value.monitorId)
    && isNullableString(value.monitorSerialNumber)
    && isNullableString(value.location)
    && isNullableString(value.assignedTo)
    && typeof value.status === 'string'
    && typeof value.updatedAt === 'string'
}

function isMaintenanceRecord(value: unknown): value is MaintenanceRecord {
  if (!isRecord(value)) return false
  return typeof value.id === 'number'
    && typeof value.assetTag === 'string'
    && typeof value.assetName === 'string'
    && isNullableString(value.assignedTo)
    && isNullableString(value.location)
    && typeof value.scheduleYear === 'number'
    && typeof value.halfYear === 'number'
    && typeof value.scheduledDate === 'string'
    && (value.status === 'scheduled' || value.status === 'overdue' || value.status === 'completed')
    && isNullableString(value.osUpdated)
    && isNullableString(value.antivirusStatus)
    && isNullableString(value.otherCoreUpdates)
    && isNullableString(value.computerDomainName)
    && isNullableString(value.decemberMaintenance)
    && isNullableString(value.comment)
    && isNullableString(value.obsoleteItem)
    && isNullableString(value.completedAt)
}

async function readJson(response: Response) {
  const payload: unknown = await response.json().catch(() => null)
  if (!isRecord(payload)) throw new Error('The reports service returned an invalid response.')
  if (!response.ok) {
    throw new Error(typeof payload.error === 'string' ? payload.error : 'Reports could not be loaded.')
  }
  return payload
}

function downloadCsv(fileName: string, rows: (string | number | boolean | null)[][]) {
  const csv = rows.map((row) => row.map((value) => {
    const text = String(value ?? '')
    const safeText = /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text
    return `"${safeText.replaceAll('"', '""')}"`
  }).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

function ReportCard({ title, description, onExport, disabled }: {
  title: string
  description: string
  onExport: () => void
  disabled: boolean
}) {
  return <article className="report-card">
    <div className="report-icon"><FileBarChart size={17} /></div>
    <h3>{title}</h3>
    <p>{description}</p>
    <button className="outline-button" type="button" disabled={disabled} onClick={onExport}><Download size={14} /> Export CSV</button>
  </article>
}

export default function ReportsManager({ role }: { role: ReportsRole }) {
  const [assets, setAssets] = useState<AssetRecord[]>([])
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const inventoryType = role === 'admin' ? 'all' : 'ict'

    Promise.all([
      fetch(`/api/assets?type=${inventoryType}`, { cache: 'no-store' }).then(readJson),
      fetch('/api/ict-maintenance', { cache: 'no-store' }).then(readJson),
    ])
      .then(([assetPayload, maintenancePayload]) => {
        if (!Array.isArray(assetPayload.assets) || !assetPayload.assets.every(isAssetRecord)) {
          throw new Error('The inventory service returned invalid asset data.')
        }
        if (!Array.isArray(maintenancePayload.maintenance) || !maintenancePayload.maintenance.every(isMaintenanceRecord)) {
          throw new Error('The maintenance service returned invalid report data.')
        }
        if (!active) return
        setAssets(assetPayload.assets)
        setMaintenance(maintenancePayload.maintenance)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Reports could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [role])

  const now = new Date()
  const year = now.getFullYear()
  const halfYear = Math.floor(now.getMonth() / 6) + 1
  const halfYearRecords = maintenance.filter((record) => record.scheduleYear === year && record.halfYear === halfYear)
  const assignedCount = assets.filter((asset) => asset.status === 'assigned').length
  const inStockCount = assets.filter((asset) => asset.status === 'in_stock').length
  const completedThisHalfYear = halfYearRecords.filter((record) => record.status === 'completed').length
  const assetHeaders = [
    'Inventory',
    role === 'ict' ? 'Comp ID' : 'Asset / Comp ID',
    'Asset name',
    'Category',
    'Laptop',
    'Serial number',
    'Monitor ID',
    'Monitor serial number',
    'Location',
    'Assigned to',
    'Status',
    'Last updated',
  ]
  const assetRows = assets.map((asset) => [
    asset.inventoryType === 'ict' ? 'ICT' : 'Assistive',
    asset.assetTag,
    asset.name,
    asset.category,
    asset.isLaptop === null ? '' : asset.isLaptop ? 'Yes' : 'No',
    asset.serialNumber,
    asset.monitorId,
    asset.monitorSerialNumber,
    asset.location,
    asset.assignedTo,
    asset.status,
    asset.updatedAt,
  ])
  const maintenanceHeaders = [
    'Maintenance ID',
    'Asset name',
    'Comp ID',
    'Assigned to',
    'Location',
    'Year',
    'Half-year',
    'Scheduled date',
    'Status',
    'OS Updated',
    'Antivirus (Bit)',
    'Other Core Updates',
    'Comp Domain Name',
    'December 2026 Maintenance',
    'Comment',
    'Obsolete Item',
    'Completed at',
  ]
  const maintenanceRows = maintenance.map((record) => [
    `ICT-MNT-${String(record.id).padStart(5, '0')}`,
    record.assetName,
    record.assetTag,
    record.assignedTo,
    record.location,
    record.scheduleYear,
    `H${record.halfYear}`,
    record.scheduledDate,
    record.status,
    record.osUpdated,
    record.antivirusStatus,
    record.otherCoreUpdates,
    record.computerDomainName,
    record.decemberMaintenance,
    record.comment,
    record.obsoleteItem,
    record.completedAt,
  ])

  return <>
    <section className="stats-grid">
      <article className="stat-card"><div className="stat-top"><span>{role === 'ict' ? 'ICT assets' : 'Assets in register'}</span><span className="stat-icon green"><Monitor size={17} /></span></div><div className="stat-value">{loading ? '—' : assets.length.toLocaleString()}</div><div className="stat-note">Live inventory records</div></article>
      <article className="stat-card"><div className="stat-top"><span>Assigned</span><span className="stat-icon blue"><Truck size={17} /></span></div><div className="stat-value">{loading ? '—' : assignedCount.toLocaleString()}</div><div className="stat-note">Currently issued</div></article>
      <article className="stat-card"><div className="stat-top"><span>In stock</span><span className="stat-icon amber"><Package size={17} /></span></div><div className="stat-value">{loading ? '—' : inStockCount.toLocaleString()}</div><div className="stat-note">Available to assign</div></article>
      <article className="stat-card"><div className="stat-top"><span>Completed this half-year</span><span className="stat-icon green"><Check size={17} /></span></div><div className="stat-value">{loading ? '—' : completedThisHalfYear.toLocaleString()}</div><div className="stat-note">H{halfYear} {year} maintenance</div></article>
    </section>

    <section className="panel assets-panel">
      <div className="assets-heading"><div><h2>Available reports</h2><p>Export current inventory and six-month ICT maintenance checklist records.</p></div></div>
      {error && <div className="inventory-alert" role="alert">{error}</div>}
      {!loading && !error && <div className="report-grid">
        <ReportCard
          title={role === 'ict' ? 'ICT asset register' : 'All asset inventory'}
          description="Current inventory, assignment status and equipment identifiers. Maintenance-only fields are kept out of this report."
          disabled={loading || Boolean(error)}
          onExport={() => downloadCsv(role === 'ict' ? 'ict-asset-register.csv' : 'all-asset-inventory.csv', [assetHeaders, ...assetRows])}
        />
        <ReportCard
          title="Six-month ICT maintenance"
          description="Half-year period, schedule status and checklist values, including Comp Domain Name."
          disabled={loading || Boolean(error)}
          onExport={() => downloadCsv('six-month-ict-maintenance.csv', [maintenanceHeaders, ...maintenanceRows])}
        />
      </div>}
      {loading && <div className="empty-state">Loading live inventory and maintenance records...</div>}
      {!loading && !error && assets.length === 0 && maintenance.length === 0 && <div className="empty-state">No inventory or maintenance records are available to export.</div>}
    </section>
  </>
}
