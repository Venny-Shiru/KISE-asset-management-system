'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { AuthenticatedUser } from '@/lib/php-auth'
import InventoryManager from '@/components/inventory-manager'
import ICTMaintenanceManager from '@/components/ict-maintenance-manager'
import RepairsManager from '@/components/repairs-manager'
import ReportsManager from '@/components/reports-manager'
import SupportInbox from '@/components/support-inbox'
import SupportRequestForm from '@/components/support-request-form'
import {
  Activity, ArrowRight, Bell, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, Clock3, Command, Download,
  Filter, LayoutDashboard, MapPin, MoreHorizontal, Package, Plus, Search, Settings2,
  MessageSquareText, ShieldCheck, Truck, Wrench, X, School, ClipboardList, RadioTower, FileBarChart, Monitor, LogOut,
} from 'lucide-react'

type Row = Record<string, string>
type DashboardAsset = {
  assetTag: string
  inventoryType: 'assistive' | 'ict'
  name: string
  category: string
  serialNumber: string | null
  location: string | null
  assignedTo: string | null
  status: 'in_stock' | 'assigned' | 'in_repair' | 'maintenance' | 'retired'
  updatedAt: string
}
type DashboardMaintenance = {
  id: number
  assetTag: string
  assetName: string
  assignedTo: string | null
  location: string | null
  scheduleYear: number
  halfYear: number
  scheduledDate: string
  status: 'scheduled' | 'overdue' | 'completed'
}
export type Role = 'admin' | 'store' | 'ict'
export type Section = 'overview' | 'assets' | 'schools' | 'distributions' | 'repairs' | 'maintenance' | 'locations' | 'reports' | 'settings' | 'ict-assets' | 'ict-maintenance' | 'support-inbox'
type NavigationItem = { label: string; href: string; icon: typeof LayoutDashboard; count?: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isDashboardAsset(value: unknown): value is DashboardAsset {
  if (!isRecord(value)) return false
  return typeof value.assetTag === 'string'
    && (value.inventoryType === 'assistive' || value.inventoryType === 'ict')
    && typeof value.name === 'string'
    && typeof value.category === 'string'
    && isNullableString(value.serialNumber)
    && isNullableString(value.location)
    && isNullableString(value.assignedTo)
    && ['in_stock', 'assigned', 'in_repair', 'maintenance', 'retired'].includes(String(value.status))
    && typeof value.updatedAt === 'string'
}

function isDashboardMaintenance(value: unknown): value is DashboardMaintenance {
  if (!isRecord(value)) return false
  return typeof value.id === 'number'
    && typeof value.assetTag === 'string'
    && typeof value.assetName === 'string'
    && isNullableString(value.assignedTo)
    && isNullableString(value.location)
    && typeof value.scheduleYear === 'number'
    && typeof value.halfYear === 'number'
    && typeof value.scheduledDate === 'string'
    && ['scheduled', 'overdue', 'completed'].includes(String(value.status))
}

async function readDashboardJson(response: Response) {
  const payload: unknown = await response.json().catch(() => null)
  if (!isRecord(payload)) throw new Error('The dashboard service returned an invalid response.')
  if (!response.ok) {
    throw new Error(typeof payload.error === 'string' ? payload.error : 'Dashboard data could not be loaded.')
  }
  return payload
}

function localDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getTimeGreeting(date: Date) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getNavigationCount(
  role: Role,
  href: string,
  fallback: string | undefined,
  loading: boolean,
  error: string,
  assets: Row[],
  maintenance: Row[],
) {
  if (role !== 'ict' || !['/ict-assets', '/ict-maintenance'].includes(href)) return fallback
  if (loading) return '…'
  if (error) return '—'
  return href === '/ict-assets'
    ? assets.length.toLocaleString()
    : maintenance.filter((record) => record.status === 'Scheduled' || record.status === 'Overdue').length.toLocaleString()
}

const navigation: NavigationItem[] = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'All assets', href: '/assets', icon: Package },
  { label: 'Distributions', href: '/distributions', icon: Truck },
  { label: 'Repairs & service', href: '/repairs', icon: Wrench },
  { label: 'Maintenance', href: '/maintenance', icon: CalendarDays },
  { label: 'Locations', href: '/locations', icon: MapPin },
  { label: 'Reports', href: '/reports', icon: FileBarChart },
  { label: 'Schools', href: '/schools', icon: School },
]

const roleNavigation: Record<Role, NavigationItem[]> = {
  admin: navigation,
  store: navigation.filter(({ href }) => ['/', '/assets', '/distributions', '/repairs', '/maintenance', '/locations', '/schools'].includes(href)).map((item) => item.href === '/assets' ? { ...item, label: 'Assistive devices' } : item),
  ict: [
    { label: 'Overview', href: '/', icon: LayoutDashboard },
    { label: 'ICT inventory', href: '/ict-assets', icon: Monitor },
    { label: 'Maintenance', href: '/ict-maintenance', icon: Wrench },
    { label: 'Reports', href: '/reports', icon: FileBarChart },
  ],
}

const roleProfiles: Record<Role, { title: string; description: string }> = {
  admin: { title: 'System administrator', description: 'A clear view of registered assistive and ICT assets across KISE.' },
  store: { title: 'Assistive devices · Store', description: 'Manage registered assistive devices and repair service requests.' },
  ict: { title: 'ICT equipment · KISE', description: 'Keep registered ICT equipment ready for staff.' },
}

const pageDetails: Record<Exclude<Section, 'overview'>, { title: string; description: string; action: string; fields: string[] }> = {
  assets: { title: 'All assets', description: 'Record assistive devices in stock, then assign them to clients.', action: 'Register an asset', fields: ['Asset name', 'Category', 'Assigned school', 'County'] },
  'ict-assets': { title: 'ICT asset register', description: 'Record ICT equipment in stock, then assign it to staff by name.', action: 'Add ICT device', fields: ['Device name', 'Device type', 'Assigned staff member', 'Office/location', 'Serial number', 'Warranty expiry date'] },
  'ict-maintenance': { title: 'ICT maintenance', description: 'Schedule maintenance every six months and complete the equipment care checklist for each ICT asset.', action: 'Schedule maintenance', fields: ['Device name', 'Asset ID', 'Assigned staff member', 'Office/location', 'Service due date'] },
  schools: { title: 'Schools', description: 'Manage school contacts, counties and assigned device inventory.', action: 'Add a school', fields: ['School name', 'School code', 'County', 'Contact person'] },
  distributions: { title: 'Distributions', description: 'Follow assistive devices from allocation through delivery.', action: 'Record distribution', fields: ['Device and quantity', 'Assigned school', 'County', 'Dispatch date'] },
  repairs: { title: 'Repairs & service', description: 'Review client repair requests submitted through the USSD questionnaire.', action: 'Review repair reports', fields: [] },
  maintenance: { title: 'Maintenance', description: 'Plan preventive servicing and follow overdue maintenance.', action: 'Schedule maintenance', fields: ['Device name', 'Asset ID', 'School', 'Service due date'] },
  locations: { title: 'Locations', description: 'Review geotag coverage and SIM-enabled location check-ins for high-value devices.', action: 'Add a location', fields: ['Asset ID', 'School', 'County', 'Location note'] },
  reports: { title: 'Reports', description: 'Generate current inventory and six-month ICT maintenance reports.', action: 'Generate reports', fields: [] },
  settings: { title: 'Settings', description: 'Organization profile, user access and asset tracking preferences.', action: 'Save settings', fields: [] },
  'support-inbox': { title: 'Support inbox', description: 'Review and manage user-submitted support tickets and feedback.', action: 'Review requests', fields: [] },
}

function Status({ value }: { value: string }) {
  const lower = value.toLowerCase()
  const tone = lower.includes('repair') || lower.includes('awaiting') || lower.includes('overdue') || lower.includes('missing') ? 'status-repair' : lower.includes('due') || lower.includes('transit') || lower.includes('geotag') || lower.includes('warranty') || lower.includes('expiring') ? 'status-due' : 'status-use'
  return <span className={`status-pill ${tone}`}><i />{value}</span>
}

function AssetIcon({ name }: { name: string }) {
  const initial = name.toLowerCase().includes('braille') ? 'B' : name.toLowerCase().includes('wheelchair') ? 'W' : 'A'
  return <span className="asset-icon" aria-hidden="true">{initial}</span>
}

function Metric({ label, value, note, icon: Icon, tone }: { label: string; value: string; note: string; icon: typeof Package; tone: string }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}><Icon size={17} /></span></div><div className="stat-value">{value}</div><div className="stat-note"><span className={`tiny-dot ${tone === 'amber' ? 'amber-dot' : tone === 'rose' ? 'rose-dot' : 'green-dot'}`} />{note}</div></article>
}

function DataTable({ rows, columns, search, searchable = true, onStatus }: { rows: Row[]; columns: string[]; search: string; searchable?: boolean; onStatus?: (row: Row) => void }) {
  const visibleRows = useMemo(() => rows.filter((row) => !searchable || Object.values(row).join(' ').toLowerCase().includes(search.toLowerCase())), [rows, search, searchable])
  return <div className="table-scroll"><table><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}<th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visibleRows.map((row, index) => <tr key={row.id || row.ticket || row.reference || row.schedule || row.code || row.school || index}>{columns.map((column, cellIndex) => {
    const aliases: Record<string, string> = { 'assigned to': 'assignedTo', 'assigned school': 'school', 'serial number': 'serial' }
    const key = Object.keys(row).find((item) => item.toLowerCase() === column.toLowerCase()) || aliases[column.toLowerCase()] || Object.keys(row)[cellIndex]
    const value = row[key] || '—'
    const isStatus = key.toLowerCase() === 'status' || key.toLowerCase() === 'tracking'
    const isAsset = ['asset', 'device', 'school'].includes(key.toLowerCase())
    return <td key={column}>{isStatus ? <Status value={value} /> : isAsset ? <div className="asset-cell"><AssetIcon name={value} /><div><strong>{value}</strong><span>{row.id || row.asset || row.code || row.reference || ''}</span></div></div> : value}</td>
  })}<td><button className="row-more" onClick={() => onStatus?.(row)} aria-label={`Update ${row.asset || row.device || row.school || 'record'}`}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table>{visibleRows.length === 0 && <div className="empty-state">No records match your search.</div>}</div>
}

function Overview({ role, assets, ictAssets, ictMaintenance, summaryLoading, summaryError, search, goTo }: {
  role: Role
  assets: Row[]
  ictAssets: Row[]
  ictMaintenance: Row[]
  summaryLoading: boolean
  summaryError: string
  search: string
  goTo: (section: Section) => void
}) {
  const now = new Date()
  const year = now.getFullYear()
  const halfYear = Math.floor(now.getMonth() / 6) + 1
  const today = localDateString(now)
  const dueWindowEnd = localDateString(new Date(year, now.getMonth(), now.getDate() + 30))
  const halfYearMaintenance = ictMaintenance.filter((record) =>
    Number(record.year) === year && Number(record.halfYear) === halfYear,
  )
  const dueSoonCount = ictMaintenance.filter((record) =>
    record.status === 'Scheduled' && record.due >= today && record.due <= dueWindowEnd,
  ).length
  const overdueCount = ictMaintenance.filter((record) => record.status === 'Overdue').length
  const completedThisHalfYear = halfYearMaintenance.filter((record) => record.status === 'Completed').length
  const portfolioAssets = role === 'admin' ? [...assets, ...ictAssets] : role === 'ict' ? ictAssets : assets
  const assignedCount = portfolioAssets.filter((asset) => asset.status === 'Assigned').length
  const inRepairCount = portfolioAssets.filter((asset) => asset.status === 'In repair').length
  const unassignedCount = ictAssets.filter((asset) => asset.status === 'In stock').length
  const categoryCounts = (role === 'admin' ? portfolioAssets : role === 'ict' ? ictAssets : assets).reduce<Record<string, number>>((counts, asset) => {
    const category = asset.category || 'Uncategorized'
    counts[category] = (counts[category] ?? 0) + 1
    return counts
  }, {})
  const categoryEntries = Object.entries(categoryCounts).sort((left, right) => right[1] - left[1])
  const totalCount = portfolioAssets.length
  const rawSegments: [string, number, string][] = role === 'admin'
    ? [['Assistive devices', assets.length, 'dot-teal'], ['ICT equipment', ictAssets.length, 'dot-blue']]
    : categoryEntries.map(([category, count], index) => [
      category,
      count,
      ['dot-teal', 'dot-blue', 'dot-purple', 'dot-sand'][index % 4],
    ])
  const segments: [string, string, string, string][] = rawSegments.map(([label, count, tone]) => [
    label,
    count.toLocaleString(),
    totalCount ? `${Math.round((count / totalCount) * 100)}%` : '0%',
    tone,
  ])
  const serviceCount = overdueCount + dueSoonCount
  const metrics: [string, string, string, typeof Package, string][] = role === 'ict'
    ? [['ICT devices', summaryLoading || summaryError ? '—' : ictAssets.length.toLocaleString(), 'In the institutional register', Monitor, 'green'], ['Assigned', summaryLoading || summaryError ? '—' : assignedCount.toLocaleString(), 'Currently issued to staff', Package, 'blue'], ['Service due', summaryLoading || summaryError ? '—' : serviceCount.toLocaleString(), 'Overdue or scheduled in the next 30 days', Wrench, 'amber'], ['Completed this half-year', summaryLoading || summaryError ? '—' : completedThisHalfYear.toLocaleString(), `H${halfYear} ${year} checklists`, CalendarDays, 'rose']]
    : role === 'admin'
    ? [['All asset records', summaryLoading || summaryError ? '—' : totalCount.toLocaleString(), 'Registered inventory', Package, 'green'], ['Assistive devices', summaryLoading || summaryError ? '—' : assets.length.toLocaleString(), 'Registered inventory', Truck, 'blue'], ['ICT equipment', summaryLoading || summaryError ? '—' : ictAssets.length.toLocaleString(), 'Registered inventory', Monitor, 'amber'], ['Service due', summaryLoading || summaryError ? '—' : serviceCount.toLocaleString(), 'Overdue or scheduled soon', CalendarDays, 'rose']]
    : [['Assistive devices', summaryLoading || summaryError ? '—' : assets.length.toLocaleString(), 'Registered inventory', Package, 'green'], ['Assigned', summaryLoading || summaryError ? '—' : assignedCount.toLocaleString(), 'Currently assigned', School, 'blue'], ['In repair', summaryLoading || summaryError ? '—' : inRepairCount.toLocaleString(), 'Recorded in inventory', Wrench, 'amber'], ['Needs service', summaryLoading || summaryError ? '—' : assets.filter((asset) => asset.status === 'Maintenance').length.toLocaleString(), 'Recorded in inventory', CalendarDays, 'rose']]
  const attention: [string, string, string, Section, string, typeof Wrench][] = role === 'store'
    ? []
    : summaryLoading || summaryError
      ? [['ICT maintenance', summaryError || 'Loading live records', '—', 'ict-maintenance', 'blue', CalendarDays], ['ICT inventory', summaryError || 'Loading live records', '—', 'ict-assets', 'amber', Monitor], ['Unassigned assets', 'Inventory status unavailable', '—', 'ict-assets', 'rose', Package]]
      : [
          [overdueCount ? `${overdueCount} maintenance overdue` : 'No overdue maintenance', overdueCount ? 'Scheduled date has passed' : 'No recorded schedule is overdue', overdueCount.toLocaleString(), 'ict-maintenance', 'rose', Wrench],
          [dueSoonCount ? `${dueSoonCount} services due soon` : 'No services due soon', `Within 30 days · H${halfYear} ${year}`, dueSoonCount.toLocaleString(), 'ict-maintenance', 'amber', CalendarDays],
          [unassignedCount ? `${unassignedCount} assets in stock` : 'All ICT assets assigned', 'Available to issue to staff', unassignedCount.toLocaleString(), 'ict-assets', 'blue', Package],
        ]
  const total = summaryLoading ? '…' : summaryError ? '—' : totalCount.toLocaleString()
  const recentAssets = role === 'admin' ? [...assets, ...ictAssets] : role === 'ict' ? ictAssets : assets
  let chartStop = 0
  const chartStops = rawSegments.map(([, count], index) => {
    const start = chartStop
    chartStop += totalCount ? (count / totalCount) * 100 : 0
    return `${['#2c9271', '#5c8bb9', '#9879b9', '#d7b270'][index % 4]} ${start}% ${chartStop}%`
  })
  const chartStyle = {
    background: totalCount ? `conic-gradient(${chartStops.join(', ')})` : 'conic-gradient(#e9eef0 0 100%)',
  }
  const focusSection: Section = role === 'ict' ? 'ict-assets' : 'assets'
  return <>
    <section className="stats-grid" aria-label={`${role} asset summary`}>
      {summaryError && <div className="inventory-alert" role="alert">{summaryError}</div>}
      {metrics.map(([label, value, note, Icon, tone]) => <Metric key={label} label={label} value={value} note={note} icon={Icon} tone={tone} />)}
    </section>
    <section className="content-grid">
      <article className="panel overview-panel"><div className="panel-heading"><div><h2>{role === 'admin' ? 'Portfolio overview' : role === 'ict' ? 'ICT inventory mix' : 'Assistive inventory mix'}</h2><p>{role === 'admin' ? 'Registered assistive and ICT assets' : role === 'ict' ? 'Registered institutional ICT equipment' : 'Registered assistive devices'}</p></div><button className="select-button" onClick={() => goTo(role === 'ict' ? 'ict-assets' : 'assets')}>Inventory <ChevronDown size={14} /></button></div><div className="distribution-body"><div className="donut-wrap"><div className="donut" style={chartStyle}><div className="donut-center"><strong>{total}</strong><span>Total assets</span></div></div></div><div className="legend-list">{segments.map(([label, value, share, tone]) => <div className="legend-row" key={label}><span className="legend-name"><i className={`legend-dot ${tone}`} />{label}</span><strong>{value} <small>{share}</small></strong></div>)}</div></div><div className="panel-divider" /><div className="distribution-footer"><span><i className="tiny-dot green-dot" />Live inventory records</span><button onClick={() => goTo(focusSection)}>Open inventory <ArrowRight size={14} /></button></div></article>
      <article className="panel attention-panel"><div className="panel-heading"><div><h2>Needs attention</h2><p>{role === 'ict' ? 'Maintenance and stock status from live records' : 'Maintenance status from live records'}</p></div></div><div className="attention-list">{attention.length ? attention.map(([title, note, count, destination, tone, Icon]) => <button className="attention-item" key={title} onClick={() => goTo(destination)}><div className={`attention-icon ${tone}`}><Icon size={16} /></div><div className="attention-copy"><strong>{title}</strong><span>{note}</span></div><span className={`${tone}-count attention-count`}>{count}</span><ChevronRight size={15} /></button>) : <div className="empty-state">No live alerts for this inventory.</div>}</div><div className="attention-footer"><Clock3 size={14} /> Live inventory status</div></article>
    </section>
    <section className="panel assets-panel"><div className="assets-heading"><div><h2>{role === 'ict' ? 'ICT equipment' : role === 'admin' ? 'Registered assets' : 'Assistive devices'}</h2><p>Current records from the inventory database.</p></div><button className="outline-button" onClick={() => goTo(focusSection)}>View inventory <ArrowRight size={14} /></button></div><DataTable rows={recentAssets.slice(0, 5)} columns={role === 'ict' ? ['Asset', 'Category', 'Assigned to', 'Location', 'Status', 'Updated'] : ['Asset', 'Inventory', 'Assigned to', 'Location', 'Status', 'Updated']} search={search} /></section>
  </>
}

function PageView({ section, rows, setRows, search, onAction }: { section: Exclude<Section, 'overview' | 'reports' | 'support-inbox'>; rows: Row[]; setRows: (rows: Row[]) => void; search: string; onAction: () => void }) {
  const details = pageDetails[section]
  const [filter, setFilter] = useState('All records')
  const [toast, setToast] = useState('')
  const columns: Record<Exclude<Section, 'overview' | 'reports' | 'support-inbox'>, string[]> = {
    assets: ['Asset', 'Category', 'Assigned school', 'County', 'Status', 'Updated'],
    'ict-assets': ['Asset', 'Category', 'Assigned to', 'Location', 'Serial number', 'Warranty', 'Status', 'Updated'],
    'ict-maintenance': ['Schedule', 'Device', 'Assigned to', 'Location', 'Due', 'Service', 'Status'],
    schools: ['School', 'Code', 'County', 'Contact', 'Assets', 'Status'],
    distributions: ['Reference', 'Device', 'School', 'County', 'Date', 'Status'],
    repairs: ['Ticket', 'Device', 'Asset', 'School', 'Reported', 'Status'],
    maintenance: ['Schedule', 'Device', 'Asset', 'School', 'Due', 'Status'],
    locations: ['Asset', 'ID', 'School', 'County', 'Location', 'Tracking'],
    settings: ['Preference', 'Current value', 'Description'],
  }
  const handleRowAction = (row: Row) => {
    if (section === 'repairs' && row.status) {
      setRows(rows.map((item) => item.ticket === row.ticket ? { ...item, status: item.status === 'Awaiting parts' ? 'In repair' : item.status === 'In repair' ? 'Completed' : 'Assessment' } : item))
      setToast(`${row.ticket} status updated`)
    } else if ((section === 'maintenance' || section === 'ict-maintenance') && row.status) {
      setRows(rows.map((item) => item.schedule === row.schedule ? { ...item, status: 'Completed' } : item))
      setToast(`${row.schedule} marked complete`)

    } else if (section === 'locations') {
      setToast(`${row.asset} location record opened`)
    } else setToast(`${row.school || row.asset || row.reference || 'Record'} selected`)
    window.setTimeout(() => setToast(''), 2800)
  }

  if (section === 'settings') return <>
    <section className="panel settings-panel"><div className="settings-section"><div><h2>Organization profile</h2><p>Used on reports and distribution records.</p></div><div className="settings-fields"><label>Organization name<input defaultValue="Kenya Institute of Special Education" /></label><label>Country<select defaultValue="Kenya"><option>Kenya</option></select></label><label>Default currency<select defaultValue="KES"><option>KES — Kenyan shilling</option></select></label></div></div><div className="settings-section"><div><h2>Asset tracking</h2><p>Set internal defaults for high-value device location monitoring.</p></div><div className="settings-fields"><label>Location update interval<select defaultValue="Daily"><option>Daily</option><option>Weekly</option><option>Monthly</option></select></label><label>Location review contact<input defaultValue="Asset administrator" /></label></div></div><div className="settings-section"><div><h2>Repair notifications</h2><p>Choose when administrators should be alerted.</p></div><div className="settings-fields"><label>Repair escalation<select defaultValue="After 7 days"><option>After 7 days</option><option>After 14 days</option><option>After 30 days</option></select></label><label>Maintenance reminders<select defaultValue="30 days before due"><option>30 days before due</option><option>14 days before due</option><option>7 days before due</option></select></label></div></div><div className="settings-footer"><span>Changes apply to this preview only.</span><button className="primary-button" onClick={() => onAction()}><Check size={15} /> Save settings</button></div></section>
    <section className="panel info-panel"><ShieldCheck size={18} /><div><strong>Access control</strong><p>User roles and audit logs should be configured with the production PHP/MySQL deployment before real school or device data is entered.</p></div></section>
  </>

  const filterOptions: Record<Exclude<Section, 'overview' | 'reports' | 'settings' | 'support-inbox'>, string[]> = {
    assets: ['All records', 'In use', 'In repair', 'Maintenance due'],
    schools: ['All records', 'Active'],
    distributions: ['All records', 'Delivered', 'In transit'],
    repairs: ['All records', 'Assessment', 'Awaiting parts', 'In repair', 'Completed'],
    maintenance: ['All records', 'Overdue', 'Due soon', 'Scheduled', 'Completed'],
    locations: ['All records', 'SIM connected', 'Needs geotag'],
    'ict-assets': ['All records', 'Assigned', 'Warranty expiring', 'Maintenance due'],
    'ict-maintenance': ['All records', 'Overdue', 'Due soon', 'Scheduled', 'Completed'],
  }
  const filteredRows = filter === 'All records' ? rows : rows.filter((row) => Object.values(row).includes(filter))
  return <>
    <section className="panel assets-panel module-table"><div className="assets-heading"><div><h2>{section === 'assets' ? 'Assistive device register' : section === 'ict-assets' ? 'ICT device register' : section === 'ict-maintenance' ? 'ICT service calendar' : section === 'schools' ? 'School directory' : section === 'distributions' ? 'Distribution records' : section === 'repairs' ? 'Repair log' : section === 'maintenance' ? 'Maintenance schedule' : 'Tracked device locations'}</h2><p>{section === 'assets' ? 'Search by ID, device name, school or county.' : section === 'ict-assets' ? 'Search by device, custodian, serial number, warranty or office.' : section === 'ict-maintenance' ? 'Review service dates, security updates and equipment care.' : section === 'repairs' ? 'Open a record to advance its repair status and retain the service history.' : section === 'maintenance' ? 'Review due dates and mark completed maintenance tasks.' : 'Search and review the latest records.'}</p></div><button className="outline-button desktop-action" onClick={onAction}><Plus size={14} /> {details.action}</button></div>
      <div className="table-toolbar"><div className="table-tabs"><span className="tab-active">{filter}<span>{filteredRows.length}</span></span></div><div className="table-actions"><label className="filter-select"><Filter size={14} /><select aria-label="Filter records" value={filter} onChange={(event) => setFilter(event.target.value)}>{filterOptions[section].map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={13} /></label><button className="icon-button export-button" aria-label="Export records" onClick={() => onAction()}><Download size={16} /></button></div></div>
      <DataTable rows={filteredRows} columns={columns[section]} search={search} onStatus={handleRowAction} />
      <div className="table-footer"><span>Showing <strong>{filteredRows.length}</strong> of <strong>{rows.length}</strong> records</span></div>
    </section>
    {toast && <div className="toast" role="status"><Check size={16} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </>
}

export default function AssetManagementSystem({ section, user }: { section: Section; user: AuthenticatedUser }) {
  const router = useRouter()
  const role = user.role
  const baseProfile = roleProfiles[role]
  const firstName = user.name.trim().split(/\s+/)[0] || 'there'
  const greetingName = role === 'admin' ? 'Admin' : role === 'store' ? 'Engineer' : firstName
  const initials = user.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const profile = { ...baseProfile, name: user.name, initials, greeting: `${getTimeGreeting(new Date())}, ${greetingName}` }
  const [query, setQuery] = useState('')
  const [assets, setAssets] = useState<Row[]>([])
  const [ictAssets, setICTAssets] = useState<Row[]>([])
  const [ictMaintenance, setICTMaintenance] = useState<Row[]>([])
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')
  const [schools, setSchools] = useState<Row[]>([])
  const [distributions, setDistributions] = useState<Row[]>([])
  const [repairs, setRepairs] = useState<Row[]>([])
  const [maintenance, setMaintenance] = useState<Row[]>([])
  const [locations, setLocations] = useState<Row[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const sectionTitle = section === 'overview' ? 'Overview' : role === 'store' && section === 'assets' ? 'Assistive devices' : pageDetails[section].title
  const greetingDate = new Intl.DateTimeFormat('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()

  useEffect(() => {
    let active = true
    setDashboardLoading(true)
    setDashboardError('')
    const inventoryType = role === 'admin' ? 'all' : role === 'store' ? 'assistive' : 'ict'
    const maintenanceRequest = role === 'store'
      ? Promise.resolve({ maintenance: [] })
      : fetch('/api/ict-maintenance', { cache: 'no-store' }).then(readDashboardJson)
    Promise.all([
      fetch(`/api/assets?type=${inventoryType}`, { cache: 'no-store' }).then(readDashboardJson),
      maintenanceRequest,
    ])
      .then(([assetPayload, maintenancePayload]) => {
        if (!Array.isArray(assetPayload.assets) || !assetPayload.assets.every(isDashboardAsset)) {
          throw new Error('The inventory service returned invalid dashboard data.')
        }
        if (!Array.isArray(maintenancePayload.maintenance) || !maintenancePayload.maintenance.every(isDashboardMaintenance)) {
          throw new Error('The maintenance service returned invalid dashboard data.')
        }
        if (!active) return

        const statusLabels: Record<DashboardAsset['status'], string> = {
          in_stock: 'In stock',
          assigned: 'Assigned',
          in_repair: 'In repair',
          maintenance: 'Maintenance',
          retired: 'Retired',
        }
        const toDashboardRow = (asset: DashboardAsset): Row => ({
          id: asset.assetTag,
          asset: asset.name,
          inventory: asset.inventoryType === 'ict' ? 'ICT' : 'Assistive',
          category: asset.category,
          assignedTo: asset.assignedTo ?? '',
          location: asset.location ?? '',
          serial: asset.serialNumber ?? '',
          status: statusLabels[asset.status],
          updated: asset.updatedAt.slice(0, 10),
        })
        setAssets(assetPayload.assets.filter((asset) => asset.inventoryType === 'assistive').map(toDashboardRow))
        setICTAssets(assetPayload.assets.filter((asset) => asset.inventoryType === 'ict').map(toDashboardRow))
        setICTMaintenance(maintenancePayload.maintenance.map((record) => ({
          schedule: `ICT-MNT-${String(record.id).padStart(5, '0')}`,
          device: record.assetName,
          assignedTo: record.assignedTo ?? '',
          location: record.location ?? '',
          due: record.scheduledDate,
          year: String(record.scheduleYear),
          halfYear: String(record.halfYear),
          status: record.status === 'completed' ? 'Completed' : record.status === 'overdue' ? 'Overdue' : 'Scheduled',
          asset: record.assetTag,
        })))
      })
      .catch((cause: unknown) => {
        if (active) setDashboardError(cause instanceof Error ? cause.message : 'Dashboard data could not be loaded.')
      })
      .finally(() => {
        if (active) setDashboardLoading(false)
      })

    return () => { active = false }
  }, [role])

  const pageRows: Record<Exclude<Section, 'overview' | 'reports' | 'settings' | 'support-inbox'>, [Row[], (rows: Row[]) => void]> = {
    assets: [role === 'admin' ? [...assets, ...ictAssets] : assets, setAssets], 'ict-assets': [ictAssets, setICTAssets], 'ict-maintenance': [ictMaintenance, setICTMaintenance], schools: [schools, setSchools], distributions: [distributions, setDistributions], repairs: [repairs, setRepairs], maintenance: [maintenance, setMaintenance], locations: [locations, setLocations],
  }
  const handleAction = () => {
    if (section === 'settings') { setNotice('Settings saved for this preview'); window.setTimeout(() => setNotice(''), 2800); return }
    setFormData({}); setFormOpen(true)
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const time = new Date().toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' })
    if (section === 'assets') setAssets([{ id: `KISE-AD-${String(assets.length + 249).padStart(4, '0')}`, asset: formData['Asset name'], category: formData.Category, school: formData['Assigned school'], county: formData.County, status: 'In use', updated: time }, ...assets])
    if (section === 'ict-assets') setICTAssets([{ id: `KISE-ICT-${String(ictAssets.length + 148).padStart(4, '0')}`, asset: formData['Device name'], category: formData['Device type'], school: `KISE HQ · ${formData['Office/location']}`, county: 'Nairobi', assignedTo: formData['Assigned staff member'], location: formData['Office/location'], serial: formData['Serial number'], warranty: formData['Warranty expiry date'], status: 'Assigned', updated: time }, ...ictAssets])
    if (section === 'ict-maintenance') setICTMaintenance([{ schedule: `ICT-MNT-${String(ictMaintenance.length + 63).padStart(4, '0')}`, device: formData['Device name'], assignedTo: formData['Assigned staff member'], location: formData['Office/location'], due: formData['Service due date'], service: 'Preventive ICT maintenance', status: 'Scheduled', asset: formData['Asset ID'] }, ...ictMaintenance])
    if (section === 'schools') setSchools([{ school: formData['School name'], code: formData['School code'], county: formData.County, contact: formData['Contact person'], assets: '0', status: 'Active' }, ...schools])
    if (section === 'distributions') setDistributions([{ reference: `DST-2026-${String(distributions.length + 419).padStart(4, '0')}`, device: formData['Device and quantity'], school: formData['Assigned school'], county: formData.County, date: formData['Dispatch date'], status: 'In transit' }, ...distributions])
    if (section === 'repairs') setRepairs([{ ticket: `REP-2026-${String(repairs.length + 87).padStart(4, '0')}`, device: formData['Device name'], asset: formData['Asset ID'], school: formData.School, reported: time, status: 'Assessment', issue: formData['Issue reported'] }, ...repairs])
    if (section === 'maintenance') setMaintenance([{ schedule: `MNT-2026-${String(maintenance.length + 242).padStart(4, '0')}`, device: formData['Device name'], asset: formData['Asset ID'], school: formData.School, due: formData['Service due date'], type: 'Preventive service', status: 'Scheduled' }, ...maintenance])
    if (section === 'locations') setLocations([{ asset: formData['Asset ID'], id: formData['Asset ID'], school: formData.School, county: formData.County, location: formData['Location note'], tracking: 'Needs geotag', ping: 'Not yet synced' }, ...locations])
    setFormOpen(false); setNotice(`${pageDetails[section as Exclude<Section, 'overview'>].title} record added`); window.setTimeout(() => setNotice(''), 2800)
  }

  const navToSection = (href: string) => href === '/' ? 'overview' : href.slice(1) as Section
  const roleHref = (href: string) => href
  const heading = section === 'overview'
    ? { title: profile.greeting, description: profile.description, action: role === 'ict' ? 'Add ICT device' : role === 'store' ? 'Register a device' : 'Register an asset' }
    : pageDetails[section]
  const onPageAction = () => section === 'overview' ? router.push(roleHref(role === 'ict' ? '/ict-assets' : '/assets')) : handleAction()
  const signOut = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
    } finally {
      router.replace('/login')
      router.refresh()
    }
  }

  return <div className="app-shell">
    <aside className="sidebar"><Link className="brand" href={roleHref('/')} aria-label="KISE Asset Management home"><img className="brand-logo" src="/images/kise-logo.png" alt="" /><div><strong>KISE</strong><span>ASSET MANAGEMENT</span></div></Link><div className="workspace-label">WORKSPACE</div><button className="workspace-switch"><span className="workspace-dot" /> {role === 'store' ? 'Assistive Devices Unit' : role === 'ict' ? 'Institutional ICT' : 'Kenya Institute of Special Education'} <ChevronDown size={14} /></button><nav aria-label="Main navigation"><div className="nav-label">{role === 'admin' ? 'MANAGE' : role === 'store' ? 'ASSISTIVE DEVICES' : 'INSTITUTIONAL ICT'}</div>{roleNavigation[role].map(({ label, href, icon: Icon, count }) => <Link key={href} href={roleHref(href)} aria-current={navToSection(href) === section ? 'page' : undefined} className={`nav-item ${navToSection(href) === section ? 'active' : ''}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{count && <small>{getNavigationCount(role, href, count, dashboardLoading, dashboardError, ictAssets, ictMaintenance)}</small>}</Link>)}{role === 'admin' && <><div className="nav-label nav-label-spaced">ORGANIZATION</div><Link href={roleHref('/settings')} aria-current={section === 'settings' ? 'page' : undefined} className={`nav-item ${section === 'settings' ? 'active' : ''}`}><Settings2 size={17} strokeWidth={1.8} /><span>Settings</span></Link><Link href={roleHref('/support-inbox')} aria-current={section === 'support-inbox' ? 'page' : undefined} className={`nav-item ${section === 'support-inbox' ? 'active' : ''}`}><MessageSquareText size={17} strokeWidth={1.8} /><span>Support inbox</span></Link></>}</nav><div className="sidebar-bottom">{role !== 'admin' && <SupportRequestForm />}<button className="profile"><div className="avatar">{profile.initials}</div><div className="profile-copy"><strong>{profile.name}</strong><span>{profile.title}</span></div><MoreHorizontal size={18} /></button></div></aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} /><strong>{sectionTitle}</strong></div><div className="top-actions"><span className="role-pill">{role === 'admin' ? 'ADMIN' : role === 'store' ? 'STORE / FACTORY' : 'ICT'}</span><label className="search-box"><Search size={16} /><input aria-label="Search this page" placeholder="Search records..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd><Command size={11} /> K</kbd></label><button className="icon-button notification" aria-label="Notifications"><Bell size={18} /><i /></button><button className="signout-button" type="button" onClick={signOut}><LogOut size={15} /><span>Sign out</span></button><div className="top-avatar" aria-label={`Signed in as ${profile.name}`}>{profile.initials}</div></div></header>
      <div className="page-content"><div className={`welcome-row ${section === 'overview' ? 'overview-hero' : 'module-hero'}`}><div><div className="eyebrow"><span className="live-dot" />{section === 'overview' ? greetingDate : 'KENYA INSTITUTE OF SPECIAL EDUCATION'}</div><h1>{heading.title}</h1><p>{heading.description}</p></div>{section !== 'assets' && section !== 'ict-assets' && section !== 'ict-maintenance' && section !== 'repairs' && section !== 'reports' && section !== 'support-inbox' && <button className="primary-button" onClick={onPageAction}><Plus size={17} /> {heading.action}</button>}{section === 'overview' && <div className="hero-art" role="img" aria-label="Teacher and learner using a braille note-taker in an inclusive classroom" />}</div>
        {section === 'overview'
          ? <Overview role={role} assets={assets} ictAssets={ictAssets} ictMaintenance={ictMaintenance} summaryLoading={dashboardLoading} summaryError={dashboardError} search={query} goTo={(destination) => router.push(roleHref(destination === 'overview' ? '/' : `/${destination}`))} />
          : section === 'support-inbox'
            ? <SupportInbox search={query} />
            : section === 'assets' || section === 'ict-assets'
            ? <InventoryManager role={role} section={section} />
            : section === 'ict-maintenance'
              ? <ICTMaintenanceManager search={query} />
              : section === 'repairs'
                ? <RepairsManager search={query} />
                : section === 'reports'
                  ? role === 'store' ? <div className="inventory-alert" role="alert">Reports are unavailable for this account.</div> : <ReportsManager role={role} />
                  : section === 'settings'
                    ? <PageView section={section} rows={role === 'ict' ? ictAssets : role === 'admin' ? [...assets, ...ictAssets] : assets} setRows={role === 'ict' ? setICTAssets : setAssets} search={query} onAction={onPageAction} />
                    : <PageView section={section} rows={pageRows[section][0]} setRows={pageRows[section][1]} search={query} onAction={onPageAction} />}
        <footer className="page-footer"><span>Kenya Institute of Special Education <span className="footer-dot">·</span> Internal use only</span><span><button onClick={() => setNotice('KISE Asset Management · version 1.0')}>About this system</button></span></footer>
      </div>
    </main>
    {formOpen && section !== 'overview' && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="asset-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><span className="modal-kicker">KISE RECORD</span><h2 id="modal-title">{pageDetails[section].action}</h2><p>Enter the details to add this record to the preview.</p></div><button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close dialog"><X size={18} /></button></div><form onSubmit={submitForm}>{pageDetails[section].fields.map((field) => <label key={field}>{field}{field === 'Category' || field === 'Device type' ? <select required value={formData[field] || (field === 'Device type' ? 'Laptop' : 'Mobility aid')} onChange={(event) => setFormData({ ...formData, [field]: event.target.value })}>{(field === 'Device type' ? ['Laptop', 'Desktop', 'Printer', 'Network equipment', 'Projector', 'Other ICT device'] : ['Mobility aid', 'Braille technology', 'Communication aid', 'Other device']).map((option) => <option key={option}>{option}</option>)}</select> : <input required type={field.toLowerCase().includes('date') ? 'date' : 'text'} value={formData[field] || ''} onChange={(event) => setFormData({ ...formData, [field]: event.target.value })} placeholder={field === 'Asset ID' ? 'e.g. KISE-ICT-0148' : `Enter ${field.toLowerCase()}`} />}</label>)}{section === 'locations' && <div className="modal-note"><MapPin size={15} /> Use an approximate school location for this preview; secure exact coordinates in production.</div>}<div className="modal-actions"><button type="button" className="outline-button" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="primary-button"><Check size={16} /> Save record</button></div></form></section></div>}
    {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </div>
}
