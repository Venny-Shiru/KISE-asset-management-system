'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Check, Download, FileSpreadsheet, Plus, Upload, UserRound, X } from 'lucide-react'
import type { Role, Section } from '@/components/asset-management-system'
import type { InventoryQueryType, InventoryType } from '@/lib/inventory-api'

type AssetRecord = {
  id: number
  assetTag: string
  inventoryType: InventoryType
  name: string
  category: string
  isLaptop: boolean | null
  serialNumber: string | null
  monitorId: string | null
  monitorSerialNumber: string | null
  location: string | null
  assignedTo: string | null
  status: 'in_stock' | 'assigned' | 'in_repair' | 'maintenance' | 'retired'
  updatedAt: string
}

type ImportIssue = { row: number; assetTag: string; message: string }
type ImportResult = { imported: number; skipped: number; errors: ImportIssue[]; warnings: ImportIssue[] }

const statusLabels: Record<AssetRecord['status'], string> = {
  in_stock: 'In stock',
  assigned: 'Assigned',
  in_repair: 'In repair',
  maintenance: 'Maintenance',
  retired: 'Retired',
}

function isAssetRecord(value: unknown): value is AssetRecord {
  if (!value || typeof value !== 'object') return false
  const asset = value as Record<string, unknown>
  return typeof asset.id === 'number'
    && typeof asset.assetTag === 'string'
    && (asset.inventoryType === 'assistive' || asset.inventoryType === 'ict')
    && typeof asset.name === 'string'
    && typeof asset.category === 'string'
    && (asset.isLaptop === null || typeof asset.isLaptop === 'boolean')
    && (asset.serialNumber === null || typeof asset.serialNumber === 'string')
    && (asset.monitorId === null || typeof asset.monitorId === 'string')
    && (asset.monitorSerialNumber === null || typeof asset.monitorSerialNumber === 'string')
    && (asset.location === null || typeof asset.location === 'string')
    && (asset.assignedTo === null || typeof asset.assignedTo === 'string')
    && typeof asset.status === 'string'
    && Object.hasOwn(statusLabels, asset.status)
    && typeof asset.updatedAt === 'string'
}

function isImportIssue(value: unknown): value is ImportIssue {
  if (!value || typeof value !== 'object') return false
  const issue = value as Record<string, unknown>
  return typeof issue.row === 'number' && typeof issue.assetTag === 'string' && typeof issue.message === 'string'
}

function isImportResult(value: Record<string, unknown>): value is Record<string, unknown> & ImportResult {
  return typeof value.imported === 'number'
    && Number.isInteger(value.imported)
    && typeof value.skipped === 'number'
    && Number.isInteger(value.skipped)
    && Array.isArray(value.errors)
    && value.errors.every(isImportIssue)
    && Array.isArray(value.warnings)
    && value.warnings.every(isImportIssue)
}

async function readJson(response: Response) {
  const payload: unknown = await response.json().catch(() => null)
  if (!payload || typeof payload !== 'object') throw new Error('The server returned an invalid response.')
  if (!response.ok) {
    const message = (payload as Record<string, unknown>).error
    throw new Error(typeof message === 'string' ? message : 'The request could not be completed.')
  }
  return payload as Record<string, unknown>
}

export default function InventoryManager({ role, section }: { role: Role; section: 'assets' | 'ict-assets' }) {
  const canChooseType = role === 'admin' && section === 'assets'
  const fixedType: InventoryType = section === 'ict-assets' ? 'ict' : 'assistive'
  const [typeFilter, setTypeFilter] = useState<InventoryQueryType>(canChooseType ? 'all' : fixedType)
  const [importType, setImportType] = useState<InventoryType>(fixedType)
  const [createType, setCreateType] = useState<InventoryType>(fixedType)
  const [isLaptopForm, setIsLaptopForm] = useState(false)
  const [assets, setAssets] = useState<AssetRecord[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [assignmentAsset, setAssignmentAsset] = useState<AssetRecord | null>(null)
  const [assignmentName, setAssignmentName] = useState('')
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [importError, setImportError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    fetch(`/api/assets?type=${typeFilter}`, { cache: 'no-store' })
      .then(readJson)
      .then((payload) => {
        if (!active) return
        if (!Array.isArray(payload.assets) || !payload.assets.every(isAssetRecord)) {
          throw new Error('The inventory service returned invalid asset data.')
        }
        setAssets(payload.assets)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Inventory could not be loaded.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [typeFilter, refreshKey])

  const visibleAssets = assets.filter((asset) => {
    const matchesSearch = Object.values(asset).join(' ').toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (statusFilter === 'all' || asset.status === statusFilter)
  })
  const inStockCount = assets.filter((asset) => asset.status === 'in_stock').length
  const assignedCount = assets.filter((asset) => asset.status === 'assigned').length
  const repairCount = assets.filter((asset) => asset.status === 'in_repair' || asset.status === 'maintenance').length

  function showNotice(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  function openCreateForm() {
    setCreateType(typeFilter === 'all' ? importType : typeFilter)
    setIsLaptopForm(false)
    setError('')
    setFormOpen(true)
  }

  async function submitAsset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    const form = new FormData(event.currentTarget)
    const formValue = (name: string) => String(form.get(name) ?? '')
    const assetDetails = createType === 'ict'
      ? {
          inventoryType: createType,
          assetTag: formValue('assetTag'),
          name: formValue('name'),
          isLaptop: isLaptopForm,
          serialNumber: formValue('serialNumber'),
          monitorId: formValue('monitorId'),
          monitorSerialNumber: formValue('monitorSerialNumber'),
          assignedTo: formValue('assignedTo'),
          location: formValue('location'),
        }
      : {
          inventoryType: createType,
          assetTag: formValue('assetTag'),
          name: formValue('name'),
          category: formValue('category'),
          serialNumber: formValue('serialNumber'),
          location: formValue('location'),
        }

    try {
      const result = await readJson(await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assetDetails),
      }))
      setFormOpen(false)
      setRefreshKey((value) => value + 1)
      const savedAsset = result.asset
      showNotice(
        savedAsset && typeof savedAsset === 'object' && 'assetTag' in savedAsset && typeof savedAsset.assetTag === 'string'
          ? `Asset added. Tag: ${savedAsset.assetTag}`
          : 'Asset added to inventory.',
      )
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Asset could not be saved.')
    } finally {
      setSubmitting(false)
    }
  }

  async function persistAssignment(assignedTo: string) {
    if (!assignmentAsset) return
    setSubmitting(true)
    setError('')

    try {
      await readJson(await fetch('/api/assets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventoryType: assignmentAsset.inventoryType,
          assetTag: assignmentAsset.assetTag,
          assignedTo,
        }),
      }))
      setAssignmentAsset(null)
      setAssignmentName('')
      setRefreshKey((value) => value + 1)
      showNotice(assignedTo ? 'Asset assignment saved.' : 'Asset returned to stock.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Assignment could not be saved.')
    } finally {
      setSubmitting(false)
    }
  }

  function saveAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void persistAssignment(assignmentName.trim())
  }

  function downloadTemplate() {
    const headers = importType === 'ict'
      ? [
          'Model',
          'Comp ID',
          'S/NO',
          'If Laptop',
          'Monitor ID',
          'Monitor S/NO',
          'Officer Issued',
          'Dept/Room',
        ]
      : ['asset_tag', 'asset_name', 'category', 'serial_number', 'location', 'status']
    const url = URL.createObjectURL(new Blob([`${headers.join(',')}\r\n`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${importType}-asset-import-template.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return

    setSubmitting(true)
    setImportError('')
    setImportResult(null)
    setError('')
    const body = new FormData()
    body.set('file', file)
    body.set('inventoryType', importType)

    try {
      const result = await readJson(await fetch('/api/assets/import', { method: 'POST', body }))
      if (!isImportResult(result)) throw new Error('The import service returned an invalid report.')
      setImportResult(result)
      setRefreshKey((value) => value + 1)
    } catch (cause) {
      setImportError(cause instanceof Error ? cause.message : 'The file could not be imported.')
    } finally {
      setSubmitting(false)
    }
  }

  function downloadImportErrors() {
    if (!importResult?.errors.length) return
    const escape = (value: string) => `"${value.replaceAll('"', '""')}"`
    const rows = [
      ['Row', 'Asset tag', 'Error'].map(escape).join(','),
      ...importResult.errors.map((issue) => [issue.row, issue.assetTag, issue.message].map((value) => escape(String(value))).join(',')),
    ]
    const url = URL.createObjectURL(new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'asset-import-errors.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const assigneeLabel = assignmentAsset?.inventoryType === 'ict' ? 'Staff name' : 'Client name'
  const pageName = section === 'ict-assets' ? 'ICT inventory' : role === 'admin' ? 'All asset inventory' : 'Assistive device inventory'

  return <>
    <section className="stats-grid">
      <article className="stat-card"><div className="stat-top"><span>Assets recorded</span><span className="stat-icon green"><FileSpreadsheet size={17} /></span></div><div className="stat-value">{assets.length.toLocaleString()}</div><div className="stat-note">In this inventory view</div></article>
      <article className="stat-card"><div className="stat-top"><span>In stock</span><span className="stat-icon blue"><Download size={17} /></span></div><div className="stat-value">{inStockCount.toLocaleString()}</div><div className="stat-note">Available to assign</div></article>
      <article className="stat-card"><div className="stat-top"><span>Assigned</span><span className="stat-icon amber"><UserRound size={17} /></span></div><div className="stat-value">{assignedCount.toLocaleString()}</div><div className="stat-note">Currently assigned</div></article>
      <article className="stat-card"><div className="stat-top"><span>Needs service</span><span className="stat-icon rose"><Check size={17} /></span></div><div className="stat-value">{repairCount.toLocaleString()}</div><div className="stat-note">Repair or maintenance</div></article>
    </section>

    <section className="panel assets-panel inventory-panel">
      <div className="assets-heading inventory-heading">
        <div><h2>{pageName}</h2><p>{section === 'ict-assets' ? 'Record ICT equipment in stock, then assign a staff member when issued. Complete the six-month checklist on the Maintenance page.' : 'Record purchases in stock first, then assign assets to a client or staff member.'}</p></div>
        <div className="inventory-actions">
          {canChooseType && <label className="inventory-type-select">Import type<select aria-label="Inventory type for import" value={importType} onChange={(event) => setImportType(event.target.value as InventoryType)}><option value="assistive">Assistive / client</option><option value="ict">ICT / staff</option></select></label>}
          <button type="button" className="outline-button" onClick={downloadTemplate}><Download size={14} /> Template</button>
          <button type="button" className="outline-button" disabled={submitting} onClick={() => fileInput.current?.click()}><Upload size={14} /> Import CSV / Excel</button>
          <input ref={fileInput} className="inventory-file-input" type="file" accept=".csv,.xlsx" onChange={importFile} aria-label="Choose CSV or Excel inventory file" />
          <button type="button" className="primary-button" onClick={openCreateForm}><Plus size={15} /> Add asset</button>
        </div>
      </div>

      <div className="inventory-toolbar">
        {canChooseType && <label>Inventory<select aria-label="Filter inventory type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as InventoryQueryType)}><option value="all">All assets</option><option value="assistive">Assistive / client</option><option value="ict">ICT / staff</option></select></label>}
        <label>Status<select aria-label="Filter assets by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="in_stock">In stock</option><option value="assigned">Assigned</option><option value="in_repair">In repair</option><option value="maintenance">Maintenance</option><option value="retired">Retired</option></select></label>
        <label className="inventory-search">Search<input type="search" placeholder="Tag, name, category, assignee..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      </div>

      {error && <div className="inventory-alert" role="alert">{error}</div>}
      {loading ? <div className="empty-state">Loading inventory...</div> : visibleAssets.length === 0 ? <div className="empty-state">{assets.length ? 'No assets match your filters.' : 'No assets have been recorded yet. Add an asset or import a CSV / Excel file.'}</div> : (
        <div className="table-scroll"><table><thead><tr>
          {typeFilter === 'ict'
            ? <><th>Model</th><th>Comp ID</th><th>S/NO</th><th>If Laptop</th><th>Monitor ID</th><th>Monitor S/NO</th><th>Officer Issued</th><th>Dept/Room</th><th>Status</th><th>Actions</th></>
            : <>{typeFilter === 'all' && <th>Inventory</th>}<th>Asset tag</th><th>Asset</th><th>Category</th><th>Serial number</th><th>Location</th><th>Assigned to</th><th>Status</th><th>Updated</th><th>Actions</th></>}
        </tr></thead><tbody>{visibleAssets.map((asset) => <tr key={asset.id}>
          {typeFilter === 'ict'
            ? <><td><strong>{asset.name}</strong></td><td>{asset.assetTag}</td><td>{asset.serialNumber || '—'}</td><td>{asset.isLaptop === null ? '—' : asset.isLaptop ? 'Yes' : 'No'}</td><td>{asset.monitorId || '—'}</td><td>{asset.monitorSerialNumber || '—'}</td><td>{asset.assignedTo || 'Unassigned'}</td><td>{asset.location || '—'}</td></>
            : <>{typeFilter === 'all' && <td>{asset.inventoryType === 'ict' ? 'ICT' : 'Assistive'}</td>}<td>{asset.assetTag}</td><td><strong>{asset.name}</strong></td><td>{asset.category}</td><td>{asset.serialNumber || '—'}</td><td>{asset.location || '—'}</td><td>{asset.assignedTo || 'Unassigned'}</td></>}
          <td><span className={`status-pill ${asset.status === 'in_stock' || asset.status === 'assigned' ? 'status-use' : asset.status === 'retired' ? 'status-repair' : 'status-due'}`}><i />{statusLabels[asset.status]}</span></td>
          {typeFilter !== 'ict' && <td>{asset.updatedAt?.slice(0, 10) || '—'}</td>}<td><button className="outline-button inventory-assign-button" type="button" onClick={() => { setAssignmentAsset(asset); setAssignmentName(asset.assignedTo ?? ''); setError('') }}>{asset.assignedTo ? 'Change' : 'Assign'}</button></td>
        </tr>)}</tbody></table></div>
      )}
      {!loading && <div className="table-footer"><span>Showing <strong>{visibleAssets.length}</strong> of <strong>{assets.length}</strong> assets</span></div>}
    </section>

    {importResult && <section className="panel import-result" aria-live="polite">
      <div><strong>Import complete</strong><p>{importResult.imported} imported · {importResult.skipped} skipped</p></div>
      {importResult.errors.length > 0 && <><button type="button" className="outline-button" onClick={downloadImportErrors}><Download size={14} /> Download row errors</button><ul>{importResult.errors.slice(0, 20).map((issue) => <li key={`${issue.row}-${issue.assetTag}`}>Row {issue.row}{issue.assetTag ? ` · ${issue.assetTag}` : ''}: {issue.message}</li>)}</ul>{importResult.errors.length > 20 && <p>Showing 20 of {importResult.errors.length} errors; download the report for the full list.</p>}</>}
      {importResult.warnings.map((issue) => <p key={`warning-${issue.row}-${issue.assetTag}`}>Row {issue.row} · {issue.assetTag}: {issue.message}</p>)}
      {importResult.errors.length === 0 && importResult.warnings.length === 0 && <p>All rows were imported successfully.</p>}
    </section>}
    {importError && <div className="inventory-alert" role="alert">{importError}</div>}

    {formOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }}>
      <section className={`asset-modal${createType === 'ict' ? ' asset-modal-ict' : ''}`} role="dialog" aria-modal="true" aria-labelledby="create-asset-title">
        <div className="modal-heading"><div><span className="modal-kicker">INVENTORY</span><h2 id="create-asset-title">{createType === 'ict' ? 'Add ICT asset' : 'Add asset to stock'}</h2><p>{createType === 'ict' ? 'Enter the asset details. Equipment stays in stock unless Officer Issued is provided.' : 'New records start unassigned and in stock.'}</p></div><button className="icon-button" type="button" onClick={() => setFormOpen(false)} aria-label="Close dialog"><X size={18} /></button></div>
        <form onSubmit={submitAsset}>
          {canChooseType && <label>Inventory type<select value={createType} onChange={(event) => { setCreateType(event.target.value as InventoryType); setIsLaptopForm(false) }}><option value="assistive">Assistive / client</option><option value="ict">ICT / staff</option></select></label>}
          {createType === 'ict' ? <div className="ict-form-grid">
            <label>Model<input name="name" required maxLength={200} /></label>
            <label>Comp ID (optional)<input name="assetTag" maxLength={80} pattern="[A-Za-z0-9][A-Za-z0-9._/\-]*" title="Use letters, numbers, dots, underscores, slashes, or hyphens." /></label>
            <label>S/NO<input name="serialNumber" maxLength={120} /></label>
            <label className="inventory-checkbox-label">If Laptop<input type="checkbox" name="isLaptop" checked={isLaptopForm} onChange={(event) => setIsLaptopForm(event.target.checked)} /></label>
            {!isLaptopForm && <>
              <label>Monitor ID<input name="monitorId" maxLength={80} /></label>
              <label>Monitor S/NO<input name="monitorSerialNumber" maxLength={120} /></label>
            </>}
            <label>Officer Issued (optional)<input name="assignedTo" maxLength={255} /></label>
            <label>Dept/Room<input name="location" maxLength={255} /></label>
          </div> : <>
            <label>Unique asset tag<input name="assetTag" required maxLength={80} pattern="[A-Za-z0-9][A-Za-z0-9._/\-]*" title="Use letters, numbers, dots, underscores, slashes, or hyphens." /></label>
            <label>Asset name<input name="name" required maxLength={200} /></label>
            <label>Category<input name="category" required maxLength={120} /></label>
            <label>Serial number<input name="serialNumber" maxLength={120} /></label>
            <label>Location<input name="location" maxLength={255} /></label>
          </>}
          {error && <div className="inventory-alert" role="alert">{error}</div>}
          <div className="modal-actions"><button type="button" className="outline-button" disabled={submitting} onClick={() => setFormOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={submitting}>{submitting ? 'Saving...' : <><Check size={15} /> Save asset</>}</button></div>
        </form>
      </section>
    </div>}

    {assignmentAsset && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAssignmentAsset(null) }}>
      <section className="asset-modal" role="dialog" aria-modal="true" aria-labelledby="assign-asset-title">
        <div className="modal-heading"><div><span className="modal-kicker">{assignmentAsset.assetTag}</span><h2 id="assign-asset-title">{assignmentAsset.assignedTo ? 'Change assignment' : 'Assign asset'}</h2><p>{assignmentAsset.name}</p></div><button className="icon-button" type="button" onClick={() => setAssignmentAsset(null)} aria-label="Close dialog"><X size={18} /></button></div>
        <form onSubmit={saveAssignment}>
          <label>{assigneeLabel}<input autoFocus required maxLength={255} value={assignmentName} onChange={(event) => setAssignmentName(event.target.value)} placeholder={`Enter ${assigneeLabel.toLowerCase()}`} /></label>
          {error && <div className="inventory-alert" role="alert">{error}</div>}
          <div className="modal-actions"><button type="button" className="outline-button" disabled={submitting} onClick={() => setAssignmentAsset(null)}>Cancel</button>          {assignmentAsset.assignedTo && <button type="button" className="outline-button" disabled={submitting} onClick={() => void persistAssignment('')}>Unassign</button>}<button type="submit" className="primary-button" disabled={submitting}>{submitting ? 'Saving...' : 'Save assignment'}</button></div>
        </form>
      </section>
    </div>}

    {notice && <div className="toast" role="status"><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </>
}
