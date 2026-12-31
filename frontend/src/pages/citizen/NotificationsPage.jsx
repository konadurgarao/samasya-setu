import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import { EmptyState, ErrorState, SkeletonCard } from '../../components/ui/SkeletonCard';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';

export default function NotificationsPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAll = async () => {
    try {
      await api.put('/notifications/read-all');
      toast.success('All notifications marked as read.');
      loadNotifications();
    } catch {
      toast.error('Failed to mark all as read.');
    }
  };

  const handleMarkOne = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {
      // silent
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch {
      toast.error('Could not delete notification.');
    }
  };

  const visible = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <DashboardLayout title="Notification Center" subtitle="Real-time alerts on complaint status & officer remarks">
      <PageTransition className="max-w-4xl mx-auto space-y-5">
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {['all', 'unread'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                  filter === f ? 'bg-[#287C78] text-white shadow-card' : 'text-slate-500 hover:bg-[#287C78]/25'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#287C78] border border-[#287C78]/25 hover:bg-[#287C78]/25"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadNotifications} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications to show"
            description="You will receive instant updates here whenever an authority reviews or resolves your issues."
          />
        ) : (
          <div className="space-y-3">
            {visible.map((n, idx) => (
              <motion.div
                key={n._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                onClick={() => !n.isRead && handleMarkOne(n._id)}
                className={`glass-card rounded-2xl p-4 flex items-start justify-between gap-4 cursor-pointer transition ${
                  !n.isRead ? 'border-[#287C78]/25 bg-[#287C78]/25' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#287C78] animate-pulse" />}
                    <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">{n.title}</h4>
                    <span className="text-[11px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                  {n.relatedComplaint && (
                    <Link
                      to={`/complaints/${n.relatedComplaint}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-block text-xs font-semibold text-[#287C78] hover:underline mt-1"
                    >
                      View Complaint {n.complaintCode} →
                    </Link>
                  )}
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(n._id);
                  }}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
                  aria-label="Delete notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </PageTransition>
    </DashboardLayout>
  );
}
