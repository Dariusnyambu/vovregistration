import { motion } from 'framer-motion'
import { Clock, User } from 'lucide-react'
import type { RecentCheckIn } from '../../types'
import { formatRelative, formatTime } from '../../utils/formatters'
import { Badge } from '../ui/Badge'
import { Card, CardBody, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'

interface RecentCheckInsProps {
  checkIns: RecentCheckIn[]
}

export function RecentCheckIns({ checkIns }: RecentCheckInsProps) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Check-ins</h2>
      </CardHeader>
      <CardBody className="p-0">
        {checkIns.length === 0 ? (
          <EmptyState
            title="No check-ins yet"
            description="Check-ins will appear here in real time."
          />
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {checkIns.map((item, i) => (
              <motion.div
                key={item.id + item.checkInTime}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-4 px-6 py-4"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
                  <User className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-gray-900 dark:text-white">{item.fullName}</p>
                  <p className="text-xs text-gray-500">{item.phone}</p>
                </div>
                <div className="text-right">
                  <Badge variant={item.registrationType?.toLowerCase() === 'walk-in' ? 'info' : 'success'}>
                    {item.registrationType || 'Registered'}
                  </Badge>
                  <p className="mt-1 flex items-center justify-end gap-1 text-xs text-gray-400">
                    <Clock className="h-3 w-3" />
                    {formatTime(item.checkInTime)} · {formatRelative(item.checkInTime)}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  )
}
