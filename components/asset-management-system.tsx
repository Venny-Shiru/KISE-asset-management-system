'use client'

import Link from 'next/link'
import { useMemo, useState, type FormEvent } from 'react'
import {
  Activity, ArrowRight, Bell, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, Download,
  Filter, LayoutDashboard, MapPin, MoreHorizontal, Package, Plus, Search, Settings2,
  ShieldCheck, Truck, Wrench, X, School, ClipboardList, RadioTower, FileBarChart,
} from 'lucide-react'

type Row = Record<string, string>
type Section = 'overview' | 'assets' | 'schools' | 'distributions' | 'repairs' | 'maintenance' | 'locations' | 'reports' | 'settings'

const navigation: { label: string; href: string; icon: typeof LayoutDashboard; count?: string }[] = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'All assets', href: '/assets', icon: Package, count: '1,284' },
  { label: 'Distributions', href: '/distributions', icon: Truck },
  { label: 'Repairs & service', href: '/repairs', icon: Wrench, count: '12' },
  { label: 'Maintenance', href: '/maintenance', icon: CalendarDays, count: '28' },
  { label: 'Locations', href: '/locations', icon: MapPin },
  { label: 'Reports', href: '/reports', icon: FileBarChart },
  { label: 'Schools', href: '/schools', icon: School },
]

const initialAssets: Row[] = [
  { id: 'KISE-AD-0248', asset: 'Braille note taker', category: 'Braille technology', school: 'Thika School for the Blind', county: 'Kiambu', status: 'In use', updated: '12 Nov 2026' },
  { id: 'KISE-AD-0247', asset: 'Manual wheelchair', category: 'Mobility aid', school: 'Joytown Special School', county: 'Kiambu', status: 'In use', updated: '11 Nov 2026' },
  { id: 'KISE-AD-0246', asset: 'Braille note taker', category: 'Braille technology', school: 'Kibos School for the Blind', county: 'Kisumu', status: 'In repair', updated: '09 Nov 2026' },
  { id: 'KISE-AD-0245', asset: 'Assistive tablet', category: 'Communication aid', school: 'Mombasa School for the Deaf', county: 'Mombasa', status: 'In use', updated: '08 Nov 2026' },
  { id: 'KISE-AD-0244', asset: 'Powered wheelchair', category: 'Mobility aid', school: 'St. Lucy School for the Visually Impaired', county: 'Meru', status: 'Maintenance due', updated: '06 Nov 2026' },
  { id: 'KISE-AD-0243', asset: 'Refreshable braille display', category: 'Braille technology', school: 'Kisii School for the Deaf', county: 'Kisii', status: 'In use', updated: '04 Nov 2026' },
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
const initialLocations: Row[] = [
  { asset: 'Powered wheelchair', id: 'KISE-AD-0244', school: 'St. Lucy School for the Visually Impaired', county: 'Meru', location: 'School workshop', tracking: 'SIM connected', ping: 'Today, 09:42' },
  { asset: 'Braille note taker', id: 'KISE-AD-0238', school: 'Thika School for the Blind', county: 'Kiambu', location: 'Main resource room', tracking: 'SIM connected', ping: 'Today, 08:15' },
  { asset: 'Communication device', id: 'KISE-AD-0217', school: 'Kibos School for the Blind', county: 'Kisumu', location: 'Location missing', tracking: 'Needs geotag', ping: 'No location' },
  { asset: 'Powered wheelchair', id: 'KISE-AD-0198', school: 'Mombasa School for the Deaf', county: 'Mombasa', location: 'Therapy unit', tracking: 'SIM connected', ping: 'Yesterday, 16:30' },
]

const pageDetails: Record<Exclude<Section, 'overview'>, { title: string; description: string; action: string; fields: string[] }> = {
  assets: { title: 'All assets', description: 'Register, assign and track assistive devices across schools.', action: 'Register an asset', fields: ['Asset name', 'Category', 'Assigned school', 'County'] },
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
  const tone = lower.includes('repair') || lower.includes('awaiting') || lower.includes('overdue') || lower.includes('missing') ? 'status-repair' : lower.includes('due') || lower.includes('transit') || lower.includes('geotag') ? 'status-due' : 'status-use'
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
    const key = Object.keys(row).find((item) => item.toLowerCase() === column.toLowerCase()) || Object.keys(row)[cellIndex]
    const value = row[key] || '—'
    const isStatus = key.toLowerCase() === 'status' || key.toLowerCase() === 'tracking'
    const isAsset = ['asset', 'device', 'school'].includes(key.toLowerCase())
    return <td key={column}>{isStatus ? <Status value={value} /> : isAsset ? <div className="asset-cell"><AssetIcon name={value} /><div><strong>{value}</strong><span>{row.id || row.asset || row.code || row.reference || ''}</span></div></div> : value}</td>
  })}<td><button className="row-more" onClick={() => onStatus?.(row)} aria-label={`Update ${row.asset || row.device || row.school || 'record'}`}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table>{visibleRows.length === 0 && <div className="empty-state">No records match your search.</div>}</div>
}

function Overview({ assets, search, goTo }: { assets: Row[]; search: string; goTo: (section: Section) => void }) {
  return <>
    <section className="stats-grid" aria-label="Asset summary">
      <Metric label="Total assets" value="1,284" note="8.2% more than last month" icon={Package} tone="green" />
      <Metric label="At schools" value="1,146" note="Across 34 counties" icon={Truck} tone="blue" />
      <Metric label="Under repair" value="12" note="4 awaiting parts or assessment" icon={Wrench} tone="amber" />
      <Metric label="Maintenance due" value="28" note="7 overdue for servicing" icon={CalendarDays} tone="rose" />
    </section>
    <section className="content-grid">
      <article className="panel overview-panel"><div className="panel-heading"><div><h2>Distribution overview</h2><p>Assistive devices by category</p></div><button className="select-button" onClick={() => goTo('distributions')}>This year <ChevronDown size={14} /></button></div><div className="distribution-body"><div className="donut-wrap"><div className="donut"><div className="donut-center"><strong>1,284</strong><span>Total assets</span></div></div></div><div className="legend-list"><div className="legend-row"><span className="legend-name"><i className="legend-dot dot-teal" />Mobility aids</span><strong>486 <small>38%</small></strong></div><div className="legend-row"><span className="legend-name"><i className="legend-dot dot-blue" />Braille technology</span><strong>372 <small>29%</small></strong></div><div className="legend-row"><span className="legend-name"><i className="legend-dot dot-purple" />Communication aids</span><strong>244 <small>19%</small></strong></div><div className="legend-row"><span className="legend-name"><i className="legend-dot dot-sand" />Other devices</span><strong>182 <small>14%</small></strong></div></div></div><div className="panel-divider" /><div className="distribution-footer"><span><i className="tiny-dot green-dot" /> 34 counties reached</span><button onClick={() => goTo('distributions')}>View distributions <ArrowRight size={14} /></button></div></article>
      <article className="panel attention-panel"><div className="panel-heading"><div><h2>Needs attention</h2><p>Items that may need your action</p></div><button className="more-button" aria-label="More attention options"><MoreHorizontal size={19} /></button></div><div className="attention-list"><button className="attention-item" onClick={() => goTo('repairs')}><div className="attention-icon amber"><Wrench size={16} /></div><div className="attention-copy"><strong>4 repairs awaiting parts</strong><span>Oldest request · 12 days ago</span></div><span className="attention-count amber-count">4</span><ChevronRight size={15} /></button><button className="attention-item" onClick={() => goTo('maintenance')}><div className="attention-icon rose"><CalendarDays size={16} /></div><div className="attention-copy"><strong>7 maintenance overdue</strong><span>Across 5 schools</span></div><span className="attention-count rose-count">7</span><ChevronRight size={15} /></button><button className="attention-item" onClick={() => goTo('locations')}><div className="attention-icon blue"><MapPin size={16} /></div><div className="attention-copy"><strong>3 devices not geotagged</strong><span>High-value items · SIM enabled</span></div><span className="attention-count blue-count">3</span><ChevronRight size={15} /></button></div><div className="attention-footer"><Clock3 size={14} /> Last synced 8 minutes ago <span>·</span><button>Sync now</button></div></article>
    </section>
    <section className="panel assets-panel"><div className="assets-heading"><div><h2>Recently updated assets</h2><p>A quick look at the latest activity across your inventory.</p></div><button className="outline-button" onClick={() => goTo('assets')}>View all assets <ArrowRight size={14} /></button></div><DataTable rows={assets.slice(0, 5)} columns={['Asset', 'Assigned school', 'County', 'Status', 'Updated']} search={search} /></section>
  </>
}

function PageView({ section, rows, setRows, search, onAction }: { section: Exclude<Section, 'overview'>; rows: Row[]; setRows: (rows: Row[]) => void; search: string; onAction: () => void }) {
  const details = pageDetails[section]
  const [filter, setFilter] = useState('All records')
  const [toast, setToast] = useState('')
  const columns: Record<Exclude<Section, 'overview'>, string[]> = {
    assets: ['Asset', 'Category', 'Assigned school', 'County', 'Status', 'Updated'],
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
    } else if (section === 'maintenance' && row.status) {
      setRows(rows.map((item) => item.schedule === row.schedule ? { ...item, status: 'Completed' } : item))
      setToast(`${row.schedule} marked complete`)
    } else if (section === 'locations') {
      setToast(`${row.asset} location record opened`)
    } else setToast(`${row.school || row.asset || row.reference || 'Record'} selected`)
    window.setTimeout(() => setToast(''), 2800)
  }

  if (section === 'reports') return <>
    <section className="stats-grid"><Metric label="Assets in register" value="1,284" note="Current inventory" icon={Package} tone="green" /><Metric label="Devices distributed" value="1,146" note="Across 34 counties" icon={Truck} tone="blue" /><Metric label="Open repair cases" value="12" note="4 waiting for parts" icon={Wrench} tone="amber" /><Metric label="Service compliance" value="87%" note="Due maintenance completed" icon={Activity} tone="rose" /></section>
    <section className="panel assets-panel"><div className="assets-heading"><div><h2>Available reports</h2><p>Select a report to export a CSV file from the current demonstration dataset.</p></div></div><div className="report-grid">{[['Asset register', 'Inventory, category, status and assigned school'], ['Distribution summary', 'Dispatch, delivery and county allocation history'], ['Repair history', 'Reported faults, parts and service status'], ['Maintenance schedule', 'Upcoming and overdue preventive maintenance']].map(([title, description]) => <article className="report-card" key={title}><div className="report-icon"><FileBarChart size={17} /></div><h3>{title}</h3><p>{description}</p><button className="outline-button" onClick={() => { const csv = [Object.keys(rows[0] || {}).join(','), ...rows.map((row) => Object.values(row).map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))].join('\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = `${title.toLowerCase().replaceAll(' ', '-')}.csv`; link.click(); URL.revokeObjectURL(url) }}><Download size={14} /> Export CSV</button></article>)}</div></section>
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
  }
  const pageSummary = summary[section]
  const filteredRows = filter === 'All records' ? rows : rows.filter((row) => Object.values(row).includes(filter))
  return <>
    <section className="stats-grid">{pageSummary.metrics.map(([label, value, note, Icon, tone]) => <Metric key={label} label={label} value={value} note={note} icon={Icon} tone={tone} />)}</section>
    {section === 'locations' && <section className="location-callout"><div className="location-callout-icon"><RadioTower size={18} /></div><div><strong>Location monitoring for high-value items</strong><p>SIM and geotag status is shown without exposing complete SIM identifiers. Update exact coordinates only in the secured production record.</p></div><span className="location-callout-count">3 need a geotag</span></section>}
    {section === 'repairs' && <section className="panel history-panel"><div className="panel-heading"><div><h2>Repair workflow</h2><p>Each repair record should retain its reported issue, diagnosis, parts and resolution notes.</p></div><span className="history-count">12 open</span></div><div className="workflow-steps"><div className="workflow-step complete"><i>1</i><span>Reported</span></div><div className="workflow-line complete" /><div className="workflow-step active"><i>2</i><span>Assessment</span></div><div className="workflow-line" /><div className="workflow-step"><i>3</i><span>Parts & repair</span></div><div className="workflow-line" /><div className="workflow-step"><i>4</i><span>Returned to school</span></div></div></section>}
    <section className="panel assets-panel module-table"><div className="assets-heading"><div><h2>{section === 'assets' ? 'Device register' : section === 'schools' ? 'School directory' : section === 'distributions' ? 'Distribution records' : section === 'repairs' ? 'Repair log' : section === 'maintenance' ? 'Maintenance schedule' : 'Tracked device locations'}</h2><p>{section === 'assets' ? 'Search by ID, device name, school or county.' : section === 'repairs' ? 'Open a record to advance its repair status and retain the service history.' : section === 'maintenance' ? 'Review due dates and mark completed maintenance tasks.' : 'Search and review the latest records.'}</p></div><button className="outline-button desktop-action" onClick={onAction}><Plus size={14} /> {details.action}</button></div>
      <div className="table-toolbar"><div className="table-tabs"><span className="tab-active">{filter}<span>{filteredRows.length}</span></span></div><div className="table-actions"><label className="filter-select"><Filter size={14} /><select aria-label="Filter records" value={filter} onChange={(event) => setFilter(event.target.value)}>{pageSummary.filterOptions.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={13} /></label><button className="icon-button export-button" aria-label="Export records" onClick={() => onAction()}><Download size={16} /></button></div></div>
      <DataTable rows={filteredRows} columns={columns[section]} search={search} onStatus={handleRowAction} />
      <div className="table-footer"><span>Showing <strong>{filteredRows.length}</strong> of <strong>{rows.length}</strong> demonstration records</span><div className="pagination"><button aria-label="Previous page"><ChevronLeft size={15} /></button><button className="current-page">1</button><button>2</button><button>3</button><span>…</span><button aria-label="Next page"><ChevronRight size={15} /></button></div></div>
    </section>
    {toast && <div className="toast" role="status"><Check size={16} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </>
}

export default function AssetManagementSystem({ section }: { section: Section }) {
  const [query, setQuery] = useState('')
  const [assets, setAssets] = useState(initialAssets)
  const [schools, setSchools] = useState(initialSchools)
  const [distributions, setDistributions] = useState(initialDistributions)
  const [repairs, setRepairs] = useState(initialRepairs)
  const [maintenance, setMaintenance] = useState(initialMaintenance)
  const [locations, setLocations] = useState(initialLocations)
  const [formOpen, setFormOpen] = useState(false)
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const sectionTitle = section === 'overview' ? 'Overview' : pageDetails[section].title
  const greetingDate = new Intl.DateTimeFormat('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()).toUpperCase()

  const pageRows: Record<Exclude<Section, 'overview' | 'reports' | 'settings'>, [Row[], (rows: Row[]) => void]> = {
    assets: [assets, setAssets], schools: [schools, setSchools], distributions: [distributions, setDistributions], repairs: [repairs, setRepairs], maintenance: [maintenance, setMaintenance], locations: [locations, setLocations],
  }
  const visibleRows = useMemo(() => assets.filter((asset) => Object.values(asset).join(' ').toLowerCase().includes(query.toLowerCase())), [assets, query])

  const handleAction = () => {
    if (section === 'reports') {
      const csv = ['Asset ID,Asset,Category,School,County,Status', ...assets.map((row) => [row.id, row.asset, row.category, row.school, row.county, row.status].map((value) => `"${value.replaceAll('"', '""')}"`).join(','))].join('\n')
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'kise-asset-register.csv'; link.click(); URL.revokeObjectURL(url); return
    }
    if (section === 'settings') { setNotice('Settings saved for this preview'); window.setTimeout(() => setNotice(''), 2800); return }
    setFormData({}); setFormOpen(true)
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const time = new Date().toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' })
    if (section === 'assets') setAssets([{ id: `KISE-AD-${String(assets.length + 249).padStart(4, '0')}`, asset: formData['Asset name'], category: formData.Category, school: formData['Assigned school'], county: formData.County, status: 'In use', updated: time }, ...assets])
    if (section === 'schools') setSchools([{ school: formData['School name'], code: formData['School code'], county: formData.County, contact: formData['Contact person'], assets: '0', status: 'Active' }, ...schools])
    if (section === 'distributions') setDistributions([{ reference: `DST-2026-${String(distributions.length + 419).padStart(4, '0')}`, device: formData['Device and quantity'], school: formData['Assigned school'], county: formData.County, date: formData['Dispatch date'], status: 'In transit' }, ...distributions])
    if (section === 'repairs') setRepairs([{ ticket: `REP-2026-${String(repairs.length + 87).padStart(4, '0')}`, device: formData['Device name'], asset: formData['Asset ID'], school: formData.School, reported: time, status: 'Assessment', issue: formData['Issue reported'] }, ...repairs])
    if (section === 'maintenance') setMaintenance([{ schedule: `MNT-2026-${String(maintenance.length + 242).padStart(4, '0')}`, device: formData['Device name'], asset: formData['Asset ID'], school: formData.School, due: formData['Service due date'], type: 'Preventive service', status: 'Scheduled' }, ...maintenance])
    if (section === 'locations') setLocations([{ asset: formData['Asset ID'], id: formData['Asset ID'], school: formData.School, county: formData.County, location: formData['Location note'], tracking: 'Needs geotag', ping: 'Not yet synced' }, ...locations])
    setFormOpen(false); setNotice(`${pageDetails[section as Exclude<Section, 'overview'>].title} record added`); window.setTimeout(() => setNotice(''), 2800)
  }

  const navToSection = (href: string) => href === '/' ? 'overview' : href.slice(1) as Section
  const heading = section === 'overview' ? { title: 'Good morning, Jane', description: 'Here is what is happening with your assistive devices.', action: 'Register an asset' } : pageDetails[section]
  const onPageAction = () => section === 'reports' ? handleAction() : section === 'settings' ? handleAction() : handleAction()

  return <div className="app-shell">
    <aside className="sidebar"><Link className="brand" href="/" aria-label="KISE Asset Management home"><div className="brand-mark">K</div><div><strong>KISE</strong><span>ASSET MANAGEMENT</span></div></Link><div className="workspace-label">WORKSPACE</div><button className="workspace-switch"><span className="workspace-dot" /> Kenya Institute of Special Education <ChevronDown size={14} /></button><nav aria-label="Main navigation"><div className="nav-label">MANAGE</div>{navigation.map(({ label, href, icon: Icon, count }) => <Link key={href} href={href} aria-current={navToSection(href) === section ? 'page' : undefined} className={`nav-item ${navToSection(href) === section ? 'active' : ''}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{count && <small>{count}</small>}</Link>)}<div className="nav-label nav-label-spaced">ORGANIZATION</div><Link href="/settings" aria-current={section === 'settings' ? 'page' : undefined} className={`nav-item ${section === 'settings' ? 'active' : ''}`}><Settings2 size={17} strokeWidth={1.8} /><span>Settings</span></Link></nav><div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><div><strong>Need a hand?</strong><span>Visit the help centre</span></div><ArrowRight size={14} /></div><button className="profile"><div className="avatar">JM</div><div className="profile-copy"><strong>Jane Mwangi</strong><span>Asset administrator</span></div><MoreHorizontal size={18} /></button></div></aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} /><strong>{sectionTitle}</strong></div><div className="top-actions"><label className="search-box"><Search size={16} /><input aria-label="Search this page" placeholder="Search records..." value={query} onChange={(event) => setQuery(event.target.value)} /><kbd><Command size={11} /> K</kbd></label><button className="icon-button notification" aria-label="Notifications"><Bell size={18} /><i /></button><div className="top-avatar">JM</div></div></header>
      <div className="page-content"><div className={`welcome-row ${section === 'overview' ? 'overview-hero' : 'module-hero'}`}><div><div className="eyebrow"><span className="live-dot" />{section === 'overview' ? greetingDate : 'KENYA INSTITUTE OF SPECIAL EDUCATION'}</div><h1>{heading.title}</h1><p>{heading.description}</p></div><button className="primary-button" onClick={onPageAction}><Plus size={17} /> {heading.action}</button>{section === 'overview' && <div className="hero-art" role="img" aria-label="Teacher and learner using a braille note-taker in an inclusive classroom" />}</div>
        {section === 'overview' ? <Overview assets={visibleRows} search={query} goTo={(destination) => { window.location.href = destination === 'overview' ? '/' : `/${destination}` }} /> : section === 'reports' || section === 'settings' ? <PageView section={section} rows={assets} setRows={setAssets} search={query} onAction={onPageAction} /> : <PageView section={section} rows={pageRows[section][0]} setRows={pageRows[section][1]} search={query} onAction={onPageAction} />}
        <footer className="page-footer"><span>Kenya Institute of Special Education <span className="footer-dot">·</span> Internal use only</span><span>Demonstration records <span className="footer-dot">·</span> <button onClick={() => setNotice('KISE Asset Management · version 1.0')}>About this system</button></span></footer>
      </div>
    </main>
    {formOpen && section !== 'overview' && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}><section className="asset-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><span className="modal-kicker">KISE RECORD</span><h2 id="modal-title">{pageDetails[section].action}</h2><p>Enter the details to add this record to the preview.</p></div><button className="icon-button" onClick={() => setFormOpen(false)} aria-label="Close dialog"><X size={18} /></button></div><form onSubmit={submitForm}>{pageDetails[section].fields.map((field, index) => <label key={field}>{field}{field === 'Category' ? <select required value={formData[field] || 'Mobility aid'} onChange={(event) => setFormData({ ...formData, [field]: event.target.value })}><option>Mobility aid</option><option>Braille technology</option><option>Communication aid</option><option>Other device</option></select> : <input required type={field.includes('date') ? 'date' : 'text'} value={formData[field] || ''} onChange={(event) => setFormData({ ...formData, [field]: event.target.value })} placeholder={field === 'Asset ID' ? 'e.g. KISE-AD-0249' : `Enter ${field.toLowerCase()}`} />}</label>)}{section === 'locations' && <div className="modal-note"><MapPin size={15} /> Use an approximate school location for this preview; secure exact coordinates in production.</div>}<div className="modal-actions"><button type="button" className="outline-button" onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="primary-button"><Check size={16} /> Save record</button></div></form></section></div>}
    {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </div>
}
