import { useEffect, useState } from 'react'
import { Download, Search } from 'lucide-react'
import api from '../../services/api'
import { KARACHI_AREAS, formatPkr } from '../../utils/constants'
import { StatusBadge } from '../../components/StatusBadge'

const STATUS_OPTS = ['All', 'Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled', 'No-show']
const CAT_OPTS = ['All', 'Home Services', 'Health', 'Bills & Top-ups', 'Education', 'Appliance Repair', 'Beauty Services']

const AdminBookingsPage = () => {
  const [bookings, setBookings] = useState([])
  const [total, setTotal] = useState(0)
  const [trackingNumber, setTrackingNumber] = useState('')
  const [status, setStatus] = useState('All')
  const [category, setCategory] = useState('All')
  const [area, setArea] = useState('All')

  useEffect(() => {
    const params = new URLSearchParams({ limit: 40 })
    if (trackingNumber.trim()) params.set('trackingNumber', trackingNumber.trim())
    if (status !== 'All') params.set('status', status)
    if (category !== 'All') params.set('category', category)
    if (area !== 'All') params.set('area', area)

    api
      .get(`/admin/bookings?${params.toString()}`)
      .then(({ data }) => {
        setBookings(data.bookings || [])
        setTotal(data.total || 0)
      })
      .catch(() => {})
  }, [trackingNumber, status, category, area])

  const exportCsv = () => {
    const headers = ['TrackingNumber', 'Service', 'Category', 'Customer', 'Provider', 'Area', 'PricePKR', 'Status']
    const rows = bookings.map((b) => [
      b.trackingNumber,
      b.service?.serviceName || '',
      b.service?.category || '',
      b.customer?.fullName || '',
      b.provider?.fullName || '',
      b.area,
      b.quotedPricePkr,
      b.status,
    ])
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sahulat_bookings_export.csv'
    a.click()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Bookings ({total.toLocaleString()})</h2>
          <p className="text-xs text-slate-500">Filter by tracking number, status, category, or Karachi area</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            placeholder="Tracking # (SH-2026-...)"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          {STATUS_OPTS.map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          {CAT_OPTS.map((c) => (
            <option key={c} value={c}>
              Category: {c}
            </option>
          ))}
        </select>
        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          <option value="All">Area: All</option>
          {KARACHI_AREAS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="pb-2.5 font-semibold">Tracking #</th>
              <th className="pb-2.5 font-semibold">Service</th>
              <th className="pb-2.5 font-semibold">Customer</th>
              <th className="pb-2.5 font-semibold">Provider</th>
              <th className="pb-2.5 font-semibold">Area</th>
              <th className="pb-2.5 font-semibold">Date</th>
              <th className="pb-2.5 font-semibold">Price</th>
              <th className="pb-2.5 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <tr key={b._id}>
                <td className="py-3 font-bold text-emerald-700">{b.trackingNumber}</td>
                <td className="py-3">{b.service?.serviceName}</td>
                <td className="py-3">{b.customer?.fullName}</td>
                <td className="py-3">{b.provider?.fullName}</td>
                <td className="py-3">{b.area}</td>
                <td className="py-3">{b.scheduledDate}</td>
                <td className="py-3 font-bold">{formatPkr(b.quotedPricePkr)}</td>
                <td className="py-3">
                  <StatusBadge status={b.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AdminBookingsPage
