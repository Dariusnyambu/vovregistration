import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAttendeesRaw } from '../api/client'
import { normalizeAttendees } from '../utils/normalizeAttendee'
import type { Attendee } from '../types'

export const ATTENDEES_KEY = ['attendees'] as const

/** One API fetch, cached — all pages search/filter locally */
export function useAttendees() {
  return useQuery({
    queryKey: ATTENDEES_KEY,
    queryFn: async () => {
      const raw = await fetchAttendeesRaw()
      return normalizeAttendees(raw)
    },
    staleTime: 2 * 60_000,
    gcTime: 10 * 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  })
}

export function useInvalidateAttendees() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ATTENDEES_KEY })
}

export function useUpdateAttendeeCache() {
  const qc = useQueryClient()
  return (updater: (prev: Attendee[]) => Attendee[]) => {
    qc.setQueryData<Attendee[]>(ATTENDEES_KEY, (prev) => updater(prev ?? []))
  }
}
