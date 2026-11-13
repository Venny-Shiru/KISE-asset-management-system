'use client'

import { useMemo, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, Download,
  Filter, LayoutDashboard, MapPin, MoreHorizontal, Package, Plus, Search, Settings2,
  ShieldCheck, Truck, Wrench, X,
} from 'lucide-react'

type Asset = { id: string; name: string; type: string; school: string; county: string; status: string; date: string; icon: 'wheelchair' | 'braille' | 'tablet' }
const initialAssets: Asset[] = [
  { id: 'KISE-AD-0248', name: 'Braille note taker', type: 'Braille technology', school: 'Thika School for the Blind', county: 'Kiambu', status: 'In use', date: '12 Nov 2024', icon: 'braille' },
  { id: 'KISE-AD-0247', name: 'Manual wheelchair', type: 'Mobility aid', school: 'Joytown Special School', county: 'Kiambu', status: 'In use', date: '11 Nov 2024', icon: 'wheelchair' },
  { id: 'KISE-AD-0246', name: 'Braille note taker', type: 'Braille technology', school: 'Kibos School for the Blind', county: 'Kisumu', status: 'In repair', date: '09 Nov 2024', icon: 'braille' },
  { id: 'KISE-AD-0245', name: 'Assistive tablet', type: 'Communication aid', school: 'Mombasa School for the Deaf', county: 'Mombasa', status: 'In use', date: '08 Nov 2024', icon: 'tablet' },
  { id: 'KISE-AD-0244', name: 'Powered wheelchair', type: 'Mobility aid', school: 'St. Lucy School for the Visually Impaired', county: 'Meru', status: 'Maintenance due', date: '06 Nov 2024', icon: 'wheelchair' },
]
const navItems = [
  { label: 'Overview', icon: LayoutDashboard }, { label: 'All assets', icon: Package, count: '1,284' },
  { label: 'Distributions', icon: Truck }, { label: 'Repairs & service', icon: Wrench, count: '12' },
  { label: 'Locations', icon: MapPin }, { label: 'Reports', icon: Activity },
]

function AssetIcon({ type }: { type: Asset['icon'] }) {
  return <span className="asset-icon" aria-hidden="true">{type === 'wheelchair' ? 'W' : type === 'braille' ? 'B' : 'A'}</span>
}

export default function Page() {
  const [assets, setAssets] = useState(initialAssets)
  const [activeNav, setActiveNav] = useState('Overview')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All status')
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ name: '', school: '', county: '', type: 'Mobility aid' })
  const filteredAssets = useMemo(() => assets.filter((asset) => {
    const matchesQuery = `${asset.id} ${asset.name} ${asset.school} ${asset.county}`.toLowerCase().includes(query.toLowerCase())
    return matchesQuery && (statusFilter === 'All status' || asset.status === statusFilter)
  }), [assets, query, statusFilter])
  const sectionTitle = activeNav === 'Overview' ? 'Overview' : activeNav

  function createAsset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const newAsset: Asset = { id: `KISE-AD-${String(assets.length + 249).padStart(4, '0')}`, name: form.name, type: form.type, school: form.school, county: form.county, status: 'In use', date: 'Today', icon: form.type.includes('Braille') ? 'braille' : 'wheelchair' }
    setAssets((current) => [newAsset, ...current])
    setShowForm(false)
    setForm({ name: '', school: '', county: '', type: 'Mobility aid' })
    setNotice('Asset registered successfully')
    window.setTimeout(() => setNotice(''), 3200)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">K</div><div><strong>KISE</strong><span>ASSET MANAGEMENT</span></div><button className="icon-button collapse" aria-label="Collapse sidebar"><ChevronLeft size={16} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <button className="workspace-switch"><span className="workspace-dot" /> Kenya Institute of Special Education <ChevronDown size={14} /></button>
        <nav aria-label="Main navigation">
          <div className="nav-label">MANAGE</div>
          {navItems.map(({ label, icon: Icon, count }) => <button key={label} className={`nav-item ${activeNav === label ? 'active' : ''}`} onClick={() => setActiveNav(label)}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{count && <small>{count}</small>}</button>)}
          <div className="nav-label nav-label-spaced">ORGANIZATION</div>
          <button className="nav-item" onClick={() => setNotice('School directory selected')}><ShieldCheck size={17} strokeWidth={1.8} /><span>Schools</span></button>
        </nav>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><div><strong>Need a hand?</strong><span>Visit the help centre</span></div><ArrowRight size={14} /></div><button className="profile"><div className="avatar">JM</div><div className="profile-copy"><strong>Jane Mwangi</strong><span>Asset administrator</span></div><MoreHorizontal size={18} /></button></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} /><strong>{sectionTitle}</strong></div><div className="top-actions"><div className="search-box"><Search size={16} /><input aria-label="Search anything" placeholder="Search anything..." value={query} onChange={(e) => setQuery(e.target.value)} /><kbd><Command size={11} /> K</kbd></div><button className="icon-button notification" aria-label="Notifications"><Bell size={18} /><i /></button><div className="top-avatar">JM</div></div></header>

        <div className="page-content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> MONDAY, 18 NOVEMBER 2024</div><h1>Good morning, Jane <span className="wave">✳</span></h1><p>Here&apos;s what&apos;s happening with your assistive devices.</p></div><button className="primary-button" onClick={() => setShowForm(true)}><Plus size={17} /> Register an asset</button></div>

          <section className="stats-grid" aria-label="Asset summary">
            <article className="stat-card"><div className="stat-top"><span>Total assets</span><span className="stat-icon green"><Package size={17} /></span></div><div className="stat-value">1,284</div><div className="stat-foot"><span className="trend positive"><ArrowUpRight size={13} /> 8.2%</span><span>vs last month</span></div><div className="mini-bars" aria-hidden="true">{[31,45,37,58,42,68,49,73,55,81,60,92,69,84,100,77,89,65,95,72,100,82,91,73,98,86,100,75,96,83].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div></article>
            <article className="stat-card"><div className="stat-top"><span>At schools</span><span className="stat-icon blue"><Truck size={17} /></span></div><div className="stat-value">1,146</div><div className="stat-foot"><span className="trend positive"><ArrowUpRight size={13} /> 5.4%</span><span>vs last month</span></div><div className="stat-note"><span className="tiny-dot green-dot" /> 89% of all registered assets</div></article>
            <article className="stat-card"><div className="stat-top"><span>Under repair</span><span className="stat-icon amber"><Wrench size={17} /></span></div><div className="stat-value">12</div><div className="stat-foot"><span className="trend negative"><ArrowDownRight size={13} /> 2 items</span><span>since last week</span></div><div className="stat-note"><span className="tiny-dot amber-dot" /> 4 awaiting parts or assessment</div></article>
            <article className="stat-card"><div className="stat-top"><span>Maintenance due</span><span className="stat-icon rose"><CalendarDays size={17} /></span></div><div className="stat-value">28</div><div className="stat-foot"><span className="trend neutral">Next 30 days</span></div><div className="stat-note"><span className="tiny-dot rose-dot" /> 7 overdue for servicing</div></article>
          </section>

          <section className="content-grid">
            <article className="panel distribution-panel"><div className="panel-heading"><div><h2>Distribution overview</h2><p>Assistive devices by category</p></div><button className="select-button">This year <ChevronDown size={14} /></button></div><div className="distribution-body"><div className="donut-wrap"><div className="donut"><div className="donut-center"><strong>1,284</strong><span>Total assets</span></div></div></div><div className="legend-list"><div className="legend-row"><span className="legend-name"><i className="legend-dot dot-teal" />Mobility aids</span><strong>486 <small>38%</small></strong></div><div className="legend-row"><span className="legend-name"><i className="legend-dot dot-blue" />Braille technology</span><strong>372 <small>29%</small></strong></div><div className="legend-row"><span className="legend-name"><i className="legend-dot dot-purple" />Communication aids</span><strong>244 <small>19%</small></strong></div><div className="legend-row"><span className="legend-name"><i className="legend-dot dot-sand" />Other devices</span><strong>182 <small>14%</small></strong></div></div></div><div className="panel-divider" /><div className="distribution-footer"><span><i className="tiny-dot green-dot" /> 34 counties reached</span><button onClick={() => setActiveNav('Distributions')}>View distributions <ArrowRight size={14} /></button></div></article>

            <article className="panel attention-panel"><div className="panel-heading"><div><h2>Needs attention</h2><p>Items that may need your action</p></div><button className="more-button" aria-label="More attention options"><MoreHorizontal size={19} /></button></div><div className="attention-list"><button className="attention-item" onClick={() => setActiveNav('Repairs & service')}><div className="attention-icon amber"><Wrench size={16} /></div><div className="attention-copy"><strong>4 repairs awaiting parts</strong><span>Oldest request · 12 days ago</span></div><span className="attention-count amber-count">4</span><ChevronRight size={15} /></button><button className="attention-item" onClick={() => setActiveNav('Repairs & service')}><div className="attention-icon rose"><CalendarDays size={16} /></div><div className="attention-copy"><strong>7 maintenance overdue</strong><span>Across 5 schools</span></div><span className="attention-count rose-count">7</span><ChevronRight size={15} /></button><button className="attention-item" onClick={() => setActiveNav('Locations')}><div className="attention-icon blue"><MapPin size={16} /></div><div className="attention-copy"><strong>3 devices not geotagged</strong><span>High-value items · SIM enabled</span></div><span className="attention-count blue-count">3</span><ChevronRight size={15} /></button></div><div className="attention-footer"><Clock3 size={14} /> Last synced 8 minutes ago <span>·</span> <button onClick={() => setNotice('Asset data is up to date')}>Sync now</button></div></article>
          </section>

          <section className="panel assets-panel"><div className="assets-heading"><div><h2>Recently updated assets</h2><p>A quick look at the latest activity across your inventory.</p></div><button className="outline-button" onClick={() => setActiveNav('All assets')}>View all assets <ArrowRight size={14} /></button></div><div className="table-toolbar"><div className="table-tabs"><button className="tab-active">All assets <span>{assets.length}</span></button><button onClick={() => setStatusFilter('In repair')}>In repair <span>12</span></button><button onClick={() => setStatusFilter('Maintenance due')}>Maintenance due <span>28</span></button></div><div className="table-actions"><label className="filter-select"><Filter size={14} /><select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option>All status</option><option>In use</option><option>In repair</option><option>Maintenance due</option></select><ChevronDown size={13} /></label><button className="icon-button export-button" aria-label="Export assets" onClick={() => setNotice('Export is available when connected to your asset database')}><Download size={16} /></button></div></div>
            <div className="table-scroll"><table><thead><tr><th>ASSET</th><th>ASSIGNED SCHOOL</th><th>COUNTY</th><th>STATUS</th><th>LAST UPDATED</th><th><span className="sr-only">More options</span></th></tr></thead><tbody>{filteredAssets.map((asset) => <tr key={asset.id}><td><div className="asset-cell"><AssetIcon type={asset.icon} /><div><strong>{asset.name}</strong><span>{asset.id}</span></div></div></td><td>{asset.school}</td><td>{asset.county}</td><td><span className={`status-pill ${asset.status === 'In use' ? 'status-use' : asset.status === 'In repair' ? 'status-repair' : 'status-due'}`}><i />{asset.status}</span></td><td className="date-cell">{asset.date}</td><td><button className="row-more" aria-label={`Options for ${asset.name}`}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table>{filteredAssets.length === 0 && <div className="empty-state">No assets match your search.</div>}</div><div className="table-footer"><span>Showing <strong>{filteredAssets.length ? 1 : 0}–{filteredAssets.length}</strong> of <strong>1,284</strong> assets</span><div className="pagination"><button aria-label="Previous page"><ChevronLeft size={15} /></button><button className="current-page">1</button><button>2</button><button>3</button><span>…</span><button>86</button><button aria-label="Next page"><ChevronRight size={15} /></button></div></div>
          </section>
          <footer className="page-footer"><span>Kenya Institute of Special Education <span className="footer-dot">·</span> Internal use only</span><span>Data shown for demonstration <span className="footer-dot">·</span> <button onClick={() => setNotice('KISE Asset Management · version 1.0')}>About this system</button></span></footer>
        </div>
      </main>

      {showForm && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowForm(false) }}><section className="asset-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><span className="modal-kicker">ASSET REGISTER</span><h2 id="modal-title">Register an asset</h2><p>Add a device to the KISE inventory.</p></div><button className="icon-button" onClick={() => setShowForm(false)} aria-label="Close dialog"><X size={18} /></button></div><form onSubmit={createAsset}><label>Device name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Manual wheelchair" /></label><label>Device category<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option>Mobility aid</option><option>Braille technology</option><option>Communication aid</option><option>Other device</option></select></label><label>Assigned school<input required value={form.school} onChange={(e) => setForm({ ...form, school: e.target.value })} placeholder="School name" /></label><label>County<input required value={form.county} onChange={(e) => setForm({ ...form, county: e.target.value })} placeholder="County" /></label><div className="modal-note"><MapPin size={15} /> Location and SIM tracking can be added to the asset record.</div><div className="modal-actions"><button type="button" className="outline-button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="primary-button"><Check size={16} /> Save asset</button></div></form></section></div>}
      {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
    </div>
  )
}
