import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Globe, Menu, X, ShieldCheck } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import { getRoleHomePath } from '../utils/constants'

const PublicLayout = () => {
  const { user } = useAuth()
  const { toggleLanguage, t } = useLanguage()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-lg font-extrabold text-white shadow-sm">
              S
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                {t('brand')}
              </span>
              <span className="text-[11px] font-medium text-emerald-700">{t('tagline')}</span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <Link to="/" className="text-sm font-semibold text-slate-700 hover:text-emerald-700">
              {t('home')}
            </Link>
            <Link
              to="/services"
              className="text-sm font-semibold text-slate-700 hover:text-emerald-700"
            >
              {t('services')}
            </Link>
            <Link
              to="/track"
              className="text-sm font-semibold text-slate-700 hover:text-emerald-700"
            >
              {t('trackBooking')}
            </Link>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Globe className="h-4 w-4 text-emerald-700" />
              {t('languageLabel')}
            </button>

            {user ? (
              <Link
                to={getRoleHomePath(user.role)}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                {t('dashboard')}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  {t('register')}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl border border-slate-200 p-2 text-slate-700 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 space-y-3 md:hidden">
            <Link to="/" onClick={() => setMobileOpen(false)} className="block text-sm font-semibold text-slate-700">
              {t('home')}
            </Link>
            <Link
              to="/services"
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-semibold text-slate-700"
            >
              {t('services')}
            </Link>
            <Link
              to="/track"
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-semibold text-slate-700"
            >
              {t('trackBooking')}
            </Link>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={toggleLanguage}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <Globe className="h-4 w-4 text-emerald-700" />
                {t('languageLabel')}
              </button>
              {user ? (
                <Link
                  to={getRoleHomePath(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  {t('dashboard')}
                </Link>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
                >
                  {t('login')}
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            <span>Sahulat — Everyday Services, Made Easy. (FemHack 2026)</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/register-provider" className="hover:text-emerald-700">
              Become a Provider
            </Link>
            <Link to="/register-admin" className="hover:text-emerald-700">
              Admin Portal
            </Link>
            <Link to="/track" className="hover:text-emerald-700">
              Public Tracking
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default PublicLayout
