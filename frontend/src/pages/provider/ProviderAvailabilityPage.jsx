import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Calendar, Clock, Plus, Trash2 } from 'lucide-react'
import api from '../../services/api'

const SLOTS = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00']

const ProviderAvailabilityPage = () => {
  const [slots, setSlots] = useState([])
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10))
  const [slot, setSlot] = useState('11:00')

  const loadSlots = async () => {
    try {
      const { data } = await api.get('/providers/me/availability')
      setSlots(data.slots || [])
    } catch {
      toast.error('Failed to load availability')
    }
  }

  useEffect(() => {
    let active = true
    api
      .get('/providers/me/availability')
      .then(({ data }) => {
        if (active) setSlots(data.slots || [])
      })
      .catch(() => {
        if (active) toast.error('Failed to load availability')
      })
    return () => {
      active = false
    }
  }, [])

  const addSlot = async (e) => {
    e.preventDefault()
    try {
      await api.post('/providers/me/availability', { date, slot })
      toast.success('Slot added')
      loadSlots()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add slot')
    }
  }

  const removeSlot = async (id) => {
    try {
      await api.delete(`/providers/me/availability/${id}`)
      toast.success('Slot removed')
      loadSlots()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove slot')
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-xl font-extrabold text-slate-900">Availability Calendar</h2>
        <p className="mt-1 text-xs text-slate-500">
          Add open time slots so customers can book you without scheduling conflicts.
        </p>

        <form onSubmit={addSlot} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700">Date</label>
            <div className="relative mt-1">
              <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm"
              />
            </div>
          </div>

          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700">Time Slot</label>
            <div className="relative mt-1">
              <Clock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm"
              >
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" /> Add Slot
          </button>
        </form>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-extrabold text-slate-900">Your Slots ({slots.length})</h3>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {slots.map((s) => (
            <div
              key={s._id}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-xs"
            >
              <div>
                <span className="font-bold text-slate-900">{s.date}</span>
                <span className="mx-2 text-slate-400">•</span>
                <span className="font-semibold text-emerald-700">{s.slot}</span>
              </div>
              {s.isBooked ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  Booked
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => removeSlot(s._id)}
                  className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default ProviderAvailabilityPage
