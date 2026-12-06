import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import api from '../../services/api'
import { useAuth } from '../../hooks/useAuth'
import { KARACHI_AREAS } from '../../utils/constants'

const ProfilePage = () => {
  const { user, profile, refreshUser } = useAuth()
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      area: user?.area || 'Gulshan-e-Iqbal',
      address: profile?.address || '',
      preferredLanguage: user?.preferredLanguage || 'en',
      bio: profile?.bio || '',
    },
  })

  const onSubmit = async (values) => {
    try {
      await api.put('/auth/profile', values)
      await refreshUser()
      toast.success('Profile updated')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed')
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <h2 className="text-2xl font-extrabold text-slate-900">Account Profile</h2>
        <p className="mt-1 text-xs text-slate-500">
          Role: <span className="font-bold uppercase text-emerald-700">{user?.role}</span> • Email: {user?.email}
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">Full Name</label>
              <input
                {...register('name', { required: true })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Phone</label>
              <input
                {...register('phone')}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">Karachi Area</label>
              <select
                {...register('area')}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                {KARACHI_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Preferred Language</label>
              <select
                {...register('preferredLanguage')}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              >
                <option value="en">English</option>
                <option value="ur">Urdu (اردو)</option>
                <option value="roman_ur">Roman Urdu</option>
              </select>
            </div>
          </div>

          {user?.role === 'customer' && (
            <div>
              <label className="block text-xs font-bold text-slate-700">Default Address</label>
              <input
                {...register('address')}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {user?.role === 'provider' && (
            <div>
              <label className="block text-xs font-bold text-slate-700">Provider Bio</label>
              <textarea
                rows={3}
                {...register('bio')}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
          >
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default ProfilePage
