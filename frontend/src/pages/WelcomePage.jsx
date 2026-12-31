import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Construction,
  Droplets,
  FileSearch,
  MapPin,
  ShieldCheck,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import PublicNavbar from '../components/layout/PublicNavbar';
import PublicFooter from '../components/layout/PublicFooter';
import AnimatedCounter from '../components/ui/AnimatedCounter';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function WelcomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isSuperAdmin } = useAuth();
  const { t } = useLanguage();
  const [stats, setStats] = useState({
    totalComplaints: 0,
    resolvedComplaints: 0,
    totalCitizens: 0,
    totalWards: 0,
    resolutionRate: 0,
  });
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    api
      .get('/public/stats')
      .then((res) => {
        if (res.data?.stats) setStats(res.data.stats);
      })
      .catch(() => {});

    api
      .get('/departments')
      .then((res) => {
        if (res.data?.departments) setDepartments(res.data.departments);
      })
      .catch(() => {});
  }, []);

  const dashboardPath = isSuperAdmin
    ? '/superadmin/dashboard'
    : isAdmin
    ? '/admin/dashboard'
    : '/dashboard';

  const features = [
    {
      icon: MapPin,
      title: 'Pinpoint Location Reporting',
      desc: 'Attach exact GPS coordinates, ward details, and photographic evidence to every civic issue.',
    },
    {
      icon: Clock,
      title: 'Transparent SLA Tracking',
      desc: 'Follow your complaint from submission to field inspection and final resolution with live timestamps.',
    },
    {
      icon: ShieldCheck,
      title: 'Verified Gmail Authentication',
      desc: '6-digit Gmail OTP verification ensures authentic citizen reporting and accountable municipal access.',
    },
    {
      icon: Users,
      title: 'Ward-Level Accountability',
      desc: 'Complaints are routed directly to designated municipal departments and ward officers.',
    },
  ];

  const steps = [
    {
      num: '01',
      title: 'Report the Issue',
      desc: 'Select the category, mark the exact location on the map, upload a photo, and submit in under a minute.',
    },
    {
      num: '02',
      title: 'Department Assignment',
      desc: 'The platform routes the complaint to the responsible municipal department and ward officer.',
    },
    {
      num: '03',
      title: 'Field Resolution & Audit',
      desc: 'Track status updates in real time, verify resolution notes, and share citizen feedback.',
    },
  ];

  const fallbackDepartments = [
    { _id: 'pwd', name: 'Roads & Public Works', code: 'PWD', description: 'Road resurfacing, pothole repair, footpaths, and civic infrastructure.' },
    { _id: 'water', name: 'Municipal Water Supply', code: 'WATER', description: 'Pipeline leaks, water pressure issues, and distribution maintenance.' },
    { _id: 'elec', name: 'Streetlights & Power', code: 'ELEC', description: 'Streetlight outages, feeder faults, and public electrical safety.' },
    { _id: 'swm', name: 'Sanitation & Waste', code: 'SWM', description: 'Door-to-door waste collection, drainage cleaning, and public hygiene.' },
  ];

  const deptList = departments.length > 0 ? departments.slice(0, 6) : fallbackDepartments;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] dark:bg-[#0D1B2A] text-[#263238] dark:text-slate-100">
      <PublicNavbar transparent />

      {/* Hero Section */}
      <section className="bg-[#17324D] text-white border-b border-[#1E4062]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold tracking-wide text-[#D9A441]">
              <Building2 className="w-3.5 h-3.5" />
              {t('subtitle')}
            </div>

            <div className="space-y-3">
              <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-white">
                {t('brand')}
              </h1>
              <p className="text-lg sm:text-xl text-slate-200 font-medium leading-relaxed max-w-2xl">
                {t('tagline')}
              </p>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Report neighborhood infrastructure problems, monitor municipal department progress on a live civic map,
                and hold local governance accountable with end-to-end transparency.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={() => navigate(isAuthenticated ? '/report' : '/login')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#287C78] hover:bg-[#216864] text-white font-semibold text-sm shadow-sm transition"
              >
                {t('reportProblem')} <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#17324D] hover:bg-[#F7F7F2] font-semibold text-sm transition"
              >
                <FileSearch className="w-4 h-4" />
                {t('trackComplaint')}
              </Link>
              {isAuthenticated && (
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 text-white hover:bg-white/10 font-semibold text-sm transition"
                >
                  Open Dashboard
                </Link>
              )}
            </div>
          </motion.div>

          {/* Civic Telemetry Summary Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="lg:col-span-5"
          >
            <div className="bg-white dark:bg-[#13263A] text-[#263238] dark:text-slate-100 rounded-2xl p-6 sm:p-7 border border-[#E2E7E5] dark:border-slate-700 shadow-elevated space-y-5">
              <div className="flex items-center justify-between border-b border-[#E2E7E5] dark:border-slate-700 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#287C78]">
                    Live Civic Overview
                  </p>
                  <h2 className="font-display font-bold text-lg text-[#17324D] dark:text-white mt-0.5">
                    Community Impact Metrics
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#34785B]/12 text-[#34785B] text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#34785B]" />
                  Live DB
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700">
                  <p className="text-xs text-[#687780] dark:text-slate-400 font-medium">Total Complaints</p>
                  <p className="font-display font-bold text-2xl text-[#17324D] dark:text-white mt-1">
                    <AnimatedCounter value={stats.totalComplaints} />
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700">
                  <p className="text-xs text-[#687780] dark:text-slate-400 font-medium">Resolved Issues</p>
                  <p className="font-display font-bold text-2xl text-[#34785B] mt-1">
                    <AnimatedCounter value={stats.resolvedComplaints} />
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700">
                  <p className="text-xs text-[#687780] dark:text-slate-400 font-medium">Registered Citizens</p>
                  <p className="font-display font-bold text-2xl text-[#287C78] mt-1">
                    <AnimatedCounter value={stats.totalCitizens} />
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700">
                  <p className="text-xs text-[#687780] dark:text-slate-400 font-medium">Active Wards</p>
                  <p className="font-display font-bold text-2xl text-[#D9A441] mt-1">
                    <AnimatedCounter value={stats.totalWards} />
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#687780] dark:text-slate-400 pt-1">
                <span>Resolution Rate: <strong className="text-[#17324D] dark:text-white">{stats.resolutionRate}%</strong></span>
                <Link to="/map" className="font-semibold text-[#287C78] hover:underline inline-flex items-center gap-1">
                  Explore Civic Map <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Platform Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-[#287C78]">Platform Capabilities</p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#17324D] dark:text-white mt-1">
            Built for Reliable Civic Governance
          </h2>
          <p className="text-sm text-[#687780] dark:text-slate-400 mt-2">
            Every complaint follows a structured lifecycle with verified citizen accounts, ward routing, and clear resolution records.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white dark:bg-[#13263A] rounded-2xl p-6 border border-[#E2E7E5] dark:border-slate-700 shadow-card hover:shadow-elevated transition"
              >
                <div className="w-11 h-11 rounded-xl bg-[#17324D]/8 dark:bg-[#287C78]/20 text-[#17324D] dark:text-[#4EA8A3] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-base text-[#17324D] dark:text-white">{f.title}</h3>
                <p className="text-sm text-[#687780] dark:text-slate-400 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white dark:bg-[#13263A] border-y border-[#E2E7E5] dark:border-slate-800 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-bold uppercase tracking-wider text-[#287C78]">How It Works</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#17324D] dark:text-white mt-1">
              From Citizen Report to Resolution
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((s) => (
              <div
                key={s.num}
                className="p-6 rounded-2xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700"
              >
                <span className="inline-block font-display font-bold text-sm px-3 py-1 rounded-lg bg-[#17324D] text-white mb-4">
                  Step {s.num}
                </span>
                <h3 className="font-display font-bold text-lg text-[#17324D] dark:text-white">{s.title}</h3>
                <p className="text-sm text-[#687780] dark:text-slate-400 mt-2 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Municipal Departments */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#287C78]">Municipal Departments</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#17324D] dark:text-white mt-1">
              Dedicated Service Units
            </h2>
          </div>
          <Link to="/map" className="text-sm font-semibold text-[#287C78] hover:underline inline-flex items-center gap-1">
            View Live Issue Map <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {deptList.map((dept, idx) => {
            const icons = [Construction, Droplets, Zap, Trash2, ClipboardList, CheckCircle2];
            const Icon = icons[idx % icons.length];
            return (
              <div
                key={dept._id || dept.code}
                className="bg-white dark:bg-[#13263A] rounded-2xl p-5 border border-[#E2E7E5] dark:border-slate-700 shadow-card flex items-start gap-4"
              >
                <div className="w-10 h-10 rounded-xl bg-[#287C78]/12 text-[#287C78] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm text-[#17324D] dark:text-white truncate">
                      {dept.name}
                    </h3>
                    {dept.code && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#F7F7F2] dark:bg-slate-800 text-[#687780] border border-[#E2E7E5] dark:border-slate-700">
                        {dept.code}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#687780] dark:text-slate-400 mt-1.5 leading-relaxed">
                    {dept.description || 'Handles citizen grievances and scheduled maintenance across city wards.'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Map CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="bg-[#17324D] text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D9A441]">Interactive Civic Map</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
              Inspect Active Issues Across City Wards
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              View real-time complaint clusters, filter by department or priority, and check resolution status in your neighborhood.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/map"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#287C78] hover:bg-[#216864] text-white font-semibold text-sm transition"
            >
              <MapPin className="w-4 h-4" />
              Open Civic Map
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#17324D] hover:bg-[#F7F7F2] font-semibold text-sm transition"
            >
              Register as Citizen
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
