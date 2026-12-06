import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  Wallet,
  CalendarClock,
  CheckCircle2,
  ArrowRight,
  Star,
  MapPin,
} from 'lucide-react'
import api from '../../services/api'
import { getSocket } from '../../services/socket'
import { useAuth } from '../../hooks/useAuth'
import { useNotifications } from '../../hooks/useNotifications'
import { formatPkr } from '../../utils/constants'
import ServiceCard from '../../components/ServiceCard'
import { StatusBadge, VerifiedBadge } from '../../components/StatusBadge'

const CustomerDashboard = () => {
  const { user, walletBalancePkr } = useAuth()
  const { unreadCount } = useNotifications()
  const [services, setServices] = useState([])
  const [providers, setProviders] = useState([])
  const [bookings, setBookings] = useState([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/services'),
      api.get('/providers?verifiedOnly=true&limit=6'),
      api.get('/bookings?limit=8'),
    ])
      .then(([svcRes, provRes, bookRes]) => {
        setServices(svcRes.data.services || [])
        setProviders(provRes.data.providers || [])
        setBookings(bookRes.data.bookings || [])
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return undefined
    const onUpdated = (payload) => {
      if (payload?.booking?._id) {
        setBookings((prev) =>
          prev.map((b) => (b._id === payload.booking._id ? payload.booking : b)),
        )
      }
    }
    socket.off('booking:updated', onUpdated)
    socket.on('booking:updated', onUpdated)
    return () => {
      socket.off('booking:updated', onUpdated)
    }
  }, [])

  const filteredServices = search.trim()
    ? services.filter(
        (s) =>
          s.serviceName.toLowerCase().includes(search.toLowerCase()) ||
          s.category.toLowerCase().includes(search.toLowerCase()),
      )
    : services.filter((s) => s.isPopular || s.isFeatured).slice(0, 6)

  const upcomingBookings = bookings.filter((b) =>
    ['Requested', 'Accepted', 'On the way', 'In Progress'].includes(b.status),
  )

  return (
    <div className="space-y-8">
      {/* Welcome Banner + KPIs */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-emerald-800 to-teal-900 p-6 text-white shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
            Sahulat Customer Hub
          </p>
          <h2 className="mt-1 text-2xl font-extrabold">Assalam-o-Alaikum, {user?.name}!</h2>
          <p className="mt-1.5 text-sm text-emerald-100">
            Serving {user?.area || 'Karachi'} — book verified technicians, doctors, tutors, and bills in seconds.
          </p>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search AC repair, plumber, doctor..."
                className="w-full rounded-xl bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <Link
              to="/customer/book"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-400"
            >
              Book Service <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <Link
            to="/customer/wallet"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Wallet className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-semibold text-slate-500">Sahulat Wallet</p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">{formatPkr(walletBalancePkr)}</p>
            <p className="mt-1 text-[11px] font-medium text-emerald-700">Simulated Demo Funds →</p>
          </Link>

          <Link
            to="/customer/bookings"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-300"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <CalendarClock className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-semibold text-slate-500">Upcoming Bookings</p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">{upcomingBookings.length}</p>
            <p className="mt-1 text-[11px] font-medium text-slate-500">
              {unreadCount} unread alerts
            </p>
          </Link>
        </div>
      </div>

      {/* Upcoming & Recent Bookings */}
      <section>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900">Recent & Upcoming Bookings</h3>
          <Link to="/customer/bookings" className="text-xs font-bold text-emerald-700 hover:underline">
            View all →
          </Link>
        </div>

        {bookings.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
            No bookings yet. Choose a service below to create your first booking!
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bookings.slice(0, 3).map((b) => (
              <Link
                key={b._id}
                to={`/customer/bookings/${b._id}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-emerald-700">{b.trackingNumber}</span>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-2 text-sm font-bold text-slate-900">
                  {b.service?.serviceName || 'Service'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {b.provider?.fullName} • {b.area}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="font-bold text-slate-900">{formatPkr(b.quotedPricePkr)}</span>
                  <span className="text-slate-500">
                    {b.scheduledDate} {b.scheduledTime}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Popular & Featured Services */}
      <section>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-slate-900">
            {search.trim() ? 'Matching Services' : 'Featured & Popular Services'}
          </h3>
          <Link to="/services" className="text-xs font-bold text-emerald-700 hover:underline">
            Browse all 19 services →
          </Link>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((svc) => (
            <ServiceCard key={svc._id} service={svc} />
          ))}
        </div>
      </section>

      {/* Verified Providers Showcase */}
      <section>
        <h3 className="text-lg font-extrabold text-slate-900">Top Verified Providers</h3>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {providers.map((p) => (
            <div
              key={p._id}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900">{p.fullName}</h4>
                  <VerifiedBadge verified={p.verified} />
                </div>
                <p className="mt-0.5 text-xs text-slate-600">{p.serviceName}</p>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    {Number(p.ratingAvg || 0).toFixed(1)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-emerald-600" />
                    {(p.areasServed || []).slice(0, 2).join(', ')}
                  </span>
                </div>
              </div>
              <Link
                to={`/customer/book?serviceId=${p.service?._id || p.service}&providerId=${p._id}`}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Book
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default CustomerDashboard
