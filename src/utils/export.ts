import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import type { Attendee } from '../types'
import { formatDateTime } from './formatters'

const EXPORT_COLUMNS = [
  { key: 'fullName' as const, label: 'Name' },
  { key: 'phone' as const, label: 'Phone' },
  { key: 'email' as const, label: 'Email' },
  { key: 'registrationType' as const, label: 'Registration Type' },
  { key: 'attendanceStatus' as const, label: 'Attendance Status' },
  { key: 'checkInTime' as const, label: 'Check-in Time' },
  { key: 'checkedInBy' as const, label: 'Checked In By' },
  { key: 'organization' as const, label: 'Organization' },
  { key: 'county' as const, label: 'County' },
  { key: 'id' as const, label: 'Registration ID' },
]

function toExportRows(items: Attendee[]) {
  return items.map((item) => {
    const row: Record<string, string> = {}
    EXPORT_COLUMNS.forEach(({ key, label }) => {
      if (key === 'checkInTime') {
        row[label] = formatDateTime(item.checkInTime)
      } else {
        row[label] = String(item[key] || '')
      }
    })
    return row
  })
}

export function exportToCSV(items: Attendee[], filename = 'attendance-export') {
  const rows = toExportRows(items)
  if (rows.length === 0) return

  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers.map((h) => `"${String(row[h]).replace(/"/g, '""')}"`).join(','),
    ),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  saveAs(blob, `${filename}.csv`)
}

export function exportToExcel(items: Attendee[], filename = 'attendance-export') {
  const rows = toExportRows(items)
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance')
  const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  saveAs(new Blob([buffer], { type: 'application/octet-stream' }), `${filename}.xlsx`)
}

export function printAttendance(items: Attendee[]) {
  const rows = toExportRows(items)
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Attendance Report</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        h1 { font-size: 18px; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; }
        th { background: #f5f5f5; }
        @media print { body { padding: 0; } }
      </style>
    </head>
    <body>
      <h1>VOV Event Attendance — ${new Date().toLocaleDateString()}</h1>
      <table>
        <thead>
          <tr>${Object.keys(rows[0] || {}).map((h) => `<th>${h}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.map((row) => `<tr>${Object.values(row).map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `
  const win = window.open('', '_blank')
  if (win) {
    win.document.write(html)
    win.document.close()
    win.print()
  }
}
