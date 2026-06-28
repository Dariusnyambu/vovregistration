import { useMemo, useState, useCallback } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Search, QrCode, Loader2 } from 'lucide-react'
import { attendanceApi } from '../api/client'
import { AttendeeCard } from '../components/search/AttendeeCard'
import { WalkInForm } from '../components/search/WalkInForm'
import { EmptyState } from '../components/ui/EmptyState'
import { useToast } from '../contexts/ToastContext'
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts'
import { useAttendees, useInvalidateAttendees, useUpdateAttendeeCache } from '../hooks/useAttendees'
import { searchAttendees } from '../utils/stats'
import type { Attendee, WalkInFormData } from '../types'

export function SearchPage() {
  const [query, setQuery] = useState('')
  const [checkingInId, setCheckingInId] = useState<number | null>(null)
  const { toast } = useToast()
  const { data: attendees = [], isLoading, isFetching } = useAttendees()
  const invalidateAttendees = useInvalidateAttendees()
  const updateCache = useUpdateAttendeeCache()

  const results = useMemo(
    () => searchAttendees(attendees, query),
    [attendees, query],
  )

  const trimmed = query.trim()
  const showWalkIn = trimmed.length >= 2 && !isLoading && results.length === 0

  const checkInMutation = useMutation({
    mutationFn: (attendee: Attendee) => attendanceApi.checkIn(attendee),
    onMutate: (attendee) => {
      setCheckingInId(attendee.rowIndex)
      updateCache((list) =>
        list.map((a) =>
          a.rowIndex === attendee.rowIndex
            ? {
                ...a,
                attendanceStatus: 'Present',
                checkInTime: new Date().toISOString(),
                checkedInBy: 'Staff',
              }
            : a,
        ),
      )
    },
    onSettled: () => setCheckingInId(null),
    onSuccess: (res) => {
      if (res.success) {
        toast(`${(res.data as Attendee)?.fullName ?? 'Attendee'} checked in!`, 'success')
      } else {
        toast(res.message || 'Check-in failed', 'error')
        invalidateAttendees()
      }
    },
    onError: (err) => {
      toast(err instanceof Error ? err.message : 'Check-in failed', 'error')
      invalidateAttendees()
    },
  })

  const walkInMutation = useMutation({
    mutationFn: (data: WalkInFormData) => attendanceApi.walkIn(data),
    onSuccess: (res) => {
      if (res.success) {
        toast(`${(res.data as Attendee)?.fullName ?? 'Attendee'} registered!`, 'success')
        setQuery('')
        invalidateAttendees()
      } else {
        toast(res.message || 'Registration failed', 'error')
      }
    },
    onError: () => toast('Registration failed', 'error'),
  })

  const focusSearch = useCallback(() => {
    document.getElementById('search-input')?.focus()
  }, [])

  useKeyboardShortcuts({ '/': focusSearch, escape: () => setQuery('') })

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Check-in</h1>
          <p className="text-sm text-gray-500">Instant search · {attendees.length} attendees loaded</p>
        </div>
        {isFetching && !isLoading && (
          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Loader2 className="h-3 w-3 animate-spin" /> Syncing
          </span>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-gray-400" />
        <input
          id="search-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search attendees..."
          autoFocus
          disabled={isLoading}
          className="w-full rounded-2xl border-2 border-gray-200 bg-white py-4 pl-14 pr-4 text-lg shadow-sm transition-colors focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/10 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
        {isLoading && (
          <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-primary-500" />
        )}
      </div>

      <p className="text-xs text-gray-400">
        Tip: Press <kbd className="rounded bg-gray-100 px-1.5 py-0.5 dark:bg-gray-800">/</kbd> to focus search
      </p>

      {results.length > 0 && (
        <div className="space-y-4">
          {results.map((attendee) => (
            <AttendeeCard
              key={attendee.rowIndex}
              attendee={attendee}
              onCheckIn={(a) => checkInMutation.mutate(a)}
              checkingIn={checkingInId === attendee.rowIndex}
            />
          ))}
        </div>
      )}

      {showWalkIn && (
        <div className="space-y-4">
          <EmptyState
            icon={<Search className="h-8 w-8 text-gray-400" />}
            title="No attendee found"
            description={`No results for "${trimmed}". Register as a walk-in below.`}
          />
          <WalkInForm
            defaultPhone={/^\d+$/.test(trimmed.replace(/\D/g, '')) ? trimmed : ''}
            onSubmit={(data) => walkInMutation.mutate(data)}
            loading={walkInMutation.isPending}
          />
        </div>
      )}

      {!trimmed && !isLoading && (
        <EmptyState
          icon={<QrCode className="h-8 w-8 text-gray-400" />}
          title="Start searching"
          description="Type a name, phone, email, or registration ID — results appear instantly."
        />
      )}
    </div>
  )
}
