import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import api from '../../services/api'
import { PAYMENT_METHODS, formatDateTime, formatPkr } from '../../utils/constants'
import { StatusBadge } from '../../components/StatusBadge'

const AdminPaymentsPage = () => {
  const [payments, setPayments] = useState([])
  const [total, setTotal] = useState(0)
  const [method, setMethod] = useState('All')
  const [flaggedOnly, setFlaggedOnly] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams({ limit: 40 })
    if (method !== 'All') params.set('method', method)
    if (flaggedOnly) params.set('flaggedOnly', 'true')
    api
      .get(`/admin/payments?${params.toString()}`)
      .then(({ data }) => {
        setPayments(data.payments || [])
        setTotal(data.total || 0)
      })
      .catch(() => {})
  }, [method, flaggedOnly])

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Simulated Payments ({total.toLocaleString()})
          </h2>
          <p className="text-xs text-slate-500">Audit payment records, methods, and fraud flags</p>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={flaggedOnly}
              onChange={(e) => setFlaggedOnly(e.target.checked)}
              className="rounded border-slate-300 text-emerald-700"
            />
            Flagged only
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="All">All Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="pb-2.5 font-semibold">Transaction ID</th>
              <th className="pb-2.5 font-semibold">Tracking #</th>
              <th className="pb-2.5 font-semibold">Method</th>
              <th className="pb-2.5 font-semibold">Amount</th>
              <th className="pb-2.5 font-semibold">Status</th>
              <th className="pb-2.5 font-semibold">Flag</th>
              <th className="pb-2.5 font-semibold">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p._id}>
                <td className="py-3 font-mono font-bold text-slate-900">{p.transactionId}</td>
                <td className="py-3 font-bold text-emerald-700">{p.booking?.trackingNumber || '—'}</td>
                <td className="py-3">{p.method}</td>
                <td className="py-3 font-bold">{formatPkr(p.amountPkr)}</td>
                <td className="py-3">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-3">
                  {p.isFlaggedFraud ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                      <AlertTriangle className="h-3 w-3" /> Flagged
                    </span>
                  ) : (
                    <span className="text-slate-400">Clean</span>
                  )}
                </td>
                <td className="py-3 text-slate-500">{formatDateTime(p.paidAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AdminPaymentsPage
