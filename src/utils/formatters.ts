import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

export function formatDate(date: string | Date | undefined): string {
  if (!date) return '—'
  return dayjs(date).format('MMM D, YYYY')
}

export function formatTime(date: string | Date | undefined): string {
  if (!date) return '—'
  return dayjs(date).format('h:mm A')
}

export function formatDateTime(date: string | Date | undefined): string {
  if (!date) return '—'
  return dayjs(date).format('MMM D, YYYY h:mm A')
}

export function formatRelative(date: string | Date | undefined): string {
  if (!date) return '—'
  return dayjs(date).fromNow()
}

export function isCheckedIn(status: string, checkInTime?: string): boolean {
  const s = (status || '').toLowerCase().trim()
  return s === 'present' || s === 'checked in' || !!checkInTime
}

export function cn(...classes: (string | false | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ')
}
