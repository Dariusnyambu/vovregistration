import { motion } from 'framer-motion'
import {
  Mail,
  Phone,
  Building2,
  Calendar,
  CheckCircle2,
  UserCheck,
  Hash,
} from 'lucide-react'
import type { Attendee } from '../../types'
import { formatDate, formatDateTime, isCheckedIn } from '../../utils/formatters'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card, CardBody } from '../ui/Card'

interface AttendeeCardProps {
  attendee: Attendee
  onCheckIn: (attendee: Attendee) => void
  checkingIn?: boolean
}

export function AttendeeCard({ attendee, onCheckIn, checkingIn }: AttendeeCardProps) {
  const checkedIn = isCheckedIn(attendee.attendanceStatus, attendee.checkInTime)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
    >
      <Card>
        <CardBody>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">{attendee.fullName}</h3>
                <Badge variant={checkedIn ? 'success' : 'warning'}>
                  {checkedIn ? 'Present' : 'Not Checked In'}
                </Badge>
                {attendee.registrationType && (
                  <Badge variant="info">{attendee.registrationType}</Badge>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <InfoRow icon={Phone} label={attendee.phone} />
                <InfoRow icon={Mail} label={attendee.email || '—'} />
                <InfoRow icon={Building2} label={attendee.organization || attendee.churchName || '—'} />
                <InfoRow icon={Calendar} label={`Registered ${formatDate(attendee.timestamp)}`} />
                <InfoRow icon={Hash} label={attendee.id} />
              </div>

              {checkedIn && (
                <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
                  <p className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-5 w-5" />
                    Already Checked In
                  </p>
                  <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400">
                    {formatDateTime(attendee.checkInTime)} · by {attendee.checkedInBy || 'Staff'}
                  </p>
                </div>
              )}
            </div>

            {!checkedIn && (
              <Button
                variant="success"
                size="lg"
                loading={checkingIn}
                onClick={() => onCheckIn(attendee)}
                className="w-full lg:w-auto lg:min-w-[180px]"
              >
                <UserCheck className="h-5 w-5" />
                Mark Present
              </Button>
            )}
          </div>
        </CardBody>
      </Card>
    </motion.div>
  )
}

function InfoRow({ icon: Icon, label }: { icon: typeof Phone; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
      <Icon className="h-4 w-4 shrink-0 text-gray-400" />
      <span className="truncate">{label}</span>
    </div>
  )
}
