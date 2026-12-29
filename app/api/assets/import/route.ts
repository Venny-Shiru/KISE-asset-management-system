import ExcelJS from 'exceljs'
import { Readable } from 'node:stream'
import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/php-auth'
import {
  canManageInventory,
  fetchInventoryService,
  inventoryServiceResponse,
  type InventoryType,
} from '@/lib/inventory-api'

export const runtime = 'nodejs'

type ImportRow = {
  sourceRow: number
  assetTag: string
  name: string
  category: string
  serialNumber: string
  isLaptop: string
  monitorId: string
  monitorSerialNumber: string
  computerDomainName: string
  location: string
  assignedTo: string
  osUpdated: string
  antivirusStatus: string
  otherCoreUpdates: string
  decemberMaintenance: string
  comment: string
  obsoleteItem: string
  status: string
}

const headerAliases: Record<string, keyof Omit<ImportRow, 'sourceRow'>> = {
  asset_tag: 'assetTag',
  unique_asset_tag: 'assetTag',
  asset_id: 'assetTag',
  asset_number: 'assetTag',
  tag: 'assetTag',
  comp_id: 'assetTag',
  asset_name: 'name',
  name: 'name',
  device_name: 'name',
  model: 'name',
  category: 'category',
  device_type: 'category',
  serial_number: 'serialNumber',
  serial_no: 'serialNumber',
  s_no: 'serialNumber',
  serial: 'serialNumber',
  if_laptop: 'isLaptop',
  monitor_id: 'monitorId',
  monitor_s_no: 'monitorSerialNumber',
  comp_domain_name: 'computerDomainName',
  location: 'location',
  dept_room: 'location',
  status: 'status',
  assigned_to: 'assignedTo',
  assigned_staff: 'assignedTo',
  staff_name: 'assignedTo',
  assignee: 'assignedTo',
  officer_issued: 'assignedTo',
  os_updated: 'osUpdated',
  antivirus_bit: 'antivirusStatus',
  antivirus_status: 'antivirusStatus',
  other_core_updates: 'otherCoreUpdates',
  december_2026_maintenance: 'decemberMaintenance',
  comment: 'comment',
  obsolete_item: 'obsoleteItem',
}

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function getCellText(cell: ExcelJS.Cell) {
  const value = cell.value
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value !== 'object') return String(value)
  if ('formula' in value || 'sharedFormula' in value) {
    throw new Error('Formula cells are not supported. Replace formulas with their displayed values and retry.')
  }
  if ('richText' in value && Array.isArray(value.richText)) {
    return value.richText.map((part) => part.text).join('')
  }
  if ('text' in value && typeof value.text === 'string') return value.text
  return ''
}

function parseWorksheet(worksheet: ExcelJS.Worksheet, inventoryType: InventoryType): ImportRow[] {
  const headerRow = worksheet.getRow(1)
  const columns = new Map<number, keyof Omit<ImportRow, 'sourceRow'>>()
  const foundHeaders = new Set<string>()

  for (let column = 1; column <= headerRow.cellCount; column++) {
    const name = headerAliases[normalizeHeader(getCellText(headerRow.getCell(column)))]
    if (!name) continue
    if (foundHeaders.has(name)) throw new Error(`The file contains more than one column for ${name}.`)
    foundHeaders.add(name)
    columns.set(column, name)
  }

  const requiredHeaders = inventoryType === 'ict'
    ? ['name']
    : ['assetTag', 'name', 'category']
  for (const required of requiredHeaders) {
    if (!foundHeaders.has(required)) {
      throw new Error(inventoryType === 'ict'
        ? 'The ICT checklist must include a Model or Asset name column.'
        : 'Required columns are Asset tag, Asset name, and Category.')
    }
  }
  if (
    inventoryType === 'ict'
    && !['assetTag', 'serialNumber', 'monitorId', 'monitorSerialNumber', 'computerDomainName']
      .some((field) => foundHeaders.has(field))
  ) {
    throw new Error('The ICT checklist must include Comp ID, S/NO, Monitor ID, Monitor S/NO, or Comp Domain Name.')
  }

  if (worksheet.rowCount > 5001) throw new Error('The file may contain at most 5,000 asset rows.')

  const rows: ImportRow[] = []
  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
    const worksheetRow = worksheet.getRow(rowNumber)
    const row: ImportRow = {
      sourceRow: rowNumber,
      assetTag: '',
      name: '',
      category: '',
      serialNumber: '',
      isLaptop: '',
      monitorId: '',
      monitorSerialNumber: '',
      computerDomainName: '',
      location: '',
      assignedTo: '',
      osUpdated: '',
      antivirusStatus: '',
      otherCoreUpdates: '',
      decemberMaintenance: '',
      comment: '',
      obsoleteItem: '',
      status: '',
    }

    for (const [column, key] of columns) {
      row[key] = getCellText(worksheetRow.getCell(column)).trim()
    }
    if (Object.entries(row).some(([key, value]) => key !== 'sourceRow' && value !== '')) rows.push(row)
  }

  if (rows.length === 0) throw new Error('The file does not contain any asset rows.')
  return rows
}

function isInventoryType(value: FormDataEntryValue | null): value is InventoryType {
  return value === 'assistive' || value === 'ict'
}

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'This import request could not be verified.' }, { status: 403 })
  }

  const user = await getAuthenticatedUser()
  if (!user) return NextResponse.json({ error: 'Sign-in required.' }, { status: 401 })

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Choose a CSV or Excel file to import.' }, { status: 400 })
  }

  const file = form.get('file')
  const inventoryType = form.get('inventoryType')
  if (!(file instanceof File) || !isInventoryType(inventoryType)) {
    return NextResponse.json({ error: 'Choose a valid inventory type and file.' }, { status: 400 })
  }
  if (!canManageInventory(user.role, inventoryType)) {
    return NextResponse.json({ error: 'You do not have access to this inventory.' }, { status: 403 })
  }
  if (file.size === 0 || file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'Choose a non-empty file no larger than 5 MB.' }, { status: 413 })
  }

  const extension = file.name.toLowerCase().split('.').pop()
  if (extension !== 'csv' && extension !== 'xlsx') {
    return NextResponse.json({ error: 'Only CSV and .xlsx files are supported.' }, { status: 415 })
  }

  let rows: ImportRow[]
  try {
    const bytes = await file.arrayBuffer()
    const byteView = new Uint8Array(bytes)
    const workbook = new ExcelJS.Workbook()
    if (extension === 'xlsx') {
      if (byteView[0] !== 0x50 || byteView[1] !== 0x4b) {
        return NextResponse.json({ error: 'The selected file is not a valid .xlsx workbook.' }, { status: 400 })
      }
      await workbook.xlsx.load(bytes)
    } else {
      if (byteView.includes(0)) return NextResponse.json({ error: 'The selected CSV file must contain text data.' }, { status: 400 })
      await workbook.csv.read(Readable.from([Buffer.from(bytes)]))
    }

    const worksheet = workbook.worksheets[0]
    if (!worksheet) return NextResponse.json({ error: 'The workbook does not contain a worksheet.' }, { status: 400 })
    rows = parseWorksheet(worksheet, inventoryType)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The file could not be read.'
    return NextResponse.json({ error: message }, { status: 400 })
  }

  try {
    const response = await fetchInventoryService('import-assets.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inventoryType, createdBy: user.id, rows }),
    })
    if (!response) return NextResponse.json({ error: 'Inventory service is not configured.' }, { status: 503 })
    return inventoryServiceResponse(response)
  } catch {
    return NextResponse.json({ error: 'Inventory service is temporarily unavailable.' }, { status: 503 })
  }
}
