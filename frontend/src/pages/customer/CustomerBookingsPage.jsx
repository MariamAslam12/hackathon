import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, PlusCircle } from 'lucide-react'
import api from '../../services/api'
import { getSocket } from '../../services/socket'
import { formatPkr } from '../../utils/constants'
import { StatusBadge, VerifiedBadge } from '../../components/StatusBadge'

const STATUS_TABS = ['All', 'Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled']

const CustomerBookingsPage = () => {
  const [bookings, setBookings] = useState([])
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const reloadBookings = useCallback(async () => {
    const params = new URLSearchParams()
    if (statusFilter !== 'All') params.set('status', statusFilter)
    if (search.trim()) params.set('search', search.trim())
    try {
      const { data } = await api.get(`/bookings?${params.toString()}`)
      setBookings(data.bookings || [])
    } catch {
      // Ignore
    }
  }, [statusFilter, search])

  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    if (statusFilter !== 'All') params.set('status', statusFilter)
    if (search.trim()) params.set('search', search.trim())

    api
      .get(`/bookings?${params.toString()}`)
      .then(({ data }) => {
        if (active) setBookings(data.bookings || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [statusFilter, search])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return undefined
    const onUpdated = (payload) => {
      if (payload?.booking?._id) {
        setBookings((prev) =>
          prev.map((b) => (b._id === payload.booking._id ? payload.booking : b)),
        )
      }
      reloadBookings()
    }
    socket.off('booking:updated', onUpdated)
    socket.on('booking:updated', onUpdated)
    return () => {
      socket.off('booking:updated', onUpdated)
    }
  }, [reloadBookings])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">My Bookings</h2>
          <p className="text-xs text-slate-500">Track live service status, pay via Wallet, or view receipts</p>
        </div>

        <Link
          to="/customer/book"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
        >
          <PlusCircle className="h-4 w-4" />
          New Booking
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {STATUS_TABS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                statusFilter === st
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SH-2026-..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No bookings found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div
              key={b._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-emerald-700">{b.trackingNumber}</span>
                  <StatusBadge status={b.status} />
                  <StatusBadge status={`Pay: ${b.paymentStatus}`} />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {b.service?.serviceName || 'Service'}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{b.provider?.fullName}</span>
                  <VerifiedBadge verified={b.provider?.verified} />
                  <span>•</span>
                  <span>{b.area}</span>
                  <span>•</span>
                  <span>
                    {b.scheduledDate} at {b.scheduledTime}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-base font-extrabold text-slate-900">
                  {formatPkr(b.quotedPricePkr)}
                </span>
                <Link
                  to={`/customer/bookings/${b._id}`}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Track & Manage
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default CustomerBookingsPage
