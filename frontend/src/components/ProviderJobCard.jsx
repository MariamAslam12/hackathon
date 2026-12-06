import { formatPkr } from '../utils/constants'
import { StatusBadge } from './StatusBadge'

const ACTIVE_NEXT_ACTION = {
  Accepted: { label: 'Mark On the Way', status: 'On the way', note: 'Provider is on the way.' },
  'On the way': {
    label: 'Mark In Progress',
    status: 'In Progress',
    note: 'Provider started work.',
  },
  'In Progress': {
    label: 'Mark Completed',
    status: 'Completed',
    note: 'Job completed by provider.',
  },
}

const ProviderJobCard = ({ booking, updatingId, onUpdateStatus }) => {
  const isUpdating = updatingId === booking._id
  const nextAction = ACTIVE_NEXT_ACTION[booking.status]

  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-emerald-700">{booking.trackingNumber}</span>
          <StatusBadge status={booking.status} />
          <StatusBadge status={`Pay: ${booking.paymentStatus}`} />
        </div>
        <p className="text-sm font-bold text-slate-900">
          {booking.service?.serviceName || 'Service'} — {booking.customer?.fullName || 'Customer'}
        </p>
        <p className="text-xs text-slate-500">
          {booking.area} • {booking.scheduledDate} at {booking.scheduledTime} •{' '}
          <span className="font-bold text-slate-800">{formatPkr(booking.quotedPricePkr)}</span>
        </p>
        {booking.problemDescription && (
          <p className="text-xs text-slate-600">{booking.problemDescription}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {booking.status === 'Requested' && (
          <>
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onUpdateStatus(booking._id, 'Accepted', 'Accepted by provider.')}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
            >
              {isUpdating ? 'Updating...' : 'Accept'}
            </button>
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onUpdateStatus(booking._id, 'Cancelled', 'Rejected by provider.')}
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
            >
              Reject
            </button>
          </>
        )}

        {nextAction && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onUpdateStatus(booking._id, nextAction.status, nextAction.note)}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
            {isUpdating ? 'Updating...' : nextAction.label}
          </button>
        )}

        {booking.status === 'Accepted' && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onUpdateStatus(booking._id, 'Cancelled', 'Cancelled by provider.')}
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}

export default ProviderJobCard
