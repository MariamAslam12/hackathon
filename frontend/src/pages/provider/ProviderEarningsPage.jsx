import { useEffect, useState } from 'react'
import { DollarSign, CheckCircle2 } from 'lucide-react'
import api from '../../services/api'
import { formatPkr } from '../../utils/constants'
import { StatusBadge } from '../../components/StatusBadge'

const ProviderEarningsPage = () => {
  const [data, setData] = useState(null)

  useEffect(() => {
    api
      .get('/providers/me/earnings')
      .then((res) => setData(res.data))
      .catch(() => {})
  }, [])

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <DollarSign className="h-5 w-5 text-emerald-700" />
          <p className="mt-2 text-xs text-slate-500">Total Completed Value</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {formatPkr(data?.totalEarnedPkr || 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <CheckCircle2 className="h-5 w-5 text-sky-600" />
          <p className="mt-2 text-xs text-slate-500">Settled Payments</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {formatPkr(data?.settledPkr || 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Completed / Total Jobs</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {data?.completedJobs || 0} / {data?.totalJobs || 0}
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-extrabold text-slate-900">Recent Completed Jobs</h3>
        {!data?.recentCompleted?.length ? (
          <p className="mt-4 text-xs text-slate-500">No completed jobs yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {data.recentCompleted.map((b) => (
              <div key={b._id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {b.trackingNumber} — {b.service?.serviceName}
                  </p>
                  <p className="text-slate-500">
                    {b.customer?.fullName} • {b.area} • {b.scheduledDate}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={b.paymentStatus} />
                  <span className="text-sm font-extrabold text-emerald-700">
                    {formatPkr(b.quotedPricePkr)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default ProviderEarningsPage
