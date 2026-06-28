import type { Attendee } from '../types'

type RawRow = Record<string, unknown>

function pick(row: RawRow, ...keys: string[]): string {
  for (const key of keys) {
    const val = row[key]
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim()
    }
  }
  return ''
}

/** Normalize API rows (sheet headers or camelCase) into Attendee */
export function normalizeAttendee(raw: RawRow, rowIndex: number): Attendee {
  return {
    rowIndex: Number(raw.rowIndex) || rowIndex,
    id: pick(raw, 'id', 'ID'),
    timestamp: pick(raw, 'timestamp', 'Timestamp'),
    fullName: pick(raw, 'fullName', 'Full Name'),
    phone: pick(raw, 'phone', 'Phone'),
    email: pick(raw, 'email', 'Email'),
    gender: pick(raw, 'gender', 'Gender', 'Gender '),
    county: pick(raw, 'county', 'County'),
    town: pick(raw, 'town', 'Town'),
    churchName: pick(raw, 'churchName', 'Church Name'),
    churchLocation: pick(raw, 'churchLocation', 'Church Location'),
    position: pick(raw, 'position', 'Position'),
    registrationType: pick(raw, 'registrationType', 'Attendance Type'),
    notes: pick(raw, 'notes', 'Notes'),
    attendanceStatus: pick(raw, 'attendanceStatus', 'Attendance Status'),
    checkInTime: pick(raw, 'checkInTime', 'Check-in Time'),
    checkedInBy: pick(raw, 'checkedInBy', 'Checked In By'),
    attendanceDate: pick(raw, 'attendanceDate', 'Attendance Date'),
    organization: pick(raw, 'organization', 'Organization', 'Church Name'),
  }
}

export function normalizeAttendees(rawList: RawRow[]): Attendee[] {
  return rawList.map((raw, i) => normalizeAttendee(raw, i + 2))
}
