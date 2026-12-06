import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Calendar, Clock, MapPin, Star } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { KARACHI_AREAS, PAYMENT_METHODS, formatPkr } from '../../utils/constants'
import { VerifiedBadge } from '../../components/StatusBadge'

const DEFAULT_SLOTS = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00']
const getTomorrowDate = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10)

const BookServicePage = () => {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [services, setServices] = useState([])
  const [providers, setProviders] = useState([])
  const [tomorrow] = useState(getTomorrowDate)

  const {
    register,
    control,
    getValues,
    setValue,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      serviceId: searchParams.get('serviceId') || '',
      providerId: searchParams.get('providerId') || '',
      scheduledDate: tomorrow,
      scheduledTime: '11:00',
      area: user?.area || profile?.area || 'Gulshan-e-Iqbal',
      address: profile?.address || '',
      paymentMethod: 'Sahulat Wallet',
      problemDescription: '',
    },
  })

  const watchedServiceId = useWatch({ control, name: 'serviceId' })
  const watchedArea = useWatch({ control, name: 'area' })
  const watchedProviderId = useWatch({ control, name: 'providerId' })
  const selectedService = services.find((s) => s._id === watchedServiceId) || null

  useEffect(() => {
    api
      .get('/services')
      .then(({ data }) => {
        const list = data.services || []
        setServices(list)
        if (!getValues('serviceId') && list.length > 0) {
          setValue('serviceId', list[0]._id)
        }
      })
      .catch(() => {})
  }, [getValues, setValue])

  useEffect(() => {
    if (!watchedServiceId) return undefined
    let active = true
    const params = new URLSearchParams({ serviceId: watchedServiceId, verifiedOnly: 'true' })
    api
      .get(`/providers?${params.toString()}`)
      .then(({ data }) => {
        if (!active) return
        const list = data.providers || []
        setProviders(list)
        const currentProv = getValues('providerId')
        if (!list.some((p) => p._id === currentProv)) {
          setValue('providerId', list[0]?._id || '')
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [watchedServiceId, getValues, setValue])

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/bookings', values)
      toast.success(`Booking created! Tracking # ${data.booking.trackingNumber}`)
      navigate(`/customer/bookings/${data.booking._id}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create booking')
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <h2 className="text-2xl font-extrabold text-slate-900">Book a Sahulat Service</h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose your service, preferred provider, schedule, and payment method.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-6">
          {/* 1. Service & Area */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">Select Service</label>
              <select
                {...register('serviceId', { required: true })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              >
                {services.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.serviceName} ({formatPkr(s.minPricePkr)} – {formatPkr(s.maxPricePkr)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Karachi Area</label>
              <div className="relative mt-1">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                <select
                  {...register('area', { required: true })}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {KARACHI_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {selectedService && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900">
              <span className="font-bold">{selectedService.serviceName}</span> — Estimated quote:{' '}
              <span className="font-extrabold">
                {formatPkr(Math.round((selectedService.minPricePkr + selectedService.maxPricePkr) / 2))}
              </span>{' '}
              (Range: {formatPkr(selectedService.minPricePkr)} – {formatPkr(selectedService.maxPricePkr)})
            </div>
          )}

          {/* 2. Select Provider */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              Select Verified Provider ({providers.length} available)
            </label>
            {providers.length === 0 ? (
              <div className="mt-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-800">
                No verified providers are currently available for this service.
              </div>
            ) : (
              <div className="mt-2 grid gap-3 sm:grid-cols-2 max-h-64 overflow-y-auto pr-1">
              {providers.map((p) => {
                const selected = watchedProviderId === p._id
                const servesArea = (p.areasServed || []).includes(watchedArea)
                return (
                  <label
                    key={p._id}
                    className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600'
                        : 'border-slate-200 bg-white hover:border-emerald-300'
                    }`}
                  >
                    <input
                      type="radio"
                      value={p._id}
                      {...register('providerId', { required: true })}
                      className="sr-only"
                    />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{p.fullName}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          {Number(p.ratingAvg || 0).toFixed(1)} • {p.yearsExperience} yrs
                          {servesArea && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                              Serves {watchedArea}
                            </span>
                          )}
                          {p.hasUserAccount && (
                            <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                              Active Portal
                            </span>
                          )}
                        </p>
                      </div>
                      <VerifiedBadge verified={p.verified} />
                    </div>
                  </label>
                )
              })}
              </div>
            )}
          </div>

          {/* 3. Date & Time */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">Preferred Date</label>
              <div className="relative mt-1">
                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  {...register('scheduledDate', { required: true })}
                  className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-4 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Preferred Time Slot</label>
              <div className="relative mt-1">
                <Clock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  {...register('scheduledTime', { required: true })}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {DEFAULT_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 4. Address & Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700">Full Street Address</label>
            <input
              {...register('address', { required: 'Address is required' })}
              placeholder="House / Flat #, Street, Block, Landmark"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Describe Your Problem</label>
            <textarea
              rows={3}
              {...register('problemDescription', { required: 'Please describe the service needed' })}
              placeholder="e.g., Split AC in lounge is not cooling properly, needs gas check and servicing..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {/* 5. Payment Method */}
          <div>
            <label className="block text-xs font-bold text-slate-700">
              Payment Method (Simulated for Hackathon Demo)
            </label>
            <select
              {...register('paymentMethod')}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-emerald-700 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
          >
            {isSubmitting ? 'Confirming Booking...' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default BookServicePage
