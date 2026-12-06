import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Clock, MapPin, CheckCircle2 } from 'lucide-react'
import api from '../../services/api'
import { StatusBadge, VerifiedBadge } from '../../components/StatusBadge'
import { formatDateTime } from '../../utils/constants'

const TrackBookingPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [code, setCode] = useState(searchParams.get('code') || '')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const initial = searchParams.get('code')
    if (!initial) return undefined
    let active = true
    api
      .get(`/bookings/track/${encodeURIComponent(initial.trim())}`)
      .then(({ data }) => {
        if (active) {
          setError('')
          setResult(data)
        }
      })
      .catch((err) => {
        if (active) {
          setResult(null)
          setError(err.response?.data?.message || 'Booking not found')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [searchParams])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!code.trim()) return
    setLoading(true)
    setSearchParams({ code: code.trim() })
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900">Track Your Sahulat Booking</h1>
        <p className="mt-1 text-sm text-slate-600">
          Public tracker shows non-sensitive status updates only. Log in for full details & receipts.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter tracking number (e.g. SH-2026-0001)"
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Track'}
          </button>
        </form>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-8 space-y-6 border-t border-slate-100 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500">Tracking Number</p>
                <p className="text-xl font-extrabold text-slate-900">{result.trackingNumber}</p>
              </div>
              <StatusBadge status={result.status} />
            </div>

            <div className="grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3 text-xs">
              <div>
                <span className="text-slate-500 block">Service</span>
                <span className="font-bold text-slate-900">{result.serviceName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Provider</span>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="font-bold text-slate-900">{result.providerName}</span>
                  <VerifiedBadge verified={result.providerVerified} />
                </div>
              </div>
              <div>
                <span className="text-slate-500 block">Slot & Area</span>
                <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  {result.area} • {result.scheduledDate} {result.scheduledTime}
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900">Status History</h3>
              <div className="mt-3 space-y-3">
                {(result.history || []).length === 0 ? (
                  <p className="text-xs text-slate-500">Current status: {result.status}</p>
                ) : (
                  result.history.map((h, i) => (
                    <div key={i} className="flex items-start gap-3 text-xs">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
                      <div>
                        <p className="font-bold text-slate-900">{h.newStatus}</p>
                        <p className="text-slate-600">{h.note}</p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" /> {formatDateTime(h.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default TrackBookingPage
