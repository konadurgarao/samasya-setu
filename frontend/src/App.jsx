import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider } from './context/LanguageContext';
import ErrorBoundary from './components/ui/ErrorBoundary';

// Eager lightweight core
import WelcomePage from './pages/WelcomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import AdminLoginPage from './pages/auth/AdminLoginPage';
import NotFoundPage from './pages/NotFoundPage';

// Lazy-loaded heavy dashboards, maps & management pages
const CitizenDashboardPage = lazy(() => import('./pages/citizen/CitizenDashboardPage'));
const ReportComplaintPage = lazy(() => import('./pages/citizen/ReportComplaintPage'));
const MyComplaintsPage = lazy(() => import('./pages/citizen/MyComplaintsPage'));
const ComplaintDetailsPage = lazy(() => import('./pages/citizen/ComplaintDetailsPage'));
const TrackComplaintPage = lazy(() => import('./pages/citizen/TrackComplaintPage'));
const NotificationsPage = lazy(() => import('./pages/citizen/NotificationsPage'));
const FeedbackPage = lazy(() => import('./pages/citizen/FeedbackPage'));
const ProfilePage = lazy(() => import('./pages/citizen/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/citizen/SettingsPage'));
const ChangePasswordPage = lazy(() => import('./pages/citizen/ChangePasswordPage'));

const CitizenMapPage = lazy(() => import('./pages/map/CitizenMapPage'));
const AdminMapPage = lazy(() => import('./pages/map/AdminMapPage'));

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminComplaintsPage = lazy(() => import('./pages/admin/AdminComplaintsPage'));
const DepartmentsPage = lazy(() => import('./pages/admin/DepartmentsPage'));
const WardsPage = lazy(() => import('./pages/admin/WardsPage'));
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'));

const SuperAdminDashboardPage = lazy(() => import('./pages/superadmin/SuperAdminDashboardPage'));
const UsersManagementPage = lazy(() => import('./pages/superadmin/UsersManagementPage'));
const PlatformSettingsPage = lazy(() => import('./pages/superadmin/PlatformSettingsPage'));

const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const HelpSupportPage = lazy(() => import('./pages/public/HelpSupportPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));

function PageLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F7F2] dark:bg-[#0D1B2A] gap-3">
      <div className="w-10 h-10 rounded-full border-4 border-[#E2E7E5] border-t-[#17324D] dark:border-slate-700 dark:border-t-[#287C78] animate-spin" />
      <p className="text-xs font-semibold uppercase tracking-widest text-[#17324D] dark:text-[#4EA8A3]">
        Loading SamasyaSetu...
      </p>
    </div>
  );
}

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) {
    return <Navigate to={roles?.some((r) => r !== 'citizen') ? '/admin/login' : '/login'} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'citizen' ? '/dashboard' : '/admin/dashboard'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <LanguageProvider>
          <ThemeProvider>
            <ToastProvider>
              <AuthProvider>
              <BrowserRouter>
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {/* Public & Cinematic Welcome */}
                    <Route path="/" element={<WelcomePage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/admin/login" element={<AdminLoginPage />} />

                    <Route path="/map" element={<CitizenMapPage />} />
                    <Route path="/track" element={<TrackComplaintPage />} />
                    <Route path="/track/:complaintId" element={<TrackComplaintPage />} />
                    <Route path="/complaints/:id" element={<ComplaintDetailsPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/help" element={<HelpSupportPage />} />
                    <Route path="/contact" element={<ContactPage />} />

                    {/* Citizen & Shared Authenticated Routes */}
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute roles={['citizen', 'admin', 'superadmin']}>
                          <CitizenDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/report"
                      element={
                        <ProtectedRoute roles={['citizen', 'admin', 'superadmin']}>
                          <ReportComplaintPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/complaints"
                      element={
                        <ProtectedRoute roles={['citizen', 'admin', 'superadmin']}>
                          <MyComplaintsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/notifications"
                      element={
                        <ProtectedRoute roles={['citizen', 'admin', 'superadmin']}>
                          <NotificationsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/feedback"
                      element={
                        <ProtectedRoute roles={['citizen', 'admin', 'superadmin']}>
                          <FeedbackPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute roles={['citizen', 'admin', 'superadmin']}>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/settings"
                      element={
                        <ProtectedRoute roles={['citizen', 'admin', 'superadmin']}>
                          <SettingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/change-password"
                      element={
                        <ProtectedRoute roles={['citizen', 'admin', 'superadmin']}>
                          <ChangePasswordPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Admin Routes */}
                    <Route
                      path="/admin/dashboard"
                      element={
                        <ProtectedRoute roles={['admin', 'superadmin']}>
                          <AdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/complaints"
                      element={
                        <ProtectedRoute roles={['admin', 'superadmin']}>
                          <AdminComplaintsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/map"
                      element={
                        <ProtectedRoute roles={['admin', 'superadmin']}>
                          <AdminMapPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/departments"
                      element={
                        <ProtectedRoute roles={['admin', 'superadmin']}>
                          <DepartmentsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/wards"
                      element={
                        <ProtectedRoute roles={['admin', 'superadmin']}>
                          <WardsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/reports"
                      element={
                        <ProtectedRoute roles={['admin', 'superadmin']}>
                          <ReportsPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Super Admin Routes */}
                    <Route
                      path="/superadmin/dashboard"
                      element={
                        <ProtectedRoute roles={['superadmin']}>
                          <SuperAdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/superadmin/ward-map"
                      element={
                        <ProtectedRoute roles={['superadmin']}>
                          <AdminMapPage wardViewDefault />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/superadmin/users"
                      element={
                        <ProtectedRoute roles={['superadmin']}>
                          <UsersManagementPage mode="users" />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/superadmin/admins"
                      element={
                        <ProtectedRoute roles={['superadmin']}>
                          <UsersManagementPage mode="admins" />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/superadmin/settings"
                      element={
                        <ProtectedRoute roles={['superadmin']}>
                          <PlatformSettingsPage />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
        </LanguageProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
