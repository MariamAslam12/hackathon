import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  Star,
  XCircle,
} from 'lucide-react'
import api from '../../services/api'
import { getSocket } from '../../services/socket'
import { useAuth } from '../../hooks/useAuth'
import {
  BOOKING_STATUS_ORDER,
  PAYMENT_METHODS,
  formatDateTime,
  formatPkr,
} from '../../utils/constants'
import { StatusBadge, VerifiedBadge } from '../../components/StatusBadge'

const BookingDetailsPage = () => {
  const { id } = useParams()
  const { setWalletBalancePkr } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)
  const [payMethod, setPayMethod] = useState('Sahulat Wallet')
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [reviewing, setReviewing] = useState(false)

  // Stable idempotency key per payment attempt on this booking
  const [idempotencyKey] = useState(() => `pay-${id}-${crypto.randomUUID()}`)

  const fetchDetails = useCallback(async () => {
    try {
      const res = await api.get(`/bookings/${id}`)
      setData(res.data)
      if (res.data.booking?.paymentMethod) {
        setPayMethod(res.data.booking.paymentMethod)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load booking')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    let active = true
    api
      .get(`/bookings/${id}`)
      .then((res) => {
        if (!active) return
        setData(res.data)
        if (res.data.booking?.paymentMethod) {
          setPayMethod(res.data.booking.paymentMethod)
        }
      })
      .catch((err) => {
        if (active) toast.error(err.response?.data?.message || 'Failed to load booking')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  // Real-time Socket.IO subscription for live tracking updates
  useEffect(() => {
    const socket = getSocket()
    if (!socket || !id) return undefined

    socket.emit('booking:subscribe', id)
    const onUpdated = (payload) => {
      if (payload.bookingId === id) {
        fetchDetails()
      }
    }

    socket.on('booking:updated', onUpdated)
    return () => {
      socket.emit('booking:unsubscribe', id)
      socket.off('booking:updated', onUpdated)
    }
  }, [id, fetchDetails])

  const handlePay = async () => {
    setPaying(true)
    try {
      const res = await api.post(
        '/payments/pay',
        {
          bookingId: id,
          paymentMethod: payMethod,
          idempotencyKey,
        },
        {
          headers: { 'Idempotency-Key': idempotencyKey },
        },
      )
      toast.success(res.data.message || 'Payment confirmed!')
      if (typeof res.data.walletBalancePkr === 'number') {
        setWalletBalancePkr(res.data.walletBalancePkr)
      }
      await fetchDetails()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed')
    } finally {
      setPaying(false)
    }
  }

  const handleCancel = async () => {
    try {
      await api.patch(`/bookings/${id}/status`, {
        status: 'Cancelled',
        note: 'Cancelled by customer.',
      })
      toast.success('Booking cancelled')
      await fetchDetails()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel booking')
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    setReviewing(true)
    try {
      await api.post(`/bookings/${id}/review`, { rating, comment })
      toast.success('Thank you for your review!')
      await fetchDetails()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review')
    } finally {
      setReviewing(false)
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
  }

  if (!data?.booking) {
    return <div className="p-8 text-center text-sm text-slate-600">Booking not found.</div>
  }

  const { booking, history = [], payment, review } = data
  const activeStepIndex = BOOKING_STATUS_ORDER.indexOf(booking.status)
  const canPay = booking.status !== 'Cancelled' && booking.paymentStatus !== 'Successful'
  const canCancel = ['Requested', 'Accepted'].includes(booking.status)

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to="/customer/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Bookings
      </Link>

      {/* Top Summary Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
                {booking.trackingNumber}
              </span>
              <StatusBadge status={booking.status} />
              <StatusBadge status={`Payment: ${booking.paymentStatus}`} />
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              {booking.service?.serviceName}
            </h2>
            <p className="mt-1 text-xs text-slate-600">{booking.problemDescription}</p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Quoted Amount</p>
            <p className="text-2xl font-extrabold text-emerald-700">
              {formatPkr(booking.quotedPricePkr)}
            </p>
            {payment && (
              <Link
                to={`/customer/receipt/${booking._id}`}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <FileText className="h-3.5 w-3.5" />
                View Receipt
              </Link>
            )}
          </div>
        </div>

        {/* Live Stepper */}
        {booking.status !== 'Cancelled' && booking.status !== 'No-show' && (
          <div className="mt-6 grid grid-cols-5 gap-2 border-t border-slate-100 pt-5">
            {BOOKING_STATUS_ORDER.map((step, idx) => {
              const reached = activeStepIndex >= idx
              return (
                <div key={step} className="text-center">
                  <div
                    className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      reached
                        ? 'bg-emerald-700 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-400'
                    }`}
                  >
                    {reached ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <p
                    className={`mt-1.5 text-[11px] font-semibold ${
                      reached ? 'text-emerald-800' : 'text-slate-400'
                    }`}
                  >
                    {step}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Provider, Schedule & Immutable History */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Provider & Slot Details</h3>
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <span className="text-slate-500 block">Assigned Provider</span>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{booking.provider?.fullName}</span>
                  <VerifiedBadge verified={booking.provider?.verified} />
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <span className="text-slate-500 block">Scheduled Slot</span>
                <span className="mt-1 block text-sm font-bold text-slate-900">
                  {booking.scheduledDate} at {booking.scheduledTime}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 sm:col-span-2">
                <span className="text-slate-500 block">Service Location</span>
                <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-slate-900">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  {booking.address || booking.area}, {booking.city}
                </span>
              </div>
            </div>
          </div>

          {/* Immutable Booking History */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900">
              Immutable Status History
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Permanent audit trail recorded on every status transition.
            </p>
            <div className="mt-4 space-y-4">
              {history.map((h) => (
                <div key={h._id} className="flex items-start gap-3 border-l-2 border-emerald-600 pl-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-slate-900">{h.newStatus}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                        by {h.changedByRole}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{h.note}</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3" /> {formatDateTime(h.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Payment & Actions */}
        <div className="lg:col-span-5 space-y-6">
          {canPay && (
            <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-emerald-700" />
                <h3 className="text-base font-extrabold text-slate-900">
                  Simulated Booking Payment
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Protected by idempotency key <code className="font-mono text-[11px]">{idempotencyKey.slice(0, 20)}...</code> to prevent duplicate charges.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700">Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handlePay}
                disabled={paying}
                className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {paying ? 'Processing...' : `Pay ${formatPkr(booking.quotedPricePkr)} (Simulated)`}
              </button>
            </div>
          )}

          {canCancel && (
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <button
                type="button"
                onClick={handleCancel}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-4 w-4" />
                Cancel Booking
              </button>
            </div>
          )}

          {booking.status === 'Completed' && !review && (
            <form
              onSubmit={handleReviewSubmit}
              className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3"
            >
              <h3 className="text-base font-extrabold text-slate-900">Rate Your Experience</h3>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share feedback on punctuality and quality..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={reviewing}
                className="w-full rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                {reviewing ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}

          {review && (
            <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5 text-xs">
              <p className="font-bold text-emerald-900">Your Review ({review.rating}/5)</p>
              <p className="mt-1 text-emerald-800">{review.comment}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default BookingDetailsPage
