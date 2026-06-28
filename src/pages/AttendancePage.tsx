import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Printer,
  Search,
  ArrowUpDown,
} from 'lucide-react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { TableSkeleton } from '../components/ui/Skeleton'
import { exportToCSV, exportToExcel, printAttendance } from '../utils/export'
import { formatDateTime, isCheckedIn } from '../utils/formatters'
import { paginateAttendees } from '../utils/attendance'
import { useAttendees } from '../hooks/useAttendees'
import type { Attendee } from '../types'

export function AttendancePage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [registrationType, setRegistrationType] = useState('')
  const [page, setPage] = useState(1)
  const [sortBy, setSortBy] = useState('fullName')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const pageSize = 25

  const { data: attendees = [], isLoading, isError } = useAttendees()

  const data = useMemo(
    () =>
      paginateAttendees(attendees, {
        search,
        status,
        registrationType,
        page,
        pageSize,
        sortBy,
        sortDir,
      }),
    [attendees, search, status, registrationType, page, pageSize, sortBy, sortDir],
  )

  const handleExport = (type: 'csv' | 'excel' | 'print') => {
    const items = paginateAttendees(attendees, {
      search,
      status,
      registrationType,
      page: 1,
      pageSize: 100000,
      sortBy,
      sortDir,
    }).items
    const filename = `vov-attendance-${new Date().toISOString().slice(0, 10)}`
    if (type === 'csv') exportToCSV(items, filename)
    else if (type === 'excel') exportToExcel(items, filename)
    else printAttendance(items)
  }

  const toggleSort = (field: string) => {
    if (sortBy === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortBy(field)
      setSortDir('asc')
    }
  }

  const SortHeader = ({ field, label }: { field: string; label: string }) => (
    <th className="px-4 py-3 text-left">
      <button
        onClick={() => toggleSort(field)}
        className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
      >
        {label}
        <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Attendance</h1>
          <p className="text-sm text-gray-500">{data.total} total records</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv')}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleExport('excel')}>
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleExport('print')}>
            <Printer className="h-4 w-4" /> Print
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search..."
                className="w-full rounded-xl border border-gray-200 py-2 pl-10 pr-4 text-sm dark:border-gray-700 dark:bg-gray-800"
              />
            </div>
            <select
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1) }}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            >
              <option value="">All Status</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
            </select>
            <select
              value={registrationType}
              onChange={(e) => { setRegistrationType(e.target.value); setPage(1) }}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
            >
              <option value="">All Types</option>
              <option value="walk-in">Walk-in</option>
            </select>
          </div>
        </CardHeader>
        <CardBody className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-6"><TableSkeleton /></div>
          ) : isError ? (
            <p className="p-6 text-red-500">Failed to load attendance data.</p>
          ) : (
            <table className="w-full min-w-[800px]">
              <thead className="border-b border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
                <tr>
                  <SortHeader field="fullName" label="Name" />
                  <SortHeader field="phone" label="Phone" />
                  <SortHeader field="email" label="Email" />
                  <SortHeader field="registrationType" label="Type" />
                  <SortHeader field="attendanceStatus" label="Status" />
                  <SortHeader field="checkInTime" label="Check-in Time" />
                  <SortHeader field="checkedInBy" label="Checked In By" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.items.map((row: Attendee) => (
                  <tr key={row.rowIndex} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3 text-sm font-medium">{row.fullName}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{row.phone}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{row.email}</td>
                    <td className="px-4 py-3"><Badge variant="info">{row.registrationType || '—'}</Badge></td>
                    <td className="px-4 py-3">
                      <Badge variant={isCheckedIn(row.attendanceStatus, row.checkInTime) ? 'success' : 'warning'}>
                        {isCheckedIn(row.attendanceStatus, row.checkInTime) ? 'Present' : 'Absent'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDateTime(row.checkInTime)}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{row.checkedInBy || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 dark:border-gray-800">
              <p className="text-sm text-gray-500">
                Page {data.page} of {data.totalPages}
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="secondary" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
