import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Wrench,
  CalendarPlus,
  ClipboardList,
  Wallet,
  Bell,
  User,
  FileCheck,
  DollarSign,
  Clock,
  Users,
  BarChart3,
  CreditCard,
  ShieldCheck,
  LogOut,
  Globe,
  Menu,
  X,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import NotificationBell from '../components/NotificationBell'
import SahulatHelperWidget from '../components/SahulatHelperWidget'
import { formatPkr } from '../utils/constants'

const SidebarContent = ({ user, links, t, handleLogout, onNavigate }) => (
  <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 p-4">
    <div>
      <Link to="/" className="flex items-center gap-2.5 px-2 py-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-base font-extrabold text-white">
          S
        </div>
        <div>
          <span className="block text-base font-extrabold text-slate-900 leading-none">
            {t('brand')}
          </span>
          <span className="text-[11px] font-medium capitalize text-emerald-700">
            {user?.role} Portal
          </span>
        </div>
      </Link>

      <nav className="mt-6 space-y-1">
        {links.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>

    <div className="border-t border-slate-100 pt-4">
      <div className="mb-3 rounded-xl bg-slate-50 px-3 py-2.5">
        <p className="truncate text-xs font-bold text-slate-900">{user?.name}</p>
        <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
      >
        <LogOut className="h-4 w-4" />
        <span>{t('logout')}</span>
      </button>
    </div>
  </div>
)

const DashboardLayout = () => {
  const { user, walletBalancePkr, logout } = useAuth()
  const { toggleLanguage, t } = useLanguage()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const navByRole = {
    customer: [
      { to: '/customer', label: t('dashboard'), icon: LayoutDashboard, end: true },
      { to: '/services', label: t('services'), icon: Wrench },
      { to: '/customer/book', label: t('bookService'), icon: CalendarPlus },
      { to: '/customer/bookings', label: t('myBookings'), icon: ClipboardList },
      { to: '/customer/wallet', label: t('wallet'), icon: Wallet },
      { to: '/customer/notifications', label: t('notifications'), icon: Bell },
      { to: '/customer/profile', label: t('profile'), icon: User },
    ],
    provider: [
      { to: '/provider', label: t('dashboard'), icon: LayoutDashboard, end: true },
      { to: '/provider/jobs', label: t('incomingJobs'), icon: ClipboardList },
      { to: '/provider/documents', label: t('documents'), icon: FileCheck },
      { to: '/provider/availability', label: t('availability'), icon: Clock },
      { to: '/provider/earnings', label: t('earnings'), icon: DollarSign },
      { to: '/provider/notifications', label: t('notifications'), icon: Bell },
      { to: '/provider/profile', label: t('profile'), icon: User },
    ],
    admin: [
      { to: '/admin', label: t('analytics'), icon: BarChart3, end: true },
      { to: '/admin/providers', label: t('applications'), icon: ShieldCheck },
      { to: '/admin/bookings', label: t('bookings'), icon: ClipboardList },
      { to: '/admin/payments', label: t('payments'), icon: CreditCard },
      { to: '/admin/customers', label: t('customers'), icon: Users },
      { to: '/admin/notifications', label: t('notifications'), icon: Bell },
      { to: '/admin/profile', label: t('profile'), icon: User },
    ],
  }

  const links = navByRole[user?.role] || []
  const notifPath =
    user?.role === 'admin'
      ? '/admin/notifications'
      : user?.role === 'provider'
        ? '/provider/notifications'
        : '/customer/notifications'

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block no-print">
        <div className="sticky top-0 h-screen">
          <SidebarContent
            user={user}
            links={links}
            t={t}
            handleLogout={handleLogout}
            onNavigate={() => setSidebarOpen(false)}
          />
        </div>
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 bg-white h-full">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-3 right-3 rounded-lg p-1 text-slate-500"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent
              user={user}
              links={links}
              t={t}
              handleLogout={handleLogout}
              onNavigate={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                {t('welcomeBack')}, {user?.name?.split(' ')[0]}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">{t('tagline')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.role === 'customer' && (
              <Link
                to="/customer/wallet"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <Wallet className="h-4 w-4" />
                {formatPkr(walletBalancePkr)}
              </Link>
            )}

            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Globe className="h-4 w-4 text-emerald-700" />
              {t('languageLabel')}
            </button>

            <NotificationBell notificationsPath={notifPath} />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {user?.role === 'customer' && <SahulatHelperWidget />}
    </div>
  )
}

export default DashboardLayout
