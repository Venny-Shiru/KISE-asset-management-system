'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState, type FormEvent } from 'react'
import type { AuthenticatedUser } from '@/lib/php-auth'
import {
  Activity, ArrowRight, Bell, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, Download,
  Filter, LayoutDashboard, MapPin, MoreHorizontal, Package, Plus, Search, Settings2,
  ShieldCheck, Truck, Wrench, X, School, ClipboardList, RadioTower, FileBarChart, Monitor, LogOut,
} from 'lucide-react'

type Row = Record<string, string>
export type Role = 'admin' | 'store' | 'ict'
export type Section = 'overview' | 'assets' | 'schools' | 'distributions' | 'repairs' | 'maintenance' | 'locations' | 'reports' | 'settings' | 'ict-assets' | 'ict-maintenance'
type NavigationItem = { label: string; href: string; icon: typeof LayoutDashboard; count?: string }

const navigation: NavigationItem[] = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'All assets', href: '/assets', icon: Package, count: '1,722' },
  { label: 'Distributions', href: '/distributions', icon: Truck },
  { label: 'Repairs & service', href: '/repairs', icon: Wrench, count: '12' },
  { label: 'Maintenance', href: '/maintenance', icon: CalendarDays, count: '28' },
  { label: 'Locations', href: '/locations', icon: MapPin },
  { label: 'Reports', href: '/reports', icon: FileBarChart },
  { label: 'Schools', href: '/schools', icon: School },
]

const roleNavigation: Record<Role, NavigationItem[]> = {
  admin: navigation,
  store: navigation.filter(({ href }) => ['/', '/assets', '/distributions', '/repairs', '/maintenance', '/locations', '/schools'].includes(href)).map((item) => item.href === '/assets' ? { ...item, label: 'Assistive devices', count: '1,284' } : item),
  ict: [
    { label: 'Overview', href: '/', icon: LayoutDashboard },
    { label: 'ICT inventory', href: '/ict-assets', icon: Monitor, count: '438' },
    { label: 'Maintenance', href: '/ict-maintenance', icon: Wrench, count: '21' },
    { label: 'Reports', href: '/reports', icon: FileBarChart },
  ],
}

const roleProfiles: Record<Role, { name: string; initials: string; title: string; greeting: string; description: string }> = {
  admin: { name: 'Jane Mwangi', initials: 'JM', title: 'System administrator', greeting: 'Good morning, Jane', description: 'A clear view of assistive and ICT assets across KISE.' },
  store: { name: 'Peter Mwangi', initials: 'PM', title: 'Assistive devices · Store', greeting: 'Good morning, Peter', description: 'Manage assistive devices from the store to schools and service centres.' },
  ict: { name: 'Grace Njeri', initials: 'GN', title: 'ICT equipment · KISE', greeting: 'Good morning, Grace', description: 'Keep KISE computers, network equipment and shared technology ready for staff.' },
}

const initialAssets: Row[] = [
  { id: 'KISE-AD-0248', asset: 'Braille note taker', category: 'Braille technology', school: 'Thika School for the Blind', county: 'Kiambu', status: 'In use', updated: '12 Nov 2026' },
  { id: 'KISE-AD-0247', asset: 'Manual wheelchair', category: 'Mobility aid', school: 'Joytown Special School', county: 'Kiambu', status: 'In use', updated: '11 Nov 2026' },
  { id: 'KISE-AD-0246', asset: 'Braille note taker', category: 'Braille technology', school: 'Kibos School for the Blind', county: 'Kisumu', status: 'In repair', updated: '09 Nov 2026' },
  { id: 'KISE-AD-0245', asset: 'Assistive tablet', category: 'Communication aid', school: 'Mombasa School for the Deaf', county: 'Mombasa', status: 'In use', updated: '08 Nov 2026' },
  { id: 'KISE-AD-0244', asset: 'Powered wheelchair', category: 'Mobility aid', school: 'St. Lucy School for the Visually Impaired', county: 'Meru', status: 'Maintenance due', updated: '06 Nov 2026' },
  { id: 'KISE-AD-0243', asset: 'Refreshable braille display', category: 'Braille technology', school: 'Kisii School for the Deaf', county: 'Kisii', status: 'In use', updated: '04 Nov 2026' },
]
const initialICTAssets: Row[] = [
  { id: 'KISE-ICT-0147', asset: 'HP ProBook 440 G10', category: 'Laptop', school: 'KISE HQ · Finance', county: 'Nairobi', assignedTo: 'Mary Wanjiku', location: 'Finance office', serial: '5CD3129K4X', warranty: '04 Jun 2027', status: 'Assigned', updated: '16 Nov 2026' },
  { id: 'KISE-ICT-0146', asset: 'Dell OptiPlex 7010', category: 'Desktop', school: 'KISE HQ · Records', county: 'Nairobi', assignedTo: 'David Otieno', location: 'Records office', serial: 'CN0P7010-88', warranty: '18 Feb 2027', status: 'Assigned', updated: '15 Nov 2026' },
  { id: 'KISE-ICT-0145', asset: 'Epson EcoTank L6290', category: 'Printer', school: 'KISE HQ · Registry', county: 'Nairobi', assignedTo: 'Shared device', location: 'Main registry', serial: 'X8JQ410217', warranty: '11 Dec 2026', status: 'Warranty expiring', updated: '13 Nov 2026' },
  { id: 'KISE-ICT-0144', asset: 'Cisco Catalyst 9200', category: 'Network equipment', school: 'KISE HQ · ICT', county: 'Nairobi', assignedTo: 'ICT team', location: 'Server room', serial: 'FCW2638L0A1', warranty: '21 Aug 2028', status: 'In service', updated: '12 Nov 2026' },
  { id: 'KISE-ICT-0143', asset: 'Lenovo ThinkPad E14', category: 'Laptop', school: 'KISE HQ · Training', county: 'Nairobi', assignedTo: 'Peter Kamau', location: 'Training room 2', serial: 'PF4A82ZQ', warranty: '03 May 2027', status: 'Maintenance due', updated: '10 Nov 2026' },
]
const initialSchools: Row[] = [
  { school: 'Thika School for the Blind', code: 'SCH-0142', county: 'Kiambu', contact: 'School administrator', assets: '84', status: 'Active' },
  { school: 'Joytown Special School', code: 'SCH-0118', county: 'Kiambu', contact: 'Head teacher', assets: '72', status: 'Active' },
  { school: 'Kibos School for the Blind', code: 'SCH-0325', county: 'Kisumu', contact: 'School administrator', assets: '59', status: 'Active' },
  { school: 'Mombasa School for the Deaf', code: 'SCH-0204', county: 'Mombasa', contact: 'Head teacher', assets: '63', status: 'Active' },
  { school: 'St. Lucy School for the Visually Impaired', code: 'SCH-0271', county: 'Meru', contact: 'School administrator', assets: '48', status: 'Active' },
]
const initialDistributions: Row[] = [
  { reference: 'DST-2026-0418', device: 'Manual wheelchairs · 8 units', school: 'Joytown Special School', county: 'Kiambu', date: '12 Nov 2026', status: 'Delivered' },
  { reference: 'DST-2026-0417', device: 'Braille note takers · 4 units', school: 'Thika School for the Blind', county: 'Kiambu', date: '10 Nov 2026', status: 'In transit' },
  { reference: 'DST-2026-0416', device: 'Assistive tablets · 12 units', school: 'Mombasa School for the Deaf', county: 'Mombasa', date: '08 Nov 2026', status: 'Delivered' },
  { reference: 'DST-2026-0415', device: 'Powered wheelchairs · 3 units', school: 'Kibos School for the Blind', county: 'Kisumu', date: '04 Nov 2026', status: 'Delivered' },
]
const initialRepairs: Row[] = [
  { ticket: 'REP-2026-0086', device: 'Braille note taker', asset: 'KISE-AD-0246', school: 'Kibos School for the Blind', reported: '09 Nov 2026', status: 'Awaiting parts' },
  { ticket: 'REP-2026-0085', device: 'Manual wheelchair', asset: 'KISE-AD-0192', school: 'Joytown Special School', reported: '08 Nov 2026', status: 'Assessment' },
  { ticket: 'REP-2026-0084', device: 'Powered wheelchair', asset: 'KISE-AD-0168', school: 'Thika School for the Blind', reported: '06 Nov 2026', status: 'In repair' },
  { ticket: 'REP-2026-0083', device: 'Braille display', asset: 'KISE-AD-0179', school: 'Kisii School for the Deaf', reported: '04 Nov 2026', status: 'Awaiting parts' },
]
const initialMaintenance: Row[] = [
  { schedule: 'MNT-2026-0241', device: 'Powered wheelchair', asset: 'KISE-AD-0244', school: 'St. Lucy School for the Visually Impaired', due: '18 Nov 2026', type: 'Quarterly service', status: 'Overdue' },
  { schedule: 'MNT-2026-0240', device: 'Braille note taker', asset: 'KISE-AD-0208', school: 'Thika School for the Blind', due: '20 Nov 2026', type: 'Preventive check', status: 'Due soon' },
  { schedule: 'MNT-2026-0239', device: 'Manual wheelchair', asset: 'KISE-AD-0124', school: 'Joytown Special School', due: '24 Nov 2026', type: 'Safety inspection', status: 'Scheduled' },
  { schedule: 'MNT-2026-0238', device: 'Assistive tablet', asset: 'KISE-AD-0224', school: 'Mombasa School for the Deaf', due: '27 Nov 2026', type: 'Software update', status: 'Scheduled' },
]
const initialICTMaintenance: Row[] = [
  { schedule: 'ICT-MNT-0062', device: 'Lenovo ThinkPad E14', assignedTo: 'Peter Kamau', location: 'Training room 2', due: '18 Nov 2026', service: 'Security patch & cleanup', status: 'Overdue', asset: 'KISE-ICT-0143' },
  { schedule: 'ICT-MNT-0061', device: 'Epson EcoTank L6290', assignedTo: 'Shared device', location: 'Main registry', due: '22 Nov 2026', service: 'Print head service', status: 'Due soon', asset: 'KISE-ICT-0145' },
  { schedule: 'ICT-MNT-0060', device: 'HP ProBook 440 G10', assignedTo: 'Mary Wanjiku', location: 'Finance office', due: '26 Nov 2026', service: 'Battery health check', status: 'Scheduled', asset: 'KISE-ICT-0147' },
  { schedule: 'ICT-MNT-0059', device: 'Dell OptiPlex 7010', assignedTo: 'David Otieno', location: 'Records office', due: '30 Nov 2026', service: 'Preventive maintenance', status: 'Scheduled', asset: 'KISE-ICT-0146' },
]
const initialLocations: Row[] = [
  { asset: 'Powered wheelchair', id: 'KISE-AD-0244', school: 'St. Lucy School for the Visually Impaired', county: 'Meru', location: 'School workshop', tracking: 'SIM connected', ping: 'Today, 09:42' },
  { asset: 'Braille note taker', id: 'KISE-AD-0238', school: 'Thika School for the Blind', county: 'Kiambu', location: 'Main resource room', tracking: 'SIM connected', ping: 'Today, 08:15' },
  { asset: 'Communication device', id: 'KISE-AD-0217', school: 'Kibos School for the Blind', county: 'Kisumu', location: 'Location missing', tracking: 'Needs geotag', ping: 'No location' },
  { asset: 'Powered wheelchair', id: 'KISE-AD-0198', school: 'Mombasa School for the Deaf', county: 'Mombasa', location: 'Therapy unit', tracking: 'SIM connected', ping: 'Yesterday, 16:30' },
]

const pageDetails: Record<Exclude<Section, 'overview'>, { title: string; description: string; action: string; fields: string[] }> = {
  assets: { title: 'All assets', description: 'Register, assign and track assistive devices across schools.', action: 'Register an asset', fields: ['Asset name', 'Category', 'Assigned school', 'County'] },
  'ict-assets': { title: 'ICT asset register', description: 'Track KISE computers, printers and network equipment by custodian, serial and warranty.', action: 'Add ICT device', fields: ['Device name', 'Device type', 'Assigned staff member', 'Office/location', 'Serial number', 'Warranty expiry date'] },
  'ict-maintenance': { title: 'ICT maintenance', description: 'Plan service, security updates and warranty follow-up for institutional ICT equipment.', action: 'Schedule ICT service', fields: ['Device name', 'Asset ID', 'Assigned staff member', 'Office/location', 'Service due date'] },
  schools: { title: 'Schools', description: 'Manage school contacts, counties and assigned device inventory.', action: 'Add a school', fields: ['School name', 'School code', 'County', 'Contact person'] },
  distributions: { title: 'Distributions', description: 'Follow assistive devices from allocation through delivery.', action: 'Record distribution', fields: ['Device and quantity', 'Assigned school', 'County', 'Dispatch date'] },
  repairs: { title: 'Repairs & service', description: 'Log faults, follow repair progress and keep a complete service history.', action: 'Log a repair', fields: ['Device name', 'Asset ID', 'School', 'Issue reported'] },
  maintenance: { title: 'Maintenance', description: 'Plan preventive servicing and follow overdue maintenance.', action: 'Schedule maintenance', fields: ['Device name', 'Asset ID', 'School', 'Service due date'] },
  locations: { title: 'Locations', description: 'Review geotag coverage and SIM-enabled location check-ins for high-value devices.', action: 'Add a location', fields: ['Asset ID', 'School', 'County', 'Location note'] },
  reports: { title: 'Reports', description: 'Review inventory, distribution, repair and maintenance summaries.', action: 'Export asset list', fields: [] },
  settings: { title: 'Settings', description: 'Organization profile, user access and asset tracking preferences.', action: 'Save settings', fields: [] },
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

function Overview({ role, assets, search, goTo }: { role: Role; assets: Row[]; search: string; goTo: (section: Section) => void }) {
  const metrics: [string, string, string, typeof Package, string][] = role === 'ict'
    ? [['ICT devices', '438', 'In the institutional register', Monitor, 'green'], ['Assigned', '364', 'Across KISE offices', Package, 'blue'], ['Service due', '21', 'Next 30 days', Wrench, 'amber'], ['Warranty watch', '3', 'Expiring this quarter', CalendarDays, 'rose']]
    : role === 'admin'
      ? [['All asset records', '1,722', 'Assistive + ICT portfolios', Package, 'green'], ['Assistive devices', '1,284', 'At schools and in store', Truck, 'blue'], ['ICT equipment', '438', 'Across KISE offices', Monitor, 'amber'], ['Service due', '37', 'Across both portfolios', CalendarDays, 'rose']]
      : [['Assistive devices', '1,284', '8.2% more than last month', Package, 'green'], ['At schools', '1,146', 'Across 34 counties', Truck, 'blue'], ['Under repair', '12', '4 awaiting parts or assessment', Wrench, 'amber'], ['Maintenance due', '28', '7 overdue for servicing', CalendarDays, 'rose']]
  const segments = role === 'admin'
    ? [['Assistive devices', '1,284', '74%', 'dot-teal'], ['ICT equipment', '438', '26%', 'dot-blue']]
    : role === 'ict'
      ? [['Laptops', '218', '50%', 'dot-teal'], ['Desktops', '104', '24%', 'dot-blue'], ['Printers', '48', '11%', 'dot-purple'], ['Network & AV', '68', '15%', 'dot-sand']]
      : [['Mobility aids', '486', '38%', 'dot-teal'], ['Braille technology', '372', '29%', 'dot-blue'], ['Communication aids', '244', '19%', 'dot-purple'], ['Other devices', '182', '14%', 'dot-sand']]
  const attention: [string, string, string, Section, string, typeof Wrench][] = role === 'ict'
    ? [['3 warranties expiring soon', 'Renewal review · next 30 days', '3', 'ict-assets', 'amber', CalendarDays], ['21 services due', 'Across the next month', '21', 'ict-maintenance', 'rose', CalendarDays], ['1 service overdue', 'Training room 2 · security update', '1', 'ict-maintenance', 'blue', Wrench]]
    : [['4 repairs awaiting parts', role === 'admin' ? 'Assistive devices · oldest 12 days' : 'Oldest request · 12 days ago', '4', 'repairs', 'amber', Wrench], ['7 maintenance overdue', role === 'admin' ? 'Across assistive and ICT devices' : 'Across 5 schools', '7', 'maintenance', 'rose', CalendarDays], ['3 devices not geotagged', 'High-value items · SIM enabled', '3', 'locations', 'blue', MapPin]]
  const total = role === 'admin' ? '1,722' : role === 'ict' ? '438' : '1,284'
  const chartStyle = role === 'admin'
    ? { background: 'conic-gradient(#2c9271 0 74%, #5c8bb9 74% 100%)' }
    : role === 'ict'
      ? { background: 'conic-gradient(#2c9271 0 50%, #5c8bb9 50% 74%, #9879b9 74% 85%, #d7b270 85% 100%)' }
      : undefined
  const focusSection: Section = role === 'ict' ? 'ict-assets' : 'assets'
  return <>
    <section className="stats-grid" aria-label={`${role} asset summary`}>
      {metrics.map(([label, value, note, Icon, tone]) => <Metric key={label} label={label} value={value} note={note} icon={Icon} tone={tone} />)}
    </section>
    <section className="content-grid">
      <article className="panel overview-panel"><div className="panel-heading"><div><h2>{role === 'admin' ? 'Portfolio overview' : role === 'ict' ? 'ICT inventory mix' : 'Distribution overview'}</h2><p>{role === 'admin' ? 'Two asset portfolios · one institutional view' : role === 'ict' ? 'Equipment by type across KISE' : 'Assistive devices by category'}</p></div><button className="select-button" onClick={() => goTo(role === 'ict' ? 'ict-assets' : role === 'admin' ? 'assets' : 'distributions')}>This year <ChevronDown size={14} /></button></div><div className="distribution-body"><div className="donut-wrap"><div className="donut" style={chartStyle}><div className="donut-center"><strong>{total}</strong><span>Total assets</span></div></div></div><div className="legend-list">{segments.map(([label, value, share, tone]) => <div className="legend-row" key={label}><span className="legend-name"><i className={`legend-dot ${tone}`} />{label}</span><strong>{value} <small>{share}</small></strong></div>)}</div></div><div className="panel-divider" /><div className="distribution-footer"><span><i className="tiny-dot green-dot" />{role === 'ict' ? 'KISE institutional equipment' : role === 'admin' ? 'Two coordinated workspaces' : '34 counties reached'}</span><button onClick={() => goTo(role === 'ict' ? 'ict-assets' : 'distributions')}>{role === 'ict' ? 'Open ICT register' : 'View distributions'} <ArrowRight size={14} /></button></div></article>
      <article className="panel attention-panel"><div className="panel-heading"><div><h2>Needs attention</h2><p>{role === 'ict' ? 'Keep staff equipment secure and available' : 'Items that may need your action'}</p></div><button className="more-button" aria-label="More attention options"><MoreHorizontal size={19} /></button></div><div className="attention-list">{attention.map(([title, note, count, destination, tone, Icon]) => <button className="attention-item" key={title} onClick={() => goTo(destination)}><div className={`attention-icon ${tone}`}><Icon size={16} /></div><div className="attention-copy"><strong>{title}</strong><span>{note}</span></div><span className={`${tone}-count attention-count`}>{count}</span><ChevronRight size={15} /></button>)}</div><div className="attention-footer"><Clock3 size={14} /> Last synced 8 minutes ago <span>·</span><button>Sync now</button></div></article>
    </section>
    <section className="panel assets-panel"><div className="assets-heading"><div><h2>{role === 'ict' ? 'Recently updated ICT devices' : role === 'admin' ? 'Recent activity across both portfolios' : 'Recently updated assistive devices'}</h2><p>{role === 'ict' ? 'Custodian, office, serial and service status at a glance.' : role === 'admin' ? 'A combined view of the latest assistive and institutional ICT records.' : 'A quick look at the latest activity across your school inventory.'}</p></div><button className="outline-button" onClick={() => goTo(focusSection)}>View {role === 'ict' ? 'ICT register' : 'all assets'} <ArrowRight size={14} /></button></div><DataTable rows={assets.slice(0, 5)} columns={role === 'ict' ? ['Asset', 'Category', 'Assigned to', 'Location', 'Status', 'Updated'] : ['Asset', 'Assigned school', 'County', 'Status', 'Updated']} search={search} /></section>
  </>
}

function PageView({ section, rows, setRows, search, onAction, role }: { section: Exclude<Section, 'overview'>; rows: Row[]; setRows: (rows: Row[]) => void; search: string; onAction: () => void; role: Role }) {
  const details = pageDetails[section]
  const [filter, setFilter] = useState('All records')
  const [toast, setToast] = useState('')
  const reportCards: [string, string][] = role === 'ict' ? [['ICT device register', 'Computers, printers, serials, custodians and warranties'], ['Warranty watch', 'Devices approaching warranty expiry'], ['ICT maintenance', 'Service, security patch and update history'], ['Staff assignments', 'Equipment issued across KISE offices']] : role === 'admin' ? [['Combined portfolio', 'Assistive and institutional ICT inventory'], ['Assistive device register', 'School allocation and current status'], ['ICT device register', 'Institutional equipment and warranty details'], ['Service overview', 'Repair and maintenance status across both portfolios']] : [['Asset register', 'Inventory, category, status and assigned school'], ['Distribution summary', 'Dispatch, delivery and county allocation history'], ['Repair history', 'Reported faults, parts and service status'], ['Maintenance schedule', 'Upcoming and overdue preventive maintenance']]
  const columns: Record<Exclude<Section, 'overview'>, string[]> = {
    assets: ['Asset', 'Category', 'Assigned school', 'County', 'Status', 'Updated'],
    'ict-assets': ['Asset', 'Category', 'Assigned to', 'Location', 'Serial number', 'Warranty', 'Status', 'Updated'],
    'ict-maintenance': ['Schedule', 'Device', 'Assigned to', 'Location', 'Due', 'Service', 'Status'],
    schools: ['School', 'Code', 'County', 'Contact', 'Assets', 'Status'],
    distributions: ['Reference', 'Device', 'School', 'County', 'Date', 'Status'],
    repairs: ['Ticket', 'Device', 'Asset', 'School', 'Reported', 'Status'],
    maintenance: ['Schedule', 'Device', 'Asset', 'School', 'Due', 'Status'],
    locations: ['Asset', 'ID', 'School', 'County', 'Location', 'Tracking'],
    reports: ['Report', 'Description', 'Period', 'Last generated', 'Owner'],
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

  if (section === 'reports') return <>
    <section className="stats-grid"><Metric label={role === 'ict' ? 'ICT devices' : 'Assets in register'} value={role === 'ict' ? '438' : role === 'admin' ? '1,722' : '1,284'} note="Current inventory" icon={role === 'ict' ? Monitor : Package} tone="green" /><Metric label={role === 'ict' ? 'Assigned to staff' : 'Devices distributed'} value={role === 'ict' ? '364' : '1,146'} note={role === 'ict' ? 'Across KISE offices' : 'Across 34 counties'} icon={Truck} tone="blue" /><Metric label={role === 'ict' ? 'Service due' : 'Open repair cases'} value={role === 'ict' ? '21' : '12'} note={role === 'ict' ? 'Next 30 days' : '4 waiting for parts'} icon={Wrench} tone="amber" /><Metric label={role === 'ict' ? 'Warranty watch' : 'Service compliance'} value={role === 'ict' ? '3' : '87%'} note={role === 'ict' ? 'Expiring this quarter' : 'Due maintenance completed'} icon={role === 'ict' ? ShieldCheck : Activity} tone="rose" /></section>
    <section className="panel assets-panel"><div className="assets-heading"><div><h2>Available reports</h2><p>Select a report to export a CSV file from the current demonstration dataset.</p></div></div><div className="report-grid">{reportCards.map(([title, description]) => <article className="report-card" key={title}><div className="report-icon"><FileBarChart size={17} /></div><h3>{title}</h3><p>{description}</p><button className="outline-button" onClick={() => { const csv = [Object.keys(rows[0] || {}).join(','), ...rows.map((row) => Object.values(row).map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))].join('\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = `${title.toLowerCase().replaceAll(' ', '-')}.csv`; link.click(); URL.revokeObjectURL(url) }}><Download size={14} /> Export CSV</button></article>)}</div></section>
    <section className="panel info-panel"><ShieldCheck size={18} /><div><strong>Report access</strong><p>Exports include the current sample records shown in this preview. Connect the production database to generate organization-wide reports.</p></div></section>
  </>

  if (section === 'settings') return <>
    <section className="panel settings-panel"><div className="settings-section"><div><h2>Organization profile</h2><p>Used on reports and distribution records.</p></div><div className="settings-fields"><label>Organization name<input defaultValue="Kenya Institute of Special Education" /></label><label>Country<select defaultValue="Kenya"><option>Kenya</option></select></label><label>Default currency<select defaultValue="KES"><option>KES — Kenyan shilling</option></select></label></div></div><div className="settings-section"><div><h2>Asset tracking</h2><p>Set internal defaults for high-value device location monitoring.</p></div><div className="settings-fields"><label>Location update interval<select defaultValue="Daily"><option>Daily</option><option>Weekly</option><option>Monthly</option></select></label><label>Location review contact<input defaultValue="Asset administrator" /></label></div></div><div className="settings-section"><div><h2>Repair notifications</h2><p>Choose when administrators should be alerted.</p></div><div className="settings-fields"><label>Repair escalation<select defaultValue="After 7 days"><option>After 7 days</option><option>After 14 days</option><option>After 30 days</option></select></label><label>Maintenance reminders<select defaultValue="30 days before due"><option>30 days before due</option><option>14 days before due</option><option>7 days before due</option></select></label></div></div><div className="settings-footer"><span>Changes apply to this preview only.</span><button className="primary-button" onClick={() => onAction()}><Check size={15} /> Save settings</button></div></section>
    <section className="panel info-panel"><ShieldCheck size={18} /><div><strong>Access control</strong><p>User roles and audit logs should be configured with the production PHP/MySQL deployment before real school or device data is entered.</p></div></section>
  </>

  const summary: Record<Exclude<Section, 'overview' | 'reports' | 'settings'>, { metrics: [string, string, string, typeof Package, string][]; filterOptions: string[] }> = {
    assets: { metrics: [['Total devices', '1,284', 'Across all categories', Package, 'green'], ['Assigned', '1,146', 'At schools', School, 'blue'], ['In repair', '12', 'Open service tickets', Wrench, 'amber'], ['Maintenance due', '28', 'Next 30 days', CalendarDays, 'rose']], filterOptions: ['All records', 'In use', 'In repair', 'Maintenance due'] },
    schools: { metrics: [['Partner schools', '342', 'In 34 counties', School, 'green'], ['Assets assigned', '1,146', 'Across active schools', Package, 'blue'], ['Counties reached', '34', 'Of 47 counties', MapPin, 'amber'], ['Awaiting review', '8', 'School records', ClipboardList, 'rose']], filterOptions: ['All records', 'Active'] },
    distributions: { metrics: [['This year', '186', 'Distribution records', Truck, 'green'], ['Devices allocated', '1,146', 'Across 34 counties', Package, 'blue'], ['In transit', '4', 'Awaiting confirmation', Activity, 'amber'], ['Delivered', '182', 'Completed this year', Check, 'rose']], filterOptions: ['All records', 'Delivered', 'In transit'] },
    repairs: { metrics: [['Open cases', '12', 'Across 7 counties', Wrench, 'amber'], ['Awaiting parts', '4', 'Oldest · 12 days', Clock3, 'rose'], ['Being repaired', '5', 'At service centres', Activity, 'blue'], ['Resolved this month', '23', 'Repair history', Check, 'green']], filterOptions: ['All records', 'Assessment', 'Awaiting parts', 'In repair', 'Completed'] },
    maintenance: { metrics: [['Upcoming', '28', 'Due in 30 days', CalendarDays, 'blue'], ['Overdue', '7', 'Needs attention', Clock3, 'rose'], ['Scheduled', '21', 'Preventive servicing', ClipboardList, 'green'], ['Completed', '64', 'This quarter', Check, 'amber']], filterOptions: ['All records', 'Overdue', 'Due soon', 'Scheduled', 'Completed'] },
    locations: { metrics: [['High-value assets', '68', 'Flagged for tracking', ShieldCheck, 'green'], ['SIM connected', '51', 'Reporting location', RadioTower, 'blue'], ['Geotagged', '48', 'School location set', MapPin, 'amber'], ['Needs location', '3', 'Follow-up required', Activity, 'rose']], filterOptions: ['All records', 'SIM connected', 'Needs geotag'] },
    'ict-assets': { metrics: [['ICT devices', '438', 'KISE office inventory', Monitor, 'green'], ['Assigned', '364', 'Staff and shared spaces', Package, 'blue'], ['Warranty watch', '3', 'Expiring this quarter', ShieldCheck, 'amber'], ['Service due', '21', 'Next 30 days', CalendarDays, 'rose']], filterOptions: ['All records', 'Assigned', 'Warranty expiring', 'Maintenance due'] },
    'ict-maintenance': { metrics: [['Due this month', '21', 'ICT service events', CalendarDays, 'blue'], ['Overdue', '1', 'Needs IT follow-up', Clock3, 'rose'], ['Warranty checks', '3', 'Expiring this quarter', ShieldCheck, 'amber'], ['Completed', '34', 'This quarter', Check, 'green']], filterOptions: ['All records', 'Overdue', 'Due soon', 'Scheduled', 'Completed'] },
  }
  const pageSummary = summary[section]
  const filteredRows = filter === 'All records' ? rows : rows.filter((row) => Object.values(row).includes(filter))
  return <>
    <section className="stats-grid">{pageSummary.metrics.map(([label, value, note, Icon, tone]) => <Metric key={label} label={label} value={value} note={note} icon={Icon} tone={tone} />)}</section>
    {section === 'locations' && <section className="location-callout"><div className="location-callout-icon"><RadioTower size={18} /></div><div><strong>Location monitoring for high-value items</strong><p>SIM and geotag status is shown without exposing complete SIM identifiers. Update exact coordinates only in the secured production record.</p></div><span className="location-callout-count">3 need a geotag</span></section>}
    {section === 'repairs' && <section className="panel history-panel"><div className="panel-heading"><div><h2>Repair workflow</h2><p>Each repair record should retain its reported issue, diagnosis, parts and resolution notes.</p></div><span className="history-count">12 open</span></div><div className="workflow-steps"><div className="workflow-step complete"><i>1</i><span>Reported</span></div><div className="workflow-line complete" /><div className="workflow-step active"><i>2</i><span>Assessment</span></div><div className="workflow-line" /><div className="workflow-step"><i>3</i><span>Parts & repair</span></div><div className="workflow-line" /><div className="workflow-step"><i>4</i><span>Returned to school</span></div></div></section>}
    <section className="panel assets-panel module-table"><div className="assets-heading"><div><h2>{section === 'assets' ? 'Assistive device register' : section === 'ict-assets' ? 'ICT device register' : section === 'ict-maintenance' ? 'ICT service calendar' : section === 'schools' ? 'School directory' : section === 'distributions' ? 'Distribution records' : section === 'repairs' ? 'Repair log' : section === 'maintenance' ? 'Maintenance schedule' : 'Tracked device locations'}</h2><p>{section === 'assets' ? 'Search by ID, device name, school or county.' : section === 'ict-assets' ? 'Search by device, custodian, serial number, warranty or office.' : section === 'ict-maintenance' ? 'Review service dates, security updates and equipment care.' : section === 'repairs' ? 'Open a record to advance its repair status and retain the service history.' : section === 'maintenance' ? 'Review due dates and mark completed maintenance tasks.' : 'Search and review the latest records.'}</p></div><button className="outline-button desktop-action" onClick={onAction}><Plus size={14} /> {details.action}</button></div>
      <div className="table-toolbar"><div className="table-tabs"><span className="tab-active">{filter}<span>{filteredRows.length}</span></span></div><div className="table-actions"><label className="filter-select"><Filter size={14} /><select aria-label="Filter records" value={filter} onChange={(event) => setFilter(event.target.value)}>{pageSummary.filterOptions.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={13} /></label><button className="icon-button export-button" aria-label="Export records" onClick={() => onAction()}><Download size={16} /></button></div></div>
      <DataTable rows={filteredRows} columns={columns[section]} search={search} onStatus={handleRowAction} />
      <div className="table-footer"><span>Showing <strong>{filteredRows.length}</strong> of <strong>{rows.length}</strong> demonstration records</span><div className="pagination"><button aria-label="Previous page"><ChevronLeft size={15} /></button><button className="current-page">1</button><button>2</button><button>3</button><span>…</span><button aria-label="Next page"><ChevronRight size={15} /></button></div></div>
    </section>
    {toast && <div className="toast" role="status"><Check size={16} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </>
}

export default function AssetManagementSystem({ section, user }: { section: Section; user: AuthenticatedUser }) {
  const router = useRouter()
  const role = user.role
  const baseProfile = roleProfiles[role]
  const firstName = user.name.trim().split(/\s+/)[0] || 'there'
  const initials = user.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const profile = { ...baseProfile, name: user.name, initials, greeting: `Good morning, ${firstName}` }
  const [query, setQuery] = useState('')
  const [assets, setAssets] = useState(initialAssets)
  const [ictAssets, setICTAssets] = useState(initialICTAssets)
  const [ictMaintenance, setICTMaintenance] = useState(initialICTMaintenance)
  const [schools, setSchools] = useState(initialSchools)
  const [distributions, setDistributions] = useState(initialDistributions)
  const [repairs, setRepairs] = useState(initialRepairs)
  const [maintenance, setMaintenance] = useState(initialMaintenance)
  const [locations, setLocations] = useState(initialLocations)
  const [formOpen, setFormOpen] = useState(false)
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const sectionTitle = section === 'overview' ? 'Overview' : role === 'store' && section === 'assets' ? 'Assistive devices' : pageDetails[section].title
  const greetingDate = new Intl.DateTimeFormat('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()

  const pageRows: Record<Exclude<Section, 'overview' | 'reports' | 'settings'>, [Row[], (rows: Row[]) => void]> = {
    assets: [role === 'admin' ? [...assets, ...ictAssets] : assets, setAssets], 'ict-assets': [ictAssets, setICTAssets], 'ict-maintenance': [ictMaintenance, setICTMaintenance], schools: [schools, setSchools], distributions: [distributions, setDistributions], repairs: [repairs, setRepairs], maintenance: [maintenance, setMaintenance], locations: [locations, setLocations],
  }
  const visibleRows = useMemo(() => {
    const overviewAssets = role === 'admin' ? [...assets, ...ictAssets] : role === 'ict' ? ictAssets : assets
    return overviewAssets.filter((asset) => Object.values(asset).join(' ').toLowerCase().includes(query.toLowerCase()))
  }, [assets, ictAssets, query, role])

  const handleAction = () => {
    if (section === 'reports') {
      const reportRows = role === 'admin' ? [...assets, ...ictAssets] : role === 'ict' ? ictAssets : assets
      const csv = ['Asset ID,Asset,Category,School,County,Status', ...reportRows.map((row) => [row.id, row.asset, row.category, row.school, row.county, row.status].map((value) => `"${value.replaceAll('"', '""')}"`).join(','))].join('\n')
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'kise-asset-register.csv'; link.click(); URL.revokeObjectURL(url); return
    }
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
    <aside className="sidebar"><Link className="brand" href={roleHref('/')} aria-label="KISE Asset Management home"><div className="brand-mark">K</div><div><strong>KISE</strong><span>ASSET MANAGEMENT</span></div></Link><div className="workspace-label">WORKSPACE</div><button className="workspace-switch"><span className="workspace-dot" /> {role === 'store' ? 'Assistive Devices Unit' : role === 'ict' ? 'Institutional ICT' : 'Kenya Institute of Special Education'} <ChevronDown size={14} /></button><nav aria-label="Main navigation"><div className="nav-label">{role === 'admin' ? 'MANAGE' : role === 'store' ? 'ASSISTIVE DEVICES' : 'INSTITUTIONAL ICT'}</div>{roleNavigation[role].map(({ label, href, icon: Icon, count }) => <Link key={href} href={roleHref(href)} aria-current={navToSection(href) === section ? 'page' : undefined} className={`nav-item ${navToSection(href) === section ? 'active' : ''}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{count && <small>{count}</small>}</Link>)}{role === 'admin' && <><div className="nav-label nav-label-spaced">ORGANIZATION</div><Link href={roleHref('/settings')} aria-current={section === 'settings' ? 'page' : undefined} className={`nav-item ${section === 'settings' ? 'active' : ''}`}><Settings2 size={17} strokeWidth={1.8} /><span>Settings</span></Link></>}</nav><div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><div><strong>Need a hand?</strong><span>Visit the help centre</span></div><ArrowRight size={14} /></div><button className="profile"><div className="avatar">{profile.initials}</div><div className="profile-copy"><strong>{profile.name}</strong><span>{profile.title}</span></div><MoreHorizontal size={18} /></button></div></aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} /><strong>{sectionTitle}</strong></div><div className="top-actions"><span className="role-pill">{role === 'admin' ? 'ADMIN' : role === 'store' ? 'STORE / FACTORY' : 'ICT'}</span><label className="search-box"><Search size={16} /><input aria-label="Search this page" placeholder="Search records..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd><Command size={11} /> K</kbd></label><button className="icon-button notification" aria-label="Notifications"><Bell size={18} /><i /></button><button className="signout-button" type="button" onClick={signOut}><LogOut size={15} /><span>Sign out</span></button><div className="top-avatar" aria-label={`Signed in as ${profile.name}`}>{profile.initials}</div></div></header>
      <div className="page-content"><div className={`welcome-row ${section === 'overview' ? 'overview-hero' : 'module-hero'}`}><div><div className="eyebrow"><span className="live-dot" />{section === 'overview' ? greetingDate : 'KENYA INSTITUTE OF SPECIAL EDUCATION'}</div><h1>{heading.title}</h1><p>{heading.description}</p></div><button className="primary-button" onClick={onPageAction}><Plus size={17} /> {heading.action}</button>{section === 'overview' && <div className="hero-art" role="img" aria-label="Teacher and learner using a braille note-taker in an inclusive classroom" />}</div>
        {section === 'overview' ? <Overview role={role} assets={visibleRows} search={query} goTo={(destination) => router.push(roleHref(destination === 'overview' ? '/' : `/${destination}`))} /> : section === 'reports' || section === 'settings' ? <PageView section={section} rows={role === 'ict' ? ictAssets : role === 'admin' ? [...assets, ...ictAssets] : assets} setRows={role === 'ict' ? setICTAssets : setAssets} search={query} onAction={onPageAction} role={role} /> : <PageView section={section} rows={pageRows[section][0]} setRows={pageRows[section][1]} search={query} onAction={onPageAction} role={role} />}
        <footer className="page-footer"><span>Kenya Institute of Special Education <span className="footer-dot">·</span> Internal use only</span><span>Demonstration records <span className="footer-dot">·</span> <button onClick={() => setNotice('KISE Asset Management · version 1.0')}>About this system</button></span></footer>
      </div>
    </main>
    {formOpen && section !== 'overview' && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="asset-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><span className="modal-kicker">KISE RECORD</span><h2 id="modal-title">{pageDetails[section].action}</h2><p>Enter the details to add this record to the preview.</p></div><button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close dialog"><X size={18} /></button></div><form onSubmit={submitForm}>{pageDetails[section].fields.map((field) => <label key={field}>{field}{field === 'Category' || field === 'Device type' ? <select required value={formData[field] || (field === 'Device type' ? 'Laptop' : 'Mobility aid')} onChange={(event) => setFormData({ ...formData, [field]: event.target.value })}>{(field === 'Device type' ? ['Laptop', 'Desktop', 'Printer', 'Network equipment', 'Projector', 'Other ICT device'] : ['Mobility aid', 'Braille technology', 'Communication aid', 'Other device']).map((option) => <option key={option}>{option}</option>)}</select> : <input required type={field.toLowerCase().includes('date') ? 'date' : 'text'} value={formData[field] || ''} onChange={(event) => setFormData({ ...formData, [field]: event.target.value })} placeholder={field === 'Asset ID' ? 'e.g. KISE-ICT-0148' : `Enter ${field.toLowerCase()}`} />}</label>)}{section === 'locations' && <div className="modal-note"><MapPin size={15} /> Use an approximate school location for this preview; secure exact coordinates in production.</div>}<div className="modal-actions"><button type="button" className="outline-button" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="primary-button"><Check size={16} /> Save record</button></div></form></section></div>}
    {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </div>
}
