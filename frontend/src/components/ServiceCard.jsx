import { Link } from 'react-router-dom'
import {
  Wrench,
  Stethoscope,
  GraduationCap,
  Receipt,
  Sparkles,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import { CATEGORY_STYLES, formatPkr } from '../utils/constants'
import { useLanguage } from '../hooks/useLanguage'

const CategoryIcon = ({ category, className }) => {
  switch (category) {
    case 'Health':
      return <Stethoscope className={className} />
    case 'Education':
      return <GraduationCap className={className} />
    case 'Bills & Top-ups':
      return <Receipt className={className} />
    case 'Beauty Services':
      return <Sparkles className={className} />
    default:
      return <Wrench className={className} />
  }
}

const ServiceCard = ({ service, bookHref }) => {
  const { t } = useLanguage()
  const style = CATEGORY_STYLES[service.category] || CATEGORY_STYLES['Home Services']

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${style.bg}`}>
            <CategoryIcon category={service.category} className={`h-6 w-6 ${style.text}`} />
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${style.bg} ${style.text}`}>
            {service.category}
          </span>
        </div>

        <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
          {service.serviceName}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{service.description}</p>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between text-sm">
          <div>
            <span className="block text-xs text-slate-500">{t('startingFrom')}</span>
            <span className="font-bold text-emerald-700">{formatPkr(service.minPricePkr)}</span>
            <span className="text-xs text-slate-400"> – {formatPkr(service.maxPricePkr)}</span>
          </div>
          {service.verifiedProviderCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              {service.verifiedProviderCount}
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Link
            to={bookHref || `/customer/book?serviceId=${service._id}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            {t('bookNow')}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to={`/services/${service._id}`}
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Details
          </Link>
        </div>
      </div>
    </div>
  )
}

export default ServiceCard
