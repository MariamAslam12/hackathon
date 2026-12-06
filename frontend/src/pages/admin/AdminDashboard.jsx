import { useEffect, useState } from 'react'
import {
  Users,
  Briefcase,
  ShieldCheck,
  Clock,
  ClipboardList,
  CheckCircle2,
  XCircle,
  DollarSign,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts'
import api from '../../services/api'
import { formatPkr } from '../../utils/constants'
import { StatusBadge } from '../../components/StatusBadge'

const AdminDashboard = () => {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then(({ data }) => setAnalytics(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
  if (!analytics) return <div className="p-6 text-sm text-slate-500">Failed to load analytics.</div>

  const { overview, charts, recentBookings = [] } = analytics

  const kpis = [
    { label: 'Total Customers', value: overview.totalCustomers.toLocaleString(), icon: Users, color: 'text-sky-600' },
    { label: 'Total Providers', value: overview.totalProviders.toLocaleString(), icon: Briefcase, color: 'text-indigo-600' },
    { label: 'Verified Providers', value: overview.verifiedProviders.toLocaleString(), icon: ShieldCheck, color: 'text-emerald-700' },
    { label: 'Pending Applications', value: overview.pendingApplications.toLocaleString(), icon: Clock, color: 'text-amber-600' },
    { label: 'Total Bookings', value: overview.totalBookings.toLocaleString(), icon: ClipboardList, color: 'text-slate-700' },
    { label: 'Completed Bookings', value: overview.completedBookings.toLocaleString(), icon: CheckCircle2, color: 'text-emerald-600' },
    { label: 'Cancelled Bookings', value: overview.cancelledBookings.toLocaleString(), icon: XCircle, color: 'text-rose-600' },
    { label: 'Simulated Revenue', value: formatPkr(overview.simulatedRevenuePkr), icon: DollarSign, color: 'text-emerald-800' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Admin Analytics Dashboard</h2>
          <p className="text-xs text-slate-500">
            Real MongoDB aggregations: {overview.liveBookingsCount} live app booking(s) +{' '}
            {overview.seededBookingsCount.toLocaleString()} synthetic Sahulat Data Pack records.
          </p>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon
          return (
            <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{item.label}</span>
                <Icon className={`h-5 w-5 ${item.color}`} />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">{item.value}</p>
            </div>
          )
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Revenue */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900">Monthly Simulated Revenue (PKR)</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => formatPkr(val)} />
                <Area
                  type="monotone"
                  dataKey="revenuePkr"
                  stroke="#047857"
                  fill="#d1fae5"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bookings by Category */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900">Bookings by Category</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.bookingsByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#047857" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bookings by Status */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900">Bookings by Status</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.bookingsByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bookings by Karachi Area */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900">Bookings by Karachi Area</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.bookingsByArea}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="area" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={55} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#065f46" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs overflow-x-auto">
        <h3 className="text-base font-extrabold text-slate-900">Recent Bookings</h3>
        <table className="mt-4 w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="pb-2.5 font-semibold">Tracking #</th>
              <th className="pb-2.5 font-semibold">Service</th>
              <th className="pb-2.5 font-semibold">Customer</th>
              <th className="pb-2.5 font-semibold">Provider</th>
              <th className="pb-2.5 font-semibold">Area</th>
              <th className="pb-2.5 font-semibold">Price</th>
              <th className="pb-2.5 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {recentBookings.map((b) => (
              <tr key={b._id}>
                <td className="py-3 font-bold text-emerald-700">{b.trackingNumber}</td>
                <td className="py-3">{b.service?.serviceName}</td>
                <td className="py-3">{b.customer?.fullName}</td>
                <td className="py-3">{b.provider?.fullName}</td>
                <td className="py-3">{b.area}</td>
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

export default AdminDashboard
