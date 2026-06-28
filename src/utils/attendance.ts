import type { Attendee, ApiResponse, PaginatedAttendees } from '../types'
import { isCheckedIn } from './formatters'

export function paginateAttendees(
  attendees: Attendee[],
  filters: Record<string, string | number>,
): PaginatedAttendees {
  const search = String(filters.search || '').toLowerCase().trim()
  const statusFilter = String(filters.status || '').toLowerCase().trim()
  const typeFilter = String(filters.registrationType || '').toLowerCase().trim()
  const page = Number(filters.page) || 1
  const pageSize = Number(filters.pageSize) || 25
  const sortBy = String(filters.sortBy || 'fullName')
  const sortDir = filters.sortDir === 'desc' ? 'desc' : 'asc'

  let items = [...attendees]

  if (search) {
    const qPhone = search.replace(/\D/g, '')
    items = items.filter((a) => {
      const phone = a.phone.replace(/\D/g, '')
      return (
        a.fullName.toLowerCase().includes(search) ||
        (qPhone && phone.includes(qPhone)) ||
        a.email.toLowerCase().includes(search) ||
        a.id.toLowerCase().includes(search)
      )
    })
  }

  if (statusFilter) {
    items = items.filter((a) => {
      const checked = isCheckedIn(a.attendanceStatus, a.checkInTime)
      if (statusFilter === 'present') return checked
      if (statusFilter === 'absent') return !checked
      return a.attendanceStatus.toLowerCase() === statusFilter
    })
  }

  if (typeFilter) {
    items = items.filter((a) => a.registrationType.toLowerCase() === typeFilter)
  }

  const sortFields: (keyof Attendee)[] = [
    'fullName', 'phone', 'email', 'registrationType',
    'attendanceStatus', 'checkInTime', 'checkedInBy',
  ]
  const field = sortFields.includes(sortBy as keyof Attendee) ? (sortBy as keyof Attendee) : 'fullName'

  items.sort((a, b) => {
    const aVal = String(a[field] || '').toLowerCase()
    const bVal = String(b[field] || '').toLowerCase()
    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
    return sortDir === 'desc' ? -cmp : cmp
  })

  const total = items.length
  const totalPages = Math.ceil(total / pageSize) || 1
  const start = (page - 1) * pageSize

  return {
    items: items.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    totalPages,
  }
}

export function parseApiResponse<T>(raw: unknown): ApiResponse<T> {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as ApiResponse<T>
    } catch {
      throw new Error('Invalid API response — check VITE_API_URL and redeploy Apps Script')
    }
  }
  if (raw && typeof raw === 'object') {
    return raw as ApiResponse<T>
  }
  throw new Error('Empty API response — check VITE_API_URL')
}

export function getApiErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return 'Unknown error loading data'
}
