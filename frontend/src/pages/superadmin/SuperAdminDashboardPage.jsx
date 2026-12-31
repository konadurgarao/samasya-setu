import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, ArrowRight, FileText, Map, ShieldCheck, TrendingUp, UserCheck, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import AnimatedCounter from '../../components/ui/AnimatedCounter';
import { ErrorState, SkeletonCard } from '../../components/ui/SkeletonCard';
import api from '../../utils/api';

export default function SuperAdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/analytics');
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load command center data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const s = data?.summary || {};

  return (
    <DashboardLayout title="Super Admin Command Center" subtitle="City-wide civic intelligence, department SLAs & audit stream">
      <PageTransition className="space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { label: 'Total Citizens', val: s.totalCitizens, icon: Users, grad: 'from-sky-500 to-cyan-500' },
                { label: 'Administrators', val: s.totalAdmins, icon: UserCheck, grad: 'from-indigo-500 to-blue-600' },
                { label: 'Total Complaints', val: s.totalComplaints, icon: FileText, grad: 'from-blue-600 to-teal-500' },
                { label: 'Resolution Rate', val: s.resolutionRate, suffix: '%', icon: TrendingUp, grad: 'from-emerald-500 to-teal-500' },
              ].map((card, idx) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={card.label}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.06 }}
                    className="glass-card glass-card-hover rounded-2xl p-5 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {card.label}
                      </p>
                      <p className="font-display font-extrabold text-3xl text-slate-900 dark:text-white mt-2">
                        <AnimatedCounter value={card.val || 0} suffix={card.suffix || ''} />
                      </p>
                    </div>
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.grad} text-white flex items-center justify-center shadow-lg`}>
                      <Icon className="w-6 h-6" />
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Quick Navigation Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { to: '/superadmin/ward-map', label: 'Ward-Wise GIS Map', icon: Map },
                { to: '/superadmin/users', label: 'User Management', icon: Users },
                { to: '/superadmin/admins', label: 'Admin Management', icon: ShieldCheck },
                { to: '/superadmin/settings', label: 'Platform Settings', icon: Activity },
              ].map((q) => {
                const Icon = q.icon;
                return (
                  <Link
                    key={q.to}
                    to={q.to}
                    className="glass-card glass-card-hover rounded-2xl p-4 flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-[#287C78]" />
                      {q.label}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#287C78]" />
                  </Link>
                );
              })}
            </div>

            {/* Ward & Department Performance Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card rounded-2xl p-5">
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">
                  Ward-Wise Performance (%)
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.wardPerformance || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                      <XAxis dataKey="code" stroke="#94a3b8" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#071426', borderColor: 'rgba(34,211,238,0.3)', borderRadius: '12px', color: '#fff' }}
                      />
                      <Bar dataKey="resolutionRate" fill="#22d3ee" radius={[8, 8, 0, 0]} name="Resolution %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-card rounded-2xl p-5">
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">
                  Department Performance
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.departmentPerformance || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                      <XAxis dataKey="code" stroke="#94a3b8" fontSize={11} />
                      <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#071426', borderColor: 'rgba(34,211,238,0.3)', borderRadius: '12px', color: '#fff' }}
                      />
                      <Bar dataKey="total" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Assigned" />
                      <Bar dataKey="resolved" fill="#10b981" radius={[6, 6, 0, 0]} name="Resolved" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* System Activity Timeline */}
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-[#287C78]" />
                  System Activity Timeline
                </h3>
                <Link to="/superadmin/ward-map" className="text-xs font-semibold text-[#287C78] hover:underline">
                  Inspect Geographic Heatmap →
                </Link>
              </div>
              <div className="space-y-3 border-l-2 border-[#287C78]/25 pl-4 ml-2 max-h-80 overflow-y-auto">
                {(data.recentActivity || []).map((log) => (
                  <div key={log._id} className="relative">
                    <span className="absolute -left-[23px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#287C78]" />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {log.actorName} <span className="text-[#287C78] font-normal">({log.actorRole})</span> — {log.action}
                      </span>
                      <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    {log.details && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{log.details}</p>}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </PageTransition>
    </DashboardLayout>
  );
}
