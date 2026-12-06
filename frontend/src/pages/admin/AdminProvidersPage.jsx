import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { CheckCircle2, XCircle, Eye, Search } from 'lucide-react'
import api, { API_BASE_URL } from '../../services/api'
import { StatusBadge } from '../../components/StatusBadge'

const STATUS_TABS = ['Pending', 'Verified', 'Rejected', 'All']

const AdminProvidersPage = () => {
  const [providers, setProviders] = useState([])
  const [statusFilter, setStatusFilter] = useState('Pending')
  const [search, setSearch] = useState('')
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  const loadProviders = useCallback(async () => {
    try {
      const params = new URLSearchParams({ status: statusFilter })
      if (search.trim()) params.set('search', search.trim())
      const { data } = await api.get(`/admin/providers?${params.toString()}`)
      setProviders(data.providers || [])
    } catch {
      toast.error('Failed to load providers')
    }
  }, [statusFilter, search])

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ status: statusFilter })
    if (search.trim()) params.set('search', search.trim())
    api
      .get(`/admin/providers?${params.toString()}`)
      .then(({ data }) => {
        if (active) setProviders(data.providers || [])
      })
      .catch(() => {
        if (active) toast.error('Failed to load providers')
      })
    return () => {
      active = false
    }
  }, [statusFilter, search])

  const handleApprove = async (providerId) => {
    try {
      await api.patch(`/admin/providers/${providerId}/verify`, { action: 'approve' })
      toast.success('Provider verified!')
      loadProviders()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval failed')
    }
  }

  const handleRejectSubmit = async (e) => {
    e.preventDefault()
    if (!rejectReason.trim()) {
      toast.error('Please enter a rejection reason')
      return
    }
    try {
      await api.patch(`/admin/providers/${rejectTarget._id}/verify`, {
        action: 'reject',
        reason: rejectReason,
      })
      toast.success('Provider application rejected')
      setRejectTarget(null)
      setRejectReason('')
      loadProviders()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed')
    }
  }

  const viewDocument = async (providerId, docId) => {
    try {
      const token = localStorage.getItem('sahulat_token')
      const res = await fetch(`${API_BASE_URL}/providers/${providerId}/documents/${docId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error('Access denied')
      const blob = await res.blob()
      window.open(URL.createObjectURL(blob), '_blank', 'noopener,noreferrer')
    } catch {
      toast.error('Unable to open protected document')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Provider Verification</h2>
          <p className="text-xs text-slate-500">
            Inspect uploaded CNIC & certificates securely and approve or reject applications
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search provider or service..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      <div className="flex gap-2">
        {STATUS_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setStatusFilter(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
              statusFilter === t
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {providers.map((p) => (
          <div
            key={p._id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{p.fullName}</h3>
                <StatusBadge status={p.verificationStatus} />
              </div>
              <p className="text-xs text-slate-600">
                {p.serviceName} ({p.category}) • {p.yearsExperience} yrs exp • Areas:{' '}
                {(p.areasServed || []).join(', ')}
              </p>
              {p.rejectionReason && (
                <p className="text-xs font-medium text-rose-600">Reason: {p.rejectionReason}</p>
              )}

              {/* Documents */}
              <div className="mt-2 flex flex-wrap gap-2">
                {(p.documents || []).length === 0 ? (
                  <span className="text-[11px] text-slate-400">No documents uploaded</span>
                ) : (
                  p.documents.map((d) => (
                    <button
                      key={d._id}
                      type="button"
                      onClick={() => viewDocument(p._id, d._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Eye className="h-3 w-3" /> {d.docType}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {p.verificationStatus !== 'Verified' && (
                <button
                  type="button"
                  onClick={() => handleApprove(p._id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" /> Approve
                </button>
              )}
              {p.verificationStatus !== 'Rejected' && (
                <button
                  type="button"
                  onClick={() => setRejectTarget(p)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <XCircle className="h-4 w-4" /> Reject
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              Reject {rejectTarget.fullName}
            </h3>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Provide a clear reason (e.g., CNIC image is blurry, please re-upload)..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AdminProvidersPage
