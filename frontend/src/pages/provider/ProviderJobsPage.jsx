import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../../services/api'
import { getSocket } from '../../services/socket'
import ProviderJobCard from '../../components/ProviderJobCard'

const TABS = ['All', 'Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled']

const ProviderJobsPage = () => {
  const [bookings, setBookings] = useState([])
  const [providerVerified, setProviderVerified] = useState(true)
  const [tab, setTab] = useState('All')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)

  const loadJobs = useCallback(async () => {
    const qs = tab !== 'All' ? `?status=${encodeURIComponent(tab)}&limit=200` : '?limit=200'
    const { data } = await api.get(`/bookings${qs}`)
    setBookings(data.bookings || [])
    if (typeof data.providerVerified === 'boolean') {
      setProviderVerified(data.providerVerified)
    }
  }, [tab])

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => loadJobs())
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [loadJobs])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return undefined

    const refresh = () => loadJobs().catch(() => {})
    socket.off('booking:new', refresh)
    socket.off('booking:updated', refresh)
    socket.on('booking:new', refresh)
    socket.on('booking:updated', refresh)

    return () => {
      socket.off('booking:new', refresh)
      socket.off('booking:updated', refresh)
    }
  }, [loadJobs])

  const transition = async (bookingId, status, note) => {
    if (updatingId) return
    setUpdatingId(bookingId)
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/status`, {
        status,
        note: note || `Provider updated job status to ${status}.`,
      })
      if (data?.booking?._id) {
        setBookings((prev) => {
          const updatedList = prev.map((b) => (b._id === data.booking._id ? data.booking : b))
          return tab === 'All' ? updatedList : updatedList.filter((b) => b.status === tab)
        })
      }
      toast.success(`Updated to ${status}`)
      await loadJobs()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Job Management</h2>
        <p className="text-xs text-slate-500">Accept incoming bookings and update live progress</p>
      </div>

      {!providerVerified ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          Your provider account is not verified yet. Only verified providers can receive or manage bookings.
        </div>
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  tab === t
                    ? 'bg-emerald-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
          ) : bookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No jobs in this status.
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <ProviderJobCard
                  key={b._id}
                  booking={b}
                  updatingId={updatingId}
                  onUpdateStatus={transition}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default ProviderJobsPage
