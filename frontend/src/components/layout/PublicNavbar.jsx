import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  Compass,
  FileSearch,
  HelpCircle,
  Info,
  LayoutDashboard,
  LogIn,
  MapPin,
  Menu,
  Moon,
  PhoneCall,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export default function PublicNavbar({ transparent = false }) {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, isAdmin, isSuperAdmin } = useAuth();
  const { language, setLanguage, t, LANGUAGES } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { to: '/map', label: t('navMap'), icon: MapPin },
    { to: '/track', label: t('navTrack'), icon: FileSearch },
    { to: '/about', label: t('navAbout'), icon: Info },
    { to: '/help', label: t('navHelp'), icon: HelpCircle },
    { to: '/contact', label: t('navContact'), icon: PhoneCall },
  ];

  const dashboardPath = isSuperAdmin
    ? '/superadmin/dashboard'
    : isAdmin
    ? '/admin/dashboard'
    : '/dashboard';

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-200 ${
        transparent
          ? 'bg-[#17324D] text-white border-b border-[#1E4062]'
          : 'bg-white/95 dark:bg-[#13263A]/95 backdrop-blur-sm border-b border-[#E2E7E5] dark:border-slate-700/70'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
              transparent ? 'bg-[#287C78]' : 'bg-[#17324D] dark:bg-[#287C78]'
            }`}
          >
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <span
              className={`font-display font-bold text-lg tracking-tight block leading-none ${
                transparent ? 'text-white' : 'text-[#17324D] dark:text-white'
              }`}
            >
              {t('brand')}
            </span>
            <span
              className={`text-[10px] tracking-wider uppercase font-medium ${
                transparent ? 'text-slate-300' : 'text-[#687780] dark:text-slate-400'
              }`}
            >
              Civic Issue Resolution
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) => {
            const active = location.pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                  active
                    ? transparent
                      ? 'bg-white/15 text-white'
                      : 'bg-[#17324D]/8 text-[#17324D] dark:bg-[#287C78]/20 dark:text-white font-semibold'
                    : transparent
                    ? 'text-slate-200 hover:text-white hover:bg-white/10'
                    : 'text-[#263238] dark:text-slate-200 hover:text-[#17324D] hover:bg-[#F7F7F2] dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Select language"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer focus:outline-none ${
              transparent
                ? 'border-white/20 bg-white/10 text-white'
                : 'border-[#E2E7E5] dark:border-slate-700 bg-white dark:bg-[#0D1B2A] text-[#263238] dark:text-slate-200'
            }`}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="text-[#263238] bg-white">
                {l.nativeLabel}
              </option>
            ))}
          </select>

          <button
            onClick={toggleTheme}
            className={`p-2 rounded-lg border transition ${
              transparent
                ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                : 'border-[#E2E7E5] dark:border-slate-700 bg-white dark:bg-[#0D1B2A] text-[#263238] dark:text-slate-200 hover:border-[#17324D]/40'
            }`}
            aria-label="Toggle color theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {isAuthenticated ? (
            <button onClick={() => navigate(dashboardPath)} className="hidden sm:inline-flex smart-btn-primary text-sm">
              <LayoutDashboard className="w-4 h-4" />
              {t('dashboard')}
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/admin/login"
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                  transparent
                    ? 'border-white/25 text-white hover:bg-white/10'
                    : 'border-[#E2E7E5] dark:border-slate-700 text-[#17324D] dark:text-slate-200 hover:bg-[#F7F7F2] dark:hover:bg-slate-800'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('admin')}
              </Link>
              <Link
                to="/login"
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  transparent
                    ? 'bg-[#287C78] hover:bg-[#216864] text-white'
                    : 'smart-btn-primary'
                }`}
              >
                <LogIn className="w-4 h-4" />
                {t('citizenLogin')}
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileOpen((p) => !p)}
            className={`lg:hidden p-2 rounded-lg border ${
              transparent
                ? 'border-white/25 text-white'
                : 'border-[#E2E7E5] dark:border-slate-700 text-[#17324D] dark:text-slate-200'
            }`}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-[#E2E7E5] dark:border-slate-700 bg-white dark:bg-[#13263A] px-4 py-4 space-y-2 text-[#263238] dark:text-slate-100"
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-[#F7F7F2] dark:hover:bg-slate-800"
                >
                  <Icon className="w-4 h-4 text-[#287C78]" />
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 border-t border-[#E2E7E5] dark:border-slate-700 flex gap-2">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="smart-btn-primary w-full text-sm"
                >
                  <Compass className="w-4 h-4" />
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="smart-btn-primary flex-1 text-sm"
                  >
                    Citizen Login
                  </Link>
                  <Link
                    to="/admin/login"
                    onClick={() => setMobileOpen(false)}
                    className="civic-btn-outline text-sm"
                  >
                    Admin
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
