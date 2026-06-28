import { useForm } from 'react-hook-form'
import { UserPlus } from 'lucide-react'
import type { WalkInFormData } from '../../types'
import { Button } from '../ui/Button'
import { Card, CardBody, CardHeader } from '../ui/Card'
import { Input } from '../ui/Input'

interface WalkInFormProps {
  onSubmit: (data: WalkInFormData) => void
  loading?: boolean
  defaultPhone?: string
}

export function WalkInForm({ onSubmit, loading, defaultPhone }: WalkInFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<WalkInFormData>({
    defaultValues: { phone: defaultPhone || '' },
  })

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-primary-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Quick Walk-in Registration</h3>
        </div>
        <p className="mt-1 text-sm text-gray-500">Register and check in a new attendee instantly.</p>
      </CardHeader>
      <CardBody>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name *"
            {...register('fullName', { required: 'Name is required' })}
            error={errors.fullName?.message}
          />
          <Input
            label="Phone Number *"
            {...register('phone', { required: 'Phone is required' })}
            error={errors.phone?.message}
          />
          <Input
            label="Email"
            type="email"
            {...register('email')}
          />
          <Input
            label="Organization"
            {...register('organization')}
          />
          <Input
            label="Category"
            {...register('category')}
          />
          <div className="sm:col-span-2">
            <Input
              label="Notes (optional)"
              {...register('notes')}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="success" size="lg" loading={loading} className="w-full sm:w-auto">
              <UserPlus className="h-5 w-5" />
              Register & Check In
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  )
}
