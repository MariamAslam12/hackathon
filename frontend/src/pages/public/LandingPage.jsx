import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  ShieldCheck,
  Clock,
  Wallet,
  Sparkles,
  ArrowRight,
  MapPin,
} from 'lucide-react'
import api from '../../services/api'
import ServiceCard from '../../components/ServiceCard'
import { useLanguage } from '../../hooks/useLanguage'

const QUICK_CATEGORIES = [
  'Home Cleaning',
  'Plumbing',
  'Electrical',
  'AC Repair',
  'Appliance Repair',
  'Healthcare',
  'Doctor Appointments',
  'Beauty Services',
  'Tutoring',
  'Bills & Top-ups',
]

const LandingPage = () => {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [trackingCode, setTrackingCode] = useState('')
  const [featuredServices, setFeaturedServices] = useState([])

  useEffect(() => {
    api
      .get('/services?featured=true')
      .then(({ data }) => setFeaturedServices((data.services || []).slice(0, 6)))
      .catch(() => {})
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    navigate(`/services?search=${encodeURIComponent(searchQuery)}`)
  }

  const handleTrack = (e) => {
    e.preventDefault()
    if (!trackingCode.trim()) return
    navigate(`/track?code=${encodeURIComponent(trackingCode.trim())}`)
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-700/60 border border-emerald-500/40 px-3.5 py-1.5 text-xs font-semibold text-emerald-100">
                <Sparkles className="h-3.5 w-3.5" />
                Karachi’s Verified Everyday Services Super App
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl lg:leading-[1.12]">
                {t('heroTitle')}
              </h1>
              <p className="mt-4 max-w-2xl text-base text-emerald-100 sm:text-lg">
                {t('heroSubtitle')}
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-8 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3">
                  <Search className="h-5 w-5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    className="w-full py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
                >
                  {t('browseServices')}
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-emerald-100">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  CNIC-Verified Providers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-300" />
                  Real-Time Live Tracking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="h-4 w-4 text-emerald-300" />
                  Transparent PKR Pricing
                </span>
              </div>
            </div>

            {/* Right Quick Track & Role Access Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-white">Live Booking Tracker</h2>
                  <p className="mt-1 text-xs text-emerald-100">
                    Enter your tracking number (e.g. SH-2026-0001) to view real-time status.
                  </p>
                  <form onSubmit={handleTrack} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      placeholder="SH-2026-0001"
                      className="flex-1 rounded-xl border border-white/20 bg-white/95 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-400"
                    >
                      Track
                    </button>
                  </form>
                </div>

                <div className="border-t border-white/15 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                    Quick Access Portals
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <Link
                      to="/register"
                      className="rounded-xl bg-white px-3.5 py-2.5 text-center text-xs font-bold text-emerald-900 hover:bg-emerald-50"
                    >
                      Customer Signup
                    </Link>
                    <Link
                      to="/register-provider"
                      className="rounded-xl border border-white/30 bg-white/10 px-3.5 py-2.5 text-center text-xs font-bold text-white hover:bg-white/20"
                    >
                      {t('becomeProvider')}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Browse Categories</h2>
            <p className="mt-1 text-sm text-slate-600">
              Select a category to find verified experts in your Karachi neighborhood.
            </p>
          </div>
          <Link
            to="/services"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-800"
          >
            View all services <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5">
          {QUICK_CATEGORIES.map((cat) => (
            <Link
              key={cat}
              to={`/services?category=${encodeURIComponent(cat)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Services */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <h2 className="text-2xl font-extrabold text-slate-900">Featured Services</h2>
        <p className="mt-1 text-sm text-slate-600">
          Transparent PKR rates across Home Services, Health, Education, Beauty, and Bills.
        </p>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredServices.map((svc) => (
            <ServiceCard key={svc._id} service={svc} />
          ))}
        </div>
      </section>
    </div>
  )
}

export default LandingPage
