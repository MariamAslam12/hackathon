import { ShieldCheck } from 'lucide-react'
import { STATUS_BADGE_MAP } from '../utils/constants'

export const StatusBadge = ({ status }) => {
  const classes = STATUS_BADGE_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200'
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
    >
      {status}
    </span>
  )
}

export const VerifiedBadge = ({ verified }) => {
  if (!verified) return null
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-700">
      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
      Verified
    </span>
  )
}
