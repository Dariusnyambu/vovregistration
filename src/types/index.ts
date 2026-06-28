export type UserRole = 'Admin' | 'Staff'

export interface StaffUser {
  name: string
  username: string
  role: UserRole
  token: string
}

export interface Attendee {
  rowIndex: number
  id: string
  timestamp: string
  fullName: string
  phone: string
  email: string
  gender: string
  county: string
  town: string
  churchName: string
  churchLocation: string
  position: string
  registrationType: string
  notes: string
  attendanceStatus: string
  checkInTime: string
  checkedInBy: string
  attendanceDate: string
  organization: string
}

export interface DashboardStats {
  totalRegistrations: number
  totalCheckedIn: number
  walkIns: number
  remaining: number
  attendancePercentage: number
  recentCheckIns: RecentCheckIn[]
}

export interface RecentCheckIn {
  id: string
  fullName: string
  phone: string
  checkInTime: string
  checkedInBy: string
  registrationType: string
}

export interface AttendanceReport {
  totalRegistered: number
  present: number
  walkIns: number
  absent: number
  attendancePercentage: number
  byRegistrationType: { type: string; count: number; present: number }[]
  byCounty: { county: string; count: number; present: number }[]
  hourlyCheckIns: { hour: string; count: number }[]
}

export interface ApiResponse<T = unknown> {
  success: boolean
  message?: string
  data?: T
  token?: string
  user?: Omit<StaffUser, 'token'>
  isDuplicate?: boolean
  id?: string
}

export interface WalkInFormData {
  fullName: string
  phone: string
  email: string
  organization: string
  category: string
  notes?: string
}

export interface AttendanceFilters {
  search: string
  status: string
  registrationType: string
  page: number
  pageSize: number
  sortBy: string
  sortDir: 'asc' | 'desc'
}

export interface PaginatedAttendees {
  items: Attendee[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
