import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import api from '../../services/api'
import ServiceCard from '../../components/ServiceCard'
import { useLanguage } from '../../hooks/useLanguage'

const FILTER_TABS = [
  'All',
  'Home Services',
  'Home Cleaning',
  'Plumbing',
  'Electrical',
  'AC Repair',
  'Appliance Repair',
  'Health',
  'Doctor Appointments',
  'Beauty Services',
  'Education',
  'Bills & Top-ups',
]

const ServicesPage = () => {
  const { t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [category, setCategory] = useState(searchParams.get('category') || 'All')

  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    if (category && category !== 'All') params.set('category', category)
    if (search.trim()) params.set('search', search.trim())

    api
      .get(`/services?${params.toString()}`)
      .then(({ data }) => {
        if (active) setServices(data.services || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [category, search])

  const selectCategory = (cat) => {
    setCategory(cat)
    const next = new URLSearchParams(searchParams)
    if (cat === 'All') next.delete('category')
    else next.set('category', cat)
    setSearchParams(next)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">{t('services')}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse verified everyday services across Karachi with upfront PKR estimates.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2">
        <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" />
        {FILTER_TABS.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => selectCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              category === cat
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">No matching services found</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing your search or choosing another category.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <ServiceCard key={service._id} service={service} />
          ))}
        </div>
      )}
    </div>
  )
}

export default ServicesPage
