export const KARACHI_AREAS = [
  'DHA',
  'Clifton',
  'PECHS',
  'Gulshan-e-Iqbal',
  'Gulistan-e-Johar',
  'North Nazimabad',
  'Nazimabad',
  'FB Area',
  'Saddar',
  'Malir',
  'Korangi',
  'Lyari',
]

export const PAYMENT_METHODS = [
  'Sahulat Wallet',
  'Raast',
  'JazzCash',
  'Easypaisa',
  'Card',
  'Cash on Service',
]

export const BOOKING_STATUS_ORDER = [
  'Requested',
  'Accepted',
  'On the way',
  'In Progress',
  'Completed',
]

export const STATUS_BADGE_MAP = {
  Requested: 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-sky-50 text-sky-700 border-sky-200',
  'On the way': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-purple-50 text-purple-700 border-purple-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  'No-show': 'bg-slate-100 text-slate-600 border-slate-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Successful: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200',
  Refunded: 'bg-slate-100 text-slate-700 border-slate-200',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
}

export const formatPkr = (amount) => {
  const num = Number(amount || 0)
  return `Rs. ${num.toLocaleString('en-PK')}`
}

export const formatDateTime = (value) => {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString('en-PK', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return String(value)
  }
}

export const CATEGORY_STYLES = {
  'Home Services': { bg: 'bg-emerald-50', text: 'text-emerald-700', accent: 'from-emerald-600 to-teal-700' },
  Health: { bg: 'bg-sky-50', text: 'text-sky-700', accent: 'from-sky-600 to-cyan-700' },
  'Bills & Top-ups': { bg: 'bg-amber-50', text: 'text-amber-700', accent: 'from-amber-600 to-orange-700' },
  Education: { bg: 'bg-violet-50', text: 'text-violet-700', accent: 'from-violet-600 to-purple-700' },
  'Appliance Repair': { bg: 'bg-teal-50', text: 'text-teal-700', accent: 'from-teal-600 to-emerald-700' },
  'Beauty Services': { bg: 'bg-rose-50', text: 'text-rose-700', accent: 'from-rose-600 to-pink-700' },
}

export const getRoleHomePath = (role) => {
  if (role === 'admin') return '/admin'
  if (role === 'provider') return '/provider'
  return '/customer'
}
