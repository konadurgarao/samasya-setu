import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Map,
  MessageSquare,
  ThumbsUp,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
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
import { ErrorState, SkeletonCard } from '../../components/ui/SkeletonCard';
import api, { resolveAssetUrl } from '../../utils/api';
import { useToast } from '../../context/ToastContext';

const ADMIN_STATUS_OPTIONS = ['Submitted', 'Accepted', 'Rejected', 'In Progress', 'Resolved'];

export default function AdminDashboardPage() {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [aRes, cRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/complaints/admin/all?limit=25'),
      ]);
      setAnalytics(aRes.data);
      setComplaints(cRes.data?.complaints || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load administrative dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleQuickAccept = async (c) => {
    setActionBusy(true);
    try {
      await api.put(`/complaints/admin/${c._id}`, {
        status: 'Accepted',
        adminReply: c.adminReply || 'Complaint accepted for municipal resolution.',
      });
      toast.success(`${c.complaintId} accepted.`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept complaint.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusChange = async (c, newStatus) => {
    if (newStatus === 'Rejected') {
      setRejectTarget(c);
      setRejectReason(c.rejectionReason || '');
      return;
    }
    setActionBusy(true);
    try {
      await api.put(`/complaints/admin/${c._id}`, { status: newStatus });
      toast.success(`${c.complaintId} updated to ${newStatus}.`);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) {
      toast.error('Please enter a rejection reason.');
      return;
    }
    setActionBusy(true);
    try {
      await api.put(`/complaints/admin/${rejectTarget._id}`, {
        status: 'Rejected',
        rejectionReason: rejectReason.trim(),
      });
      toast.success(`${rejectTarget.complaintId} rejected.`);
      setRejectTarget(null);
      setRejectReason('');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject complaint.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) {
      toast.error('Please enter an admin reply.');
      return;
    }
    setActionBusy(true);
    try {
      await api.put(`/complaints/admin/${replyTarget._id}`, {
        adminReply: replyText.trim(),
      });
      toast.success(`Reply saved for ${replyTarget.complaintId}.`);
      setReplyTarget(null);
      setReplyText('');
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save reply.');
    } finally {
      setActionBusy(false);
    }
  };

  const s = analytics?.summary || {};

  const statCards = [
    { label: 'Total Registered Users', val: s.totalCitizens, icon: Users, grad: 'from-indigo-500 to-purple-600' },
    { label: 'Total Complaints', val: s.totalComplaints, icon: FileText, grad: 'from-[#17324D] to-[#287C78]' },
    { label: 'Pending Complaints', val: s.pending, icon: Clock, grad: 'from-amber-500 to-orange-500' },
    { label: 'Accepted Complaints', val: s.accepted, icon: ThumbsUp, grad: 'from-[#17324D] to-[#287C78]' },
    { label: 'Rejected Complaints', val: s.rejected, icon: XCircle, grad: 'from-rose-500 to-red-600' },
    { label: 'In Progress', val: s.inProgress, icon: Wrench, grad: 'from-sky-500 to-blue-600' },
    { label: 'Resolved Complaints', val: s.resolved, icon: CheckCircle2, grad: 'from-emerald-500 to-teal-500' },
  ];

  return (
    <DashboardLayout title="Admin Command Dashboard" subtitle="Manage all citizen complaints, accept/reject actions & live analytics">
      <PageTransition className="space-y-6">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadAll} />
        ) : (
          <>
            {/* 7 Required Dashboard Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
              {statCards.map((card, idx) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={card.label}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="glass-card glass-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.grad} text-white flex items-center justify-center shadow-md`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
                        <AnimatedCounter value={card.val || 0} />
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {card.label}
                    </p>
                  </motion.div>
                );
              })}
            </div>

            {/* Quick Bar */}
            <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Showing {complaints.length} recent citizen submissions • Full table & filters available in Manage Issues
              </p>
              <div className="flex gap-2">
                <Link to="/admin/complaints" className="smart-btn-primary text-xs">
                  Full Complaint Table
                </Link>
                <Link
                  to="/admin/map"
                  className="px-4 py-2 rounded-xl border border-[#287C78]/25 text-xs font-semibold text-[#287C78] hover:bg-[#287C78] inline-flex items-center gap-1.5"
                >
                  <Map className="w-3.5 h-3.5" />
                  Admin Map
                </Link>
              </div>
            </div>

            {/* Complaint Management Table with Accept / Reject / Reply / Update Status */}
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-[#287C78]/25 flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  Complaint Management Queue
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/80 dark:bg-[#13263A] text-slate-500 dark:text-[#4EA8A3] uppercase tracking-wider border-b border-slate-200 dark:border-[#287C78]/25">
                    <tr>
                      <th className="px-4 py-3">Complaint ID</th>
                      <th className="px-4 py-3">User Name & Mobile</th>
                      <th className="px-4 py-3">Title, Category & Description</th>
                      <th className="px-4 py-3">Image</th>
                      <th className="px-4 py-3">Location & Date</th>
                      <th className="px-4 py-3">Current Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                    {complaints.map((c) => {
                      const submitter = c.citizen || c.userId || {};
                      const mobile = submitter.mobileNumber || submitter.phone || '—';
                      const thumb = c.image || c.images?.[0];

                      return (
                        <tr key={c._id} className="hover:bg-[#287C78] align-top">
                          <td className="px-4 py-3 font-mono font-bold text-[#287C78] whitespace-nowrap">
                            {c.complaintId}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="font-semibold text-slate-900 dark:text-white">{submitter.name || 'Citizen'}</p>
                            <p className="text-[11px] font-mono text-slate-400">{mobile}</p>
                          </td>
                          <td className="px-4 py-3 max-w-[260px]">
                            <p className="font-semibold text-slate-900 dark:text-white">{c.title}</p>
                            <p className="text-[11px] text-[#287C78] font-medium">{c.category}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                              {c.description}
                            </p>
                            {c.adminReply && (
                              <p className="text-[11px] text-emerald-500 mt-1">Reply: {c.adminReply}</p>
                            )}
                            {c.rejectionReason && (
                              <p className="text-[11px] text-rose-400 mt-1">Reason: {c.rejectionReason}</p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {thumb ? (
                              <a href={resolveAssetUrl(thumb)} target="_blank" rel="noreferrer">
                                <img
                                  src={resolveAssetUrl(thumb)}
                                  alt={c.title}
                                  className="w-12 h-12 rounded-xl object-cover border border-[#287C78]/25"
                                />
                              </a>
                            ) : (
                              <span className="text-slate-400 text-[11px]">No image</span>
                            )}
                          </td>
                          <td className="px-4 py-3 max-w-[180px]">
                            <p className="text-slate-700 dark:text-slate-200 line-clamp-2">
                              {c.location?.address || c.ward?.name || 'Geo-pinned'}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {new Date(c.createdAt).toLocaleDateString()}
                            </p>
                          </td>
                          <td className="px-4 py-3 space-y-1.5">
                            <StatusBadge status={c.status} />
                            <select
                              disabled={actionBusy}
                              value={c.status}
                              onChange={(e) => handleStatusChange(c, e.target.value)}
                              className="smart-input py-1 px-2 text-[11px] w-32 block"
                              aria-label={`Update status for ${c.complaintId}`}
                            >
                              {!ADMIN_STATUS_OPTIONS.includes(c.status) && (
                                <option value={c.status}>{c.status}</option>
                              )}
                              {ADMIN_STATUS_OPTIONS.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={actionBusy || c.status === 'Accepted'}
                                onClick={() => handleQuickAccept(c)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 hover:bg-emerald-500 hover:text-white font-semibold transition disabled:opacity-40"
                              >
                                <Check className="w-3.5 h-3.5" /> Accept
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => {
                                  setRejectTarget(c);
                                  setRejectReason(c.rejectionReason || '');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 border border-rose-500/30 hover:bg-rose-500 hover:text-white font-semibold transition"
                              >
                                <X className="w-3.5 h-3.5" /> Reject
                              </button>
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => {
                                  setReplyTarget(c);
                                  setReplyText(c.adminReply || '');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#287C78]/15 text-[#287C78] border border-[#287C78]/25 hover:bg-[#287C78] hover:text-white font-semibold transition"
                              >
                                <MessageSquare className="w-3.5 h-3.5" /> Reply
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Category & Ward Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card rounded-2xl p-5">
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">
                  Category Statistics
                </h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.categoryStats || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickFormatter={(v) => v.split(' ')[0]} />
                      <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#071426', borderColor: 'rgba(34,211,238,0.3)', borderRadius: '12px', color: '#fff' }}
                      />
                      <Bar dataKey="count" fill="#06b6d4" radius={[8, 8, 0, 0]} name="Complaints" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-card rounded-2xl p-5">
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mb-4">
                  Ward-Wise Volume & Resolution
                </h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.wardPerformance || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                      <XAxis dataKey="code" stroke="#94a3b8" fontSize={11} />
                      <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#071426', borderColor: 'rgba(34,211,238,0.3)', borderRadius: '12px', color: '#fff' }}
                      />
                      <Bar dataKey="total" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Total" />
                      <Bar dataKey="resolved" fill="#10b981" radius={[6, 6, 0, 0]} name="Resolved" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Reject Reason Modal */}
        <AnimatePresence>
          {rejectTarget && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setRejectTarget(null)}
            >
              <motion.form
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                onSubmit={handleRejectSubmit}
                className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg text-rose-500">
                    Reject {rejectTarget.complaintId}
                  </h3>
                  <button type="button" onClick={() => setRejectTarget(null)}><X className="w-5 h-5" /></button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  A rejection reason is required and will be visible on the citizen&apos;s dashboard.
                </p>
                <textarea
                  required
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter official reason for rejection..."
                  className="smart-input"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setRejectTarget(null)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold">
                    {actionBusy ? 'Saving...' : 'Confirm Reject'}
                  </button>
                </div>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Admin Reply Modal */}
        <AnimatePresence>
          {replyTarget && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setReplyTarget(null)}
            >
              <motion.form
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                onSubmit={handleReplySubmit}
                className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg text-[#287C78]">
                    Reply to {replyTarget.complaintId}
                  </h3>
                  <button type="button" onClick={() => setReplyTarget(null)}><X className="w-5 h-5" /></button>
                </div>
                <textarea
                  required
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write official response to the citizen..."
                  className="smart-input"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setReplyTarget(null)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={actionBusy} className="smart-btn-primary text-xs">
                    {actionBusy ? 'Sending...' : 'Send Admin Reply'}
                  </button>
                </div>
              </motion.form>
            </motion.div>
          )}
        </AnimatePresence>
      </PageTransition>
    </DashboardLayout>
  );
}
