import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Lock, Mail, Sparkles } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { getRoleHomePath } from '../../utils/constants'

const DEMO_ACCOUNTS = [
  { label: 'Customer Demo', email: 'customer@sahulat.pk', pass: 'Customer@123' },
  { label: 'Verified Provider', email: 'provider@sahulat.pk', pass: 'Provider@123' },
  { label: 'Pending Provider', email: 'pending.provider@sahulat.pk', pass: 'Provider@123' },
  { label: 'Admin Demo', email: 'admin@sahulat.pk', pass: 'Admin@123' },
]

const LoginPage = () => {
  const { login } = useAuth()
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm()

  const onSubmit = async (values) => {
    try {
      const data = await login(values)
      toast.success(`Welcome back, ${data.user.name}!`)
      navigate(getRoleHomePath(data.user.role))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed')
    }
  }

  const fillDemo = (email, pass) => {
    setValue('email', email)
    setValue('password', pass)
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-xl font-extrabold text-white">
            S
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Sign in to Sahulat</h1>
          <p className="mt-1 text-xs text-slate-500">Access your Customer, Provider, or Admin portal</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700">Email</label>
            <div className="relative mt-1">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                {...register('email', { required: 'Email is required' })}
                placeholder="you@example.pk"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Password</label>
            <div className="relative mt-1">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                {...register('password', { required: 'Password is required' })}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Dev Demo Quick Fill */}
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
            <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
            Development Demo Accounts (Click to Fill)
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email, acc.pass)}
                className="rounded-xl border border-emerald-200 bg-white px-2.5 py-2 text-left text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <span className="block">{acc.label}</span>
                <span className="block truncate font-normal text-slate-500">{acc.email}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-1.5 text-xs text-slate-600">
          <p>
            New customer?{' '}
            <Link to="/register" className="font-bold text-emerald-700 hover:underline">
              Create Customer Account
            </Link>
          </p>
          <p>
            Service professional?{' '}
            <Link to="/register-provider" className="font-bold text-emerald-700 hover:underline">
              Register as Provider
            </Link>
          </p>
          <p>
            Platform administrator?{' '}
            <Link to="/register-admin" className="font-bold text-emerald-700 hover:underline">
              Admin Invite Registration
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
