import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, FilePlus2, MapPin, Search, ThumbsUp, Trash2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmModal, EmptyState, ErrorState, SkeletonCard } from '../../components/ui/SkeletonCard';
import api, { resolveAssetUrl } from '../../utils/api';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../utils/constants';
import { useToast } from '../../context/ToastContext';

export default function MyComplaintsPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page, limit: 9 });
      if (status !== 'All') params.append('status', status);
      if (category !== 'All') params.append('category', category);
      if (search.trim()) params.append('search', search.trim());

      const { data } = await api.get(`/complaints/my?${params.toString()}`);
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your complaints.');
    } finally {
      setLoading(false);
    }
  }, [page, status, category, search]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/complaints/${withdrawTarget._id}`);
      toast.success(`Complaint ${withdrawTarget.complaintId} withdrawn.`);
      setWithdrawTarget(null);
      loadComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not withdraw complaint.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout title="My Complaints" subtitle="Track, inspect & manage all your submitted civic reports">
      <PageTransition className="space-y-6">
        {/* Filter Bar */}
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#287C78] absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by ID, title or address..."
                className="smart-input pl-10 py-2 text-xs"
              />
            </div>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="smart-input w-auto py-2 text-xs"
            >
              <option value="All">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="smart-input w-auto py-2 text-xs"
            >
              <option value="All">All Categories</option>
              {COMPLAINT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <Link to="/report" className="smart-btn-primary text-xs">
            <FilePlus2 className="w-4 h-4" />
            New Complaint
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadComplaints} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints match your filters"
            description="Submit a new civic complaint or adjust your search criteria."
            action={
              <Link to="/report" className="smart-btn-primary text-sm">
                Report an Issue
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {complaints.map((c, idx) => (
                <motion.div
                  key={c._id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {c.images?.[0] && (
                      <div className="h-40 w-full overflow-hidden border-b border-slate-200 dark:border-slate-800">
                        <img
                          src={resolveAssetUrl(c.images[0])}
                          alt={c.title}
                          className="w-full h-full object-cover hover:scale-105 transition duration-500"
                        />
                      </div>
                    )}
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#287C78]">{c.complaintId}</span>
                        <div className="flex items-center gap-1.5">
                          <PriorityBadge priority={c.priority} />
                          <StatusBadge status={c.status} />
                        </div>
                      </div>
                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white line-clamp-2">
                        {c.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{c.description}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
                        <MapPin className="w-3.5 h-3.5 text-[#287C78] shrink-0" />
                        <span className="truncate">{c.location?.address || c.ward?.name || 'Geo-pinned'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <ThumbsUp className="w-3.5 h-3.5" /> {c.upvotes?.length || 0}
                    </span>
                    <div className="flex items-center gap-3">
                      {c.status === 'Pending' && (
                        <button
                          onClick={() => setWithdrawTarget(c)}
                          className="text-rose-500 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Withdraw
                        </button>
                      )}
                      <Link
                        to={`/complaints/${c._id}`}
                        className="font-semibold text-[#287C78] hover:underline inline-flex items-center gap-1"
                      >
                        Details <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-2">
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-9 h-9 rounded-xl text-xs font-bold transition ${
                      p === page ? 'bg-[#287C78] text-white shadow-card' : 'glass-card'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <ConfirmModal
          open={Boolean(withdrawTarget)}
          onClose={() => setWithdrawTarget(null)}
          onConfirm={handleWithdraw}
          loading={deleting}
          danger
          title="Withdraw Complaint?"
          message={`Are you sure you want to withdraw ${withdrawTarget?.complaintId}? This action cannot be undone.`}
          confirmText="Withdraw Complaint"
        />
      </PageTransition>
    </DashboardLayout>
  );
}
