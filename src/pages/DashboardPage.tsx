import { useMemo } from 'react'
import { Users, UserCheck, UserPlus, Percent } from 'lucide-react'
import { StatCard } from '../components/dashboard/StatCard'
import { RecentCheckIns } from '../components/dashboard/RecentCheckIns'
import { StatCardSkeleton } from '../components/ui/Skeleton'
import { useAttendees } from '../hooks/useAttendees'
import { computeDashboardStats } from '../utils/stats'

export function DashboardPage() {
  const { data: attendees, isLoading, isError } = useAttendees()

  const stats = useMemo(
    () => (attendees ? computeDashboardStats(attendees) : null),
    [attendees],
  )

  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300">
        Failed to load dashboard. Check your API connection and VITE_API_URL.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-sm text-gray-500">Live overview · syncs every 60s</p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard title="Total Registrations" value={stats?.totalRegistrations ?? 0} icon={Users} color="bg-blue-500" index={0} />
          <StatCard title="Checked In" value={stats?.totalCheckedIn ?? 0} icon={UserCheck} color="bg-emerald-500" index={1} />
          <StatCard title="Walk-ins" value={stats?.walkIns ?? 0} icon={UserPlus} color="bg-purple-500" index={2} />
          <StatCard title="Remaining" value={stats?.remaining ?? 0} icon={Users} color="bg-amber-500" index={3} />
          <StatCard title="Attendance" value={`${stats?.attendancePercentage ?? 0}%`} icon={Percent} color="bg-primary-600" index={4} />
        </div>
      )}

      <RecentCheckIns checkIns={stats?.recentCheckIns ?? []} />
    </div>
  )
}
