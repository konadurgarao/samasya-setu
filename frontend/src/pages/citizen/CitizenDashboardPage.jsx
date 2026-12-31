import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileSearch,
  FileSpreadsheet,
  FileText,
  MapPin,
  MessageSquare,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import AnimatedCounter from '../../components/ui/AnimatedCounter';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState, ErrorState, SkeletonCard } from '../../components/ui/SkeletonCard';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../utils/api';
import { exportComplaintsToExcel, exportComplaintsToPdf } from '../../utils/reportExporter';

export default function CitizenDashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [myReport, setMyReport] = useState({ summary: {}, complaints: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, repRes] = await Promise.all([
        api.get('/complaints/dashboard-stats'),
        api.get('/complaints/my/reports').catch(() => ({ data: { summary: {}, complaints: [] } })),
      ]);
      setData(dashRes.data);
      setMyReport({
        summary: repRes.data?.summary || {},
        complaints: repRes.data?.complaints || [],
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = data?.stats || { total: 0, pending: 0, inProgress: 0, resolved: 0 };

  const statCards = [
    {
      label: 'Total Complaints',
      value: stats.total,
      icon: FileText,
      gradient: 'from-[#17324D] to-[#287C78]',
      glow: 'hover:border-[#287C78]/25',
    },
    {
      label: 'Pending / Review',
      value: stats.pending,
      icon: Clock,
      gradient: 'from-amber-500 to-orange-500',
      glow: 'hover:border-orange-400/50',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: Wrench,
      gradient: 'from-sky-500 to-blue-600',
      glow: 'hover:border-blue-400/50',
    },
    {
      label: 'Resolved Issues',
      value: stats.resolved,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-500',
      glow: 'hover:border-emerald-400/50',
    },
  ];

  return (
    <DashboardLayout title="Citizen Command Hub" subtitle="Live civic telemetry, complaint trends & quick actions">
      <PageTransition className="space-y-6">
        {/* Welcome Banner */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#081a38] via-[#0b2a55] to-[#0a4164] text-white border border-[#287C78]/25 shadow-xl"
        >
          <div className="absolute inset-0 bg-[#F7F7F2] dark:bg-[#0D1B2A] opacity-60 pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#287C78] border border-[#287C78]/25 text-[#287C78] text-xs font-semibold mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Smart Citizen Telemetry
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl">
                Welcome back, {user?.name?.split(' ')[0] || 'Citizen'}
              </h2>
              <p className="text-sm text-slate-200 mt-1.5 max-w-xl">
                Report neighborhood infrastructure issues with pinpoint GPS accuracy and monitor real-time resolution updates.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/report" className="smart-btn-primary text-sm">
                <FilePlus2 className="w-4 h-4" />
                Report Issue
              </Link>
              <Link
                to="/map"
                className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#287C78]/25 bg-white/10 hover:bg-white/20 transition inline-flex items-center gap-2"
              >
                <MapPin className="w-4 h-4 text-[#287C78]" />
                Explore Map
              </Link>
              <Link
                to="/track"
                className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-white/20 bg-white/5 hover:bg-white/15 transition inline-flex items-center gap-2"
              >
                <FileSearch className="w-4 h-4" />
                Track ID
              </Link>
            </div>
          </div>
        </motion.div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadDashboard} />
        ) : (
          <>
            {/* 4 Animated KPI Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {statCards.map((card, idx) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={card.label}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08 }}
                    whileHover={{ y: -4, scale: 1.01 }}
                    className={`glass-card rounded-2xl p-5 flex items-center justify-between ${card.glow}`}
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {card.label}
                      </p>
                      <p className="font-display font-extrabold text-3xl text-slate-900 dark:text-white mt-2">
                        <AnimatedCounter value={card.value} />
                      </p>
                    </div>
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shadow-lg`}>
                      <Icon className="w-6 h-6" />
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Interactive Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      Monthly Complaint Trend
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Submitted vs Resolved over time</p>
                  </div>
                  <Activity className="w-4 h-4 text-[#287C78]" />
                </div>
                {data?.monthlyTrend?.length ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.monthlyTrend}>
                        <defs>
                          <linearGradient id="subGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="resGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                        <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                        <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#071426',
                            borderColor: 'rgba(34,211,238,0.3)',
                            borderRadius: '12px',
                            color: '#fff',
                          }}
                        />
                        <Area type="monotone" dataKey="submitted" stroke="#06b6d4" fillOpacity={1} fill="url(#subGrad)" name="Submitted" />
                        <Area type="monotone" dataKey="resolved" stroke="#10b981" fillOpacity={1} fill="url(#resGrad)" name="Resolved" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                    Submit your first complaint to visualize monthly trends.
                  </div>
                )}
              </div>

              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      Complaints by Category
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Distribution across civic departments</p>
                  </div>
                </div>
                {data?.categoryBreakdown?.length ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.categoryBreakdown} layout="vertical" margin={{ left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                        <XAxis type="number" allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                        <YAxis type="category" dataKey="name" width={130} stroke="#94a3b8" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#071426',
                            borderColor: 'rgba(34,211,238,0.3)',
                            borderRadius: '12px',
                            color: '#fff',
                          }}
                        />
                        <Bar dataKey="count" fill="#22d3ee" radius={[0, 8, 8, 0]} name="Complaints" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                    No category data recorded yet.
                  </div>
                )}
              </div>
            </div>

            {/* Citizen Assigned Officers, Admin Replies & Download My Reports */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Assigned Officer Details */}
              <div className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-[#17324D] dark:text-white flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#287C78]" />
                    {t('assignedOfficer')}
                  </h3>
                  <Link to="/complaints" className="text-xs font-semibold text-[#287C78] hover:underline">
                    {t('myComplaints')}
                  </Link>
                </div>
                {myReport.complaints.filter((c) => c.assignedOfficer?.name || c.assignedAdmin?.name).slice(0, 2).length === 0 ? (
                  <p className="text-xs text-[#687780] py-4">{t('noOfficerAssigned')}</p>
                ) : (
                  <div className="space-y-2.5">
                    {myReport.complaints
                      .filter((c) => c.assignedOfficer?.name || c.assignedAdmin?.name)
                      .slice(0, 2)
                      .map((c) => (
                        <Link
                          key={c._id}
                          to={`/complaints/${c._id}`}
                          className="block p-3 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700 hover:border-[#287C78] transition"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono font-bold text-[#287C78]">{c.complaintId}</span>
                            <StatusBadge status={c.status} />
                          </div>
                          <p className="text-xs font-bold text-[#17324D] dark:text-white mt-1">
                            {c.assignedOfficer?.name || c.assignedAdmin?.name}
                          </p>
                          <p className="text-[11px] text-[#687780]">
                            {c.assignedOfficer?.designation || c.assignedAdmin?.designation || 'Municipal Officer'} •{' '}
                            {c.assignedOfficer?.department || c.department?.name || 'Civic Dept'}
                          </p>
                          {c.assignedOfficer?.contact && (
                            <p className="text-[11px] text-[#287C78] mt-0.5">{c.assignedOfficer.contact}</p>
                          )}
                        </Link>
                      ))}
                  </div>
                )}
              </div>

              {/* Admin Replies */}
              <div className="glass-card rounded-2xl p-5 space-y-3">
                <h3 className="font-display font-bold text-sm text-[#17324D] dark:text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#287C78]" />
                  {t('adminReplies')}
                </h3>
                {myReport.complaints.filter((c) => c.adminReply || c.adminRemarks).slice(0, 2).length === 0 ? (
                  <p className="text-xs text-[#687780] py-4">{t('noAdminReply')}</p>
                ) : (
                  <div className="space-y-2.5">
                    {myReport.complaints
                      .filter((c) => c.adminReply || c.adminRemarks)
                      .slice(0, 2)
                      .map((c) => (
                        <Link
                          key={c._id}
                          to={`/complaints/${c._id}`}
                          className="block p-3 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700 hover:border-[#287C78] transition"
                        >
                          <span className="font-mono text-[11px] font-bold text-[#287C78]">{c.complaintId}</span>
                          <p className="text-xs text-[#263238] dark:text-slate-200 mt-1 line-clamp-2">
                            {c.adminReply || c.adminRemarks}
                          </p>
                        </Link>
                      ))}
                  </div>
                )}
              </div>

              {/* Download My Reports */}
              <div className="glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-display font-bold text-sm text-[#17324D] dark:text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#287C78]" />
                    {t('downloadReports')}
                  </h3>
                  <p className="text-xs text-[#687780] dark:text-slate-400 mt-1">
                    Export your submitted complaints, officer details, and status history in PDF or Excel.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() =>
                      exportComplaintsToPdf({
                        complaints: myReport.complaints,
                        summary: myReport.summary,
                        title: `Citizen Report — ${user?.name || 'Citizen'}`,
                        filename: `my-complaints-${new Date().toISOString().slice(0, 10)}.pdf`,
                      })
                    }
                    disabled={!myReport.complaints.length}
                    className="smart-btn-primary text-xs flex-1"
                  >
                    <FileText className="w-3.5 h-3.5" /> {t('downloadPdf')}
                  </button>
                  <button
                    onClick={() =>
                      exportComplaintsToExcel({
                        complaints: myReport.complaints,
                        summary: myReport.summary,
                        filename: `my-complaints-${new Date().toISOString().slice(0, 10)}.xlsx`,
                      })
                    }
                    disabled={!myReport.complaints.length}
                    className="civic-btn-secondary text-xs flex-1"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> {t('downloadExcel')}
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Activity & Status Timeline Preview */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    {t('complaintHistory')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Click any complaint to view full timeline & resolution proof
                  </p>
                </div>
                <Link to="/complaints" className="text-xs font-semibold text-[#287C78] hover:underline inline-flex items-center gap-1">
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {!data?.recentComplaints?.length ? (
                <EmptyState
                  title="No complaints submitted yet"
                  description="Spot an issue in your neighborhood? Pin it on the Smart City Map and submit a report."
                  action={
                    <Link to="/report" className="smart-btn-primary text-sm">
                      <FilePlus2 className="w-4 h-4" />
                      Report Your First Issue
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {data.recentComplaints.map((c) => (
                    <Link
                      key={c._id}
                      to={`/complaints/${c._id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white/60 dark:bg-[#07162d]/80 border border-slate-200 dark:border-[#287C78]/25 hover:border-[#287C78]/25 transition"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-[#287C78]">{c.complaintId}</span>
                          <StatusBadge status={c.status} />
                        </div>
                        <h4 className="font-semibold text-sm text-slate-900 dark:text-white">{c.title}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {c.category} • {c.location?.address || c.ward?.name || 'City Grid'} •{' '}
                          {new Date(c.createdAt).toLocaleDateString()}
                        </p>
                        {(c.adminReply || c.adminRemarks) && (
                          <p className="text-xs text-[#287C78] dark:text-[#4EA8A3] pt-0.5">
                            Admin Reply: {c.adminReply || c.adminRemarks}
                          </p>
                        )}
                        {c.status === 'Rejected' && c.rejectionReason && (
                          <p className="text-xs text-rose-500 dark:text-rose-400 pt-0.5">
                            Rejection Reason: {c.rejectionReason}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-[#287C78] inline-flex items-center gap-1 shrink-0">
                        View Timeline <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </PageTransition>
    </DashboardLayout>
  );
}
