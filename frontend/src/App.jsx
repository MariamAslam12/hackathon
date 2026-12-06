import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import { LanguageProvider } from './context/LanguageContext'
import { NotificationProvider } from './context/NotificationContext'
import ProtectedRoute from './components/ProtectedRoute'

import PublicLayout from './layouts/PublicLayout'
import DashboardLayout from './layouts/DashboardLayout'

// Public Pages
import LandingPage from './pages/public/LandingPage'
import ServicesPage from './pages/public/ServicesPage'
import ServiceDetailsPage from './pages/public/ServiceDetailsPage'
import TrackBookingPage from './pages/public/TrackBookingPage'
import LoginPage from './pages/public/LoginPage'
import RegisterCustomerPage from './pages/public/RegisterCustomerPage'
import RegisterProviderPage from './pages/public/RegisterProviderPage'
import RegisterAdminPage from './pages/public/RegisterAdminPage'

// Customer Pages
import CustomerDashboard from './pages/customer/CustomerDashboard'
import BookServicePage from './pages/customer/BookServicePage'
import CustomerBookingsPage from './pages/customer/CustomerBookingsPage'
import BookingDetailsPage from './pages/customer/BookingDetailsPage'
import WalletPage from './pages/customer/WalletPage'
import ReceiptPage from './pages/customer/ReceiptPage'

// Provider Pages
import ProviderDashboard from './pages/provider/ProviderDashboard'
import ProviderJobsPage from './pages/provider/ProviderJobsPage'
import ProviderDocumentsPage from './pages/provider/ProviderDocumentsPage'
import ProviderAvailabilityPage from './pages/provider/ProviderAvailabilityPage'
import ProviderEarningsPage from './pages/provider/ProviderEarningsPage'

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminProvidersPage from './pages/admin/AdminProvidersPage'
import AdminCustomersPage from './pages/admin/AdminCustomersPage'
import AdminBookingsPage from './pages/admin/AdminBookingsPage'
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage'

// Shared Pages
import NotificationsPage from './pages/shared/NotificationsPage'
import ProfilePage from './pages/shared/ProfilePage'

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Toaster position="top-right" />
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/services/:id" element={<ServiceDetailsPage />} />
                <Route path="/track" element={<TrackBookingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterCustomerPage />} />
                <Route path="/register-provider" element={<RegisterProviderPage />} />
                <Route path="/register-admin" element={<RegisterAdminPage />} />
              </Route>

              {/* Customer Protected Routes */}
              <Route
                path="/customer"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<CustomerDashboard />} />
                <Route path="book" element={<BookServicePage />} />
                <Route path="bookings" element={<CustomerBookingsPage />} />
                <Route path="bookings/:id" element={<BookingDetailsPage />} />
                <Route path="wallet" element={<WalletPage />} />
                <Route path="receipt/:bookingId" element={<ReceiptPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Provider Protected Routes */}
              <Route
                path="/provider"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<ProviderDashboard />} />
                <Route path="jobs" element={<ProviderJobsPage />} />
                <Route path="documents" element={<ProviderDocumentsPage />} />
                <Route path="availability" element={<ProviderAvailabilityPage />} />
                <Route path="earnings" element={<ProviderEarningsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Admin Protected Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="providers" element={<AdminProvidersPage />} />
                <Route path="customers" element={<AdminCustomersPage />} />
                <Route path="bookings" element={<AdminBookingsPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </LanguageProvider>
  )
}

export default App
