import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  Building,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FilePlus2,
  FileSearch,
  FileText,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Menu,
  MessageSquareHeart,
  Moon,
  Search,
  Settings,
  Shield,
  Sliders,
  Sun,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import api, { resolveAssetUrl } from '../../utils/api';

const CITIZEN_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/map', label: 'Civic Map', icon: MapPin },
  { to: '/report', label: 'Report Issue', icon: FilePlus2 },
  { to: '/complaints', label: 'My Complaints', icon: FileText },
  { to: '/track', label: 'Track Status', icon: FileSearch },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/feedback', label: 'Feedback', icon: MessageSquareHeart },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Admin Console', icon: LayoutDashboard },
  { to: '/admin/complaints', label: 'Manage Issues', icon: FileText },
  { to: '/admin/map', label: 'Admin Map', icon: Map },
  { to: '/admin/departments', label: 'Departments', icon: Building },
  { to: '/admin/wards', label: 'Wards', icon: Compass },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

const SUPERADMIN_NAV = [
  { to: '/superadmin/dashboard', label: 'Command Center', icon: Activity },
  { to: '/superadmin/ward-map', label: 'Ward-Wise Map', icon: Map },
  { to: '/superadmin/users', label: 'Citizens', icon: Users },
  { to: '/superadmin/admins', label: 'Administrators', icon: UserCheck },
  { to: '/superadmin/settings', label: 'Platform Settings', icon: Sliders },
];

export default function DashboardLayout({ children, title = 'Dashboard', subtitle = '' }) {
  const { user, logout, isAdmin, isSuperAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { language, setLanguage, LANGUAGES } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications?.slice(0, 6) || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [location.pathname]);

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (/^SS-\d{4}-\d+/i.test(q)) {
      navigate(`/track/${q.toUpperCase()}`);
    } else if (isAdmin) {
      navigate(`/admin/complaints?search=${encodeURIComponent(q)}`);
    } else {
      navigate(`/complaints?search=${encodeURIComponent(q)}`);
    }
    setSearchQuery('');
  };

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      loadNotifications();
    } catch {
      // silent
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navSections = [];
  if (isSuperAdmin) {
    navSections.push({ title: 'Super Admin', items: SUPERADMIN_NAV });
    navSections.push({ title: 'Operations', items: ADMIN_NAV });
  } else if (isAdmin) {
    navSections.push({ title: 'Administration', items: ADMIN_NAV });
  } else {
    navSections.push({ title: 'Citizen Hub', items: CITIZEN_NAV });
  }

  const accountNav = [
    { to: '/profile', label: 'Profile', icon: UserCircle },
    { to: '/settings', label: 'Settings', icon: Settings },
    { to: '/change-password', label: 'Change Password', icon: KeyRound },
    { to: '/help', label: 'Help & Support', icon: HelpCircle },
  ];

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E7E5] dark:border-slate-800">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-9 h-9 rounded-xl bg-[#17324D] dark:bg-[#287C78] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <span className="font-display font-bold text-base tracking-tight block leading-none text-[#17324D] dark:text-white truncate">
                SAMASYASETU
              </span>
              <span className="text-[10px] text-[#687780] dark:text-slate-400 uppercase tracking-wider font-medium">
                {user?.role === 'superadmin' ? 'Command Portal' : user?.role === 'admin' ? 'Municipal Portal' : 'Citizen Portal'}
              </span>
            </div>
          )}
        </Link>
        {!isMobile && (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-[#687780] hover:text-[#17324D] hover:bg-[#F7F7F2] dark:hover:bg-slate-800 transition"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
        {isMobile && (
          <button onClick={() => setMobileOpen(false)} className="p-1.5 text-[#687780] hover:text-[#17324D] dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navSections.map((section) => (
          <div key={section.title}>
            {(!collapsed || isMobile) && (
              <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-[#687780] dark:text-slate-400">
                {section.title}
              </p>
            )}
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => isMobile && setMobileOpen(false)}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-[#17324D] text-white dark:bg-[#287C78] shadow-sm'
                          : 'text-[#263238] dark:text-slate-300 hover:bg-[#F7F7F2] dark:hover:bg-slate-800 hover:text-[#17324D] dark:hover:text-white'
                      }`
                    }
                    title={collapsed && !isMobile ? item.label : undefined}
                  >
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}

        <div>
          {(!collapsed || isMobile) && (
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-[#687780] dark:text-slate-400">
              Account
            </p>
          )}
          <div className="space-y-1">
            {accountNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => isMobile && setMobileOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#287C78]/15 text-[#17324D] dark:text-white border border-[#287C78]/30 font-semibold'
                        : 'text-[#263238] dark:text-slate-300 hover:bg-[#F7F7F2] dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-[#E2E7E5] dark:border-slate-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#B94B4B] hover:bg-[#B94B4B]/10 transition"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F7F2] dark:bg-[#0D1B2A]">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="hidden lg:block shrink-0 bg-white dark:bg-[#13263A] border-r border-[#E2E7E5] dark:border-slate-800 sticky top-0 h-screen z-30"
      >
        <SidebarContent />
      </motion.aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 h-full glass-panel"
            >
              <SidebarContent isMobile />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 dark:bg-[#13263A]/95 backdrop-blur-sm border-b border-[#E2E7E5] dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E2E7E5] dark:border-slate-700 text-[#17324D] dark:text-slate-200"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-base sm:text-lg text-[#17324D] dark:text-white truncate">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-[#687780] dark:text-slate-400 truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#687780] absolute left-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Complaint ID (e.g. SS-2026-0001) or keyword..."
              className="smart-input pl-10 py-2 text-xs"
            />
          </form>

          <div className="flex items-center gap-2 sm:gap-3">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Select language"
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[#E2E7E5] dark:border-slate-700 bg-white dark:bg-[#0D1B2A] text-[#263238] dark:text-slate-200 cursor-pointer focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel}
                </option>
              ))}
            </select>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-[#E2E7E5] dark:border-slate-700 bg-white dark:bg-[#0D1B2A] text-[#263238] dark:text-slate-200 hover:border-[#287C78] transition"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg border border-[#E2E7E5] dark:border-slate-700 bg-white dark:bg-[#0D1B2A] text-[#263238] dark:text-slate-200 hover:border-[#287C78] transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B94B4B] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#13263A] border border-[#E2E7E5] dark:border-slate-700 rounded-2xl p-3 shadow-elevated z-50"
                  >
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-[#E2E7E5] dark:border-slate-700">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#17324D] dark:text-slate-200">Notifications</span>
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#287C78] font-semibold hover:underline"
                      >
                        View All
                      </Link>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-[#E2E7E5] dark:divide-slate-800">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#687780] text-center py-6">All caught up!</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n._id}
                            onClick={() => handleMarkRead(n._id)}
                            className={`p-2.5 cursor-pointer rounded-xl hover:bg-[#F7F7F2] dark:hover:bg-slate-800 transition ${
                              !n.isRead ? 'bg-[#287C78]/5' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#263238] dark:text-slate-100">{n.title}</span>
                              {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#287C78] shrink-0" />}
                            </div>
                            <p className="text-xs text-[#687780] dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl border border-[#E2E7E5] dark:border-slate-700 bg-white dark:bg-[#0D1B2A] hover:border-[#287C78] transition"
              >
                {user?.avatar ? (
                  <img
                    src={resolveAssetUrl(user.avatar)}
                    alt={user.name}
                    className="w-7 h-7 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-[#17324D] dark:bg-[#287C78] text-white text-xs font-bold flex items-center justify-center">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-[#263238] dark:text-slate-100 leading-none truncate max-w-[110px]">
                    {user?.name}
                  </p>
                  <p className="text-[10px] text-[#287C78] uppercase font-semibold mt-0.5">{user?.role}</p>
                </div>
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#13263A] border border-[#E2E7E5] dark:border-slate-700 rounded-2xl p-2 shadow-elevated z-50 space-y-1"
                  >
                    <div className="px-3 py-2 border-b border-[#E2E7E5] dark:border-slate-800">
                      <p className="text-xs font-semibold text-[#263238] dark:text-white truncate">{user?.name}</p>
                      <p className="text-[11px] text-[#687780] truncate">{user?.email}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium hover:bg-[#F7F7F2] dark:hover:bg-slate-800"
                    >
                      <UserCircle className="w-4 h-4 text-[#287C78]" />
                      My Profile
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium hover:bg-[#F7F7F2] dark:hover:bg-slate-800"
                    >
                      <Settings className="w-4 h-4 text-[#287C78]" />
                      Preferences
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin/dashboard"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium hover:bg-[#F7F7F2] dark:hover:bg-slate-800"
                      >
                        <Shield className="w-4 h-4 text-[#287C78]" />
                        Admin Console
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#B94B4B] hover:bg-[#B94B4B]/10"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
