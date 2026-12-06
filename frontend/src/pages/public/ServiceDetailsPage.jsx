import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Star, MapPin, Briefcase, ArrowLeft, MessageSquare } from 'lucide-react'
import api from '../../services/api'
import { formatPkr } from '../../utils/constants'
import { VerifiedBadge } from '../../components/StatusBadge'

const ServiceDetailsPage = () => {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get(`/services/${id}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    )
  }

  if (!data?.service) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-slate-900">Service not found</p>
        <Link to="/services" className="mt-4 inline-block text-sm font-semibold text-emerald-700">
          Back to Services
        </Link>
      </div>
    )
  }

  const { service, providers = [], reviews = [] } = data

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Services
      </Link>

      {/* Service Header */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              {service.category}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{service.serviceName}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">{service.description}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-left sm:text-right shrink-0">
            <p className="text-xs font-semibold text-emerald-800">Estimated Price Range</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {formatPkr(service.minPricePkr)} – {formatPkr(service.maxPricePkr)}
            </p>
            <Link
              to={`/customer/book?serviceId=${service._id}`}
              className="mt-3 inline-block w-full rounded-xl bg-emerald-700 px-5 py-2.5 text-center text-sm font-bold text-white hover:bg-emerald-800"
            >
              Book This Service
            </Link>
          </div>
        </div>
      </div>

      {/* Providers List */}
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">
          Available Providers ({providers.length})
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Only providers confirmed by Sahulat Admin carry the Verified badge.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {providers.map((p) => (
            <div
              key={p._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{p.fullName}</h3>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        {Number(p.ratingAvg || 0).toFixed(1)}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5" />
                        {p.yearsExperience} yrs exp
                      </span>
                    </div>
                  </div>
                  <VerifiedBadge verified={p.verified} />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(p.areasServed || []).slice(0, 4).map((area) => (
                    <span
                      key={area}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      <MapPin className="h-3 w-3 text-emerald-600" />
                      {area}
                    </span>
                  ))}
                </div>
              </div>

              {p.verified && p.verificationStatus === 'Verified' ? (
                <Link
                  to={`/customer/book?serviceId=${service._id}&providerId=${p._id}`}
                  className="mt-4 block rounded-xl bg-emerald-700 py-2.5 text-center text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Book {p.fullName.split(' ')[0]}
                </Link>
              ) : (
                <span className="mt-4 block rounded-xl border border-amber-200 bg-amber-50 py-2.5 text-center text-xs font-semibold text-amber-800">
                  Pending Verification — Not Bookable
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent Reviews */}
      {reviews.length > 0 && (
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Recent Customer Reviews</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {reviews.map((rev) => (
              <div key={rev._id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    {rev.customer?.fullName || 'Sahulat Customer'} ({rev.customer?.area || 'Karachi'})
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="mt-2 flex items-start gap-2 text-xs text-slate-600">
                  <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{rev.comment || 'Great service!'}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default ServiceDetailsPage
