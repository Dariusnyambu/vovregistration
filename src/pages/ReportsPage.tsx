import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { Download, FileSpreadsheet } from 'lucide-react'
import { StatCard } from '../components/dashboard/StatCard'
import { StatCardSkeleton } from '../components/ui/Skeleton'
import { Button } from '../components/ui/Button'
import { Card, CardBody, CardHeader } from '../components/ui/Card'
import { exportToCSV, exportToExcel } from '../utils/export'
import { Users, UserCheck, UserPlus, UserX, Percent } from 'lucide-react'
import { useAttendees } from '../hooks/useAttendees'
import { computeAttendanceReport } from '../utils/stats'

const COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4']

export function ReportsPage() {
  const { data: attendees = [], isLoading, isError } = useAttendees()

  const data = useMemo(
    () => (attendees.length ? computeAttendanceReport(attendees) : null),
    [attendees],
  )

  const handleExport = (type: 'csv' | 'excel') => {
    if (!attendees.length) return
    const filename = `vov-report-${new Date().toISOString().slice(0, 10)}`
    if (type === 'csv') exportToCSV(attendees, filename)
    else exportToExcel(attendees, filename)
  }

  const pieData = data
    ? [
        { name: 'Present', value: data.present },
        { name: 'Absent', value: data.absent },
      ]
    : []

  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-800 dark:bg-red-950/30">
        Failed to load report data.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reports</h1>
          <p className="text-sm text-gray-500">Attendance analytics and export</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => handleExport('csv')}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleExport('excel')}>
            <FileSpreadsheet className="h-4 w-4" /> Export Excel
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard title="Total Registered" value={data?.totalRegistered ?? 0} icon={Users} color="bg-blue-500" />
          <StatCard title="Present" value={data?.present ?? 0} icon={UserCheck} color="bg-emerald-500" />
          <StatCard title="Walk-ins" value={data?.walkIns ?? 0} icon={UserPlus} color="bg-purple-500" />
          <StatCard title="Absent" value={data?.absent ?? 0} icon={UserX} color="bg-amber-500" />
          <StatCard title="Attendance Rate" value={`${data?.attendancePercentage ?? 0}%`} icon={Percent} color="bg-primary-600" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Attendance Overview</h2>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={4}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Check-ins by Hour</h2>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data?.hourlyCheckIns ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <h2 className="text-lg font-semibold">By Registration Type</h2>
          </CardHeader>
          <CardBody>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data?.byRegistrationType ?? []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" name="Registered" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="present" name="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        {data?.byCounty && data.byCounty.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <h2 className="text-lg font-semibold">By County</h2>
            </CardHeader>
            <CardBody>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.byCounty.slice(0, 15)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="county" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" height={80} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" name="Registered" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="present" name="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  )
}
