import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  CheckCircle2,
  DollarSign,
  Briefcase,
  FileUp,
  Star,
  MapPin,
} from 'lucide-react'
import api from '../../services/api'
import { getSocket } from '../../services/socket'
import { formatPkr } from '../../utils/constants'
import { StatusBadge } from '../../components/StatusBadge'
import ProviderJobCard from '../../components/ProviderJobCard'

const ProviderDashboard = () => {
  const [profile, setProfile] = useState(null)
  const [earnings, setEarnings] = useState(null)
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)

  const fetchDashboardData = useCallback(async () => {
    const [profRes, earnRes, bookRes] = await Promise.all([
      api.get('/providers/me/profile'),
      api.get('/providers/me/earnings'),
      api.get('/bookings?limit=200'),
    ])
    setProfile(profRes.data.provider)
    setEarnings(earnRes.data)
    setBookings(bookRes.data.bookings || [])
  }, [])

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => fetchDashboardData())
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || 'Failed to load provider dashboard')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchDashboardData])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return undefined

    const handleNewBooking = (newBooking) => {
      if (newBooking && newBooking._id) {
        setBookings((prev) => {
          if (prev.some((b) => b._id === newBooking._id)) return prev
          return [newBooking, ...prev]
        })
      }
      fetchDashboardData().catch(() => {})
    }

    const handleBookingUpdated = (payload) => {
      if (payload?.booking?._id) {
        setBookings((prev) =>
          prev.map((b) => (b._id === payload.booking._id ? payload.booking : b)),
        )
      }
      fetchDashboardData().catch(() => {})
    }

    socket.off('booking:new', handleNewBooking)
    socket.off('booking:updated', handleBookingUpdated)
    socket.on('booking:new', handleNewBooking)
    socket.on('booking:updated', handleBookingUpdated)

    return () => {
      socket.off('booking:new', handleNewBooking)
      socket.off('booking:updated', handleBookingUpdated)
    }
  }, [fetchDashboardData])

  const handleStatusUpdate = async (bookingId, status, note) => {
    if (updatingId) return
    setUpdatingId(bookingId)
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/status`, { status, note })
      if (data?.booking?._id) {
        setBookings((prev) =>
          prev.map((b) => (b._id === data.booking._id ? data.booking : b)),
        )
      }
      toast.success(`Booking ${data?.booking?.trackingNumber || ''} updated to ${status}`)
      await fetchDashboardData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed')
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />

  const isVerified = profile?.verified === true && profile?.verificationStatus === 'Verified'
  const incoming = isVerified ? bookings.filter((b) => b.status === 'Requested') : []
  const active = isVerified
    ? bookings.filter((b) => ['Accepted', 'On the way', 'In Progress'].includes(b.status))
    : []
  const finished = isVerified
    ? bookings.filter((b) => ['Completed', 'Cancelled', 'No-show'].includes(b.status))
    : []

  return (
    <div className="space-y-6">
      {/* Dynamic Authenticated Provider Profile Header & Verification Status */}
      {profile && (
        <div
          className={`flex flex-col justify-between gap-4 rounded-3xl border p-5 sm:flex-row sm:items-center ${
            isVerified
              ? 'border-emerald-200 bg-emerald-50/70'
              : profile.verificationStatus === 'Rejected'
                ? 'border-rose-200 bg-rose-50'
                : 'border-amber-200 bg-amber-50'
          }`}
        >
          <div className="flex items-start gap-3">
            {isVerified ? (
              <ShieldCheck className="mt-0.5 h-6 w-6 text-emerald-700 shrink-0" />
            ) : (
              <ShieldAlert className="mt-0.5 h-6 w-6 text-amber-700 shrink-0" />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  {profile.fullName} — {profile.serviceName}
                </h2>
                <StatusBadge status={profile.verificationStatus} />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span>{profile.category}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  {Number(profile.ratingAvg || 0).toFixed(1)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                  {(profile.areasServed || []).join(', ')}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {isVerified
                  ? 'Your profile is Verified. Customers can book you and see your Verified badge.'
                  : profile.verificationStatus === 'Rejected'
                    ? `Verification Rejected: ${profile.rejectionReason || 'Please re-upload clear documents.'}`
                    : 'Your account is Pending verification. Upload your CNIC & certificates and wait for Admin approval before you can receive or accept bookings.'}
              </p>
            </div>
          </div>

          <Link
            to="/provider/documents"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 shrink-0"
          >
            <FileUp className="h-4 w-4" />
            Manage Documents
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Clock className="h-5 w-5 text-amber-600" />
          <p className="mt-3 text-xs text-slate-500">Incoming Requests</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{incoming.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Briefcase className="h-5 w-5 text-sky-600" />
          <p className="mt-3 text-xs text-slate-500">Active Jobs</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{active.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <p className="mt-3 text-xs text-slate-500">Completed Jobs</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {isVerified ? earnings?.completedJobs || 0 : 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <DollarSign className="h-5 w-5 text-emerald-700" />
          <p className="mt-3 text-xs text-slate-500">Total Earned</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {formatPkr(isVerified ? earnings?.totalEarnedPkr || 0 : 0)}
          </p>
        </div>
      </div>

      {!isVerified ? (
        <section className="rounded-3xl border border-amber-200 bg-white p-6 shadow-xs">
          <h3 className="text-lg font-extrabold text-slate-900">Booking Requests Locked</h3>
          <p className="mt-1 text-xs text-slate-600">
            Your provider status is currently <strong>{profile?.verificationStatus}</strong>. Pending and rejected providers cannot receive or accept customer bookings until an Admin approves your verification documents.
          </p>
        </section>
      ) : (
        <>
          {/* 1. Incoming Job Requests */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Incoming Requests ({incoming.length})
                </h3>
                <p className="text-xs text-slate-500">Accept or reject newly requested bookings</p>
              </div>
              <Link to="/provider/jobs" className="text-xs font-bold text-emerald-700 hover:underline">
                View all jobs →
              </Link>
            </div>

            {incoming.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No pending requests right now.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {incoming.map((b) => (
                  <ProviderJobCard
                    key={b._id}
                    booking={b}
                    updatingId={updatingId}
                    onUpdateStatus={handleStatusUpdate}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 2. Active Jobs */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Active Jobs ({active.length})
              </h3>
              <p className="text-xs text-slate-500">
                Progress accepted jobs through On the way → In Progress → Completed
              </p>
            </div>

            {active.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No active jobs right now.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {active.map((b) => (
                  <ProviderJobCard
                    key={b._id}
                    booking={b}
                    updatingId={updatingId}
                    onUpdateStatus={handleStatusUpdate}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 3. Completed & Cancelled Jobs */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Completed &amp; Past Jobs ({finished.length})
                </h3>
                <p className="text-xs text-slate-500">Recent finished and cancelled bookings</p>
              </div>
              <Link to="/provider/earnings" className="text-xs font-bold text-emerald-700 hover:underline">
                Earnings overview →
              </Link>
            </div>

            {finished.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No completed or cancelled jobs yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {finished.slice(0, 10).map((b) => (
                  <ProviderJobCard
                    key={b._id}
                    booking={b}
                    updatingId={updatingId}
                    onUpdateStatus={handleStatusUpdate}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

export default ProviderDashboard
