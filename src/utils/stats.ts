import type { Attendee, AttendanceReport, DashboardStats, RecentCheckIn } from '../types'
import { isCheckedIn } from './formatters'

export function searchAttendees(attendees: Attendee[], q: string, limit = 20): Attendee[] {
  const query = q.toLowerCase().trim()
  if (query.length < 2) return []

  const qPhone = query.replace(/\D/g, '')

  return attendees
    .filter((a) => {
      const phone = a.phone.replace(/\D/g, '')
      return (
        a.fullName.toLowerCase().includes(query) ||
        (qPhone.length >= 2 && phone.includes(qPhone)) ||
        a.email.toLowerCase().includes(query) ||
        a.id.toLowerCase().includes(query)
      )
    })
    .slice(0, limit)
}

export function computeDashboardStats(attendees: Attendee[]): DashboardStats {
  const checkedIn = attendees.filter((a) => isCheckedIn(a.attendanceStatus, a.checkInTime))
  const walkIns = attendees.filter((a) => a.registrationType.toLowerCase() === 'walk-in')
  const total = attendees.length

  const recentCheckIns: RecentCheckIn[] = checkedIn
    .sort((a, b) => new Date(b.checkInTime || 0).getTime() - new Date(a.checkInTime || 0).getTime())
    .slice(0, 10)
    .map((a) => ({
      id: a.id,
      fullName: a.fullName,
      phone: a.phone,
      checkInTime: a.checkInTime,
      checkedInBy: a.checkedInBy,
      registrationType: a.registrationType,
    }))

  return {
    totalRegistrations: total,
    totalCheckedIn: checkedIn.length,
    walkIns: walkIns.length,
    remaining: total - checkedIn.length,
    attendancePercentage: total > 0 ? Math.round((checkedIn.length / total) * 100) : 0,
    recentCheckIns,
  }
}

export function computeAttendanceReport(attendees: Attendee[]): AttendanceReport {
  const stats = computeDashboardStats(attendees)

  const typeMap = new Map<string, { type: string; count: number; present: number }>()
  const countyMap = new Map<string, { county: string; count: number; present: number }>()
  const hourMap = new Map<string, number>()

  for (const a of attendees) {
    const type = a.registrationType || 'Unknown'
    const county = a.county || 'Unknown'
    const checked = isCheckedIn(a.attendanceStatus, a.checkInTime)

    const t = typeMap.get(type) || { type, count: 0, present: 0 }
    t.count++
    if (checked) t.present++
    typeMap.set(type, t)

    const c = countyMap.get(county) || { county, count: 0, present: 0 }
    c.count++
    if (checked) c.present++
    countyMap.set(county, c)

    if (checked && a.checkInTime) {
      const hour = new Date(a.checkInTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).slice(0, 2) + ':00'
      hourMap.set(hour, (hourMap.get(hour) || 0) + 1)
    }
  }

  return {
    totalRegistered: stats.totalRegistrations,
    present: stats.totalCheckedIn,
    walkIns: stats.walkIns,
    absent: stats.remaining,
    attendancePercentage: stats.attendancePercentage,
    byRegistrationType: [...typeMap.values()],
    byCounty: [...countyMap.values()],
    hourlyCheckIns: [...hourMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([hour, count]) => ({ hour, count })),
  }
}

export function patchAttendeeInList(
  attendees: Attendee[],
  rowIndex: number,
  patch: Partial<Attendee>,
): Attendee[] {
  return attendees.map((a) => (a.rowIndex === rowIndex ? { ...a, ...patch } : a))
}
