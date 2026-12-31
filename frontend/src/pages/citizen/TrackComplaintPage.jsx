import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, FileSearch, MapPin, Search, ShieldCheck, Wrench } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import PageTransition from '../../components/ui/PageTransition';
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import api, { resolveAssetUrl } from '../../utils/api';
import { STATUS_META } from '../../utils/constants';

const PIPELINE = [
  { key: 'Pending', label: 'Submitted', icon: Clock },
  { key: 'Under Review', label: 'Under Review', icon: FileSearch },
  { key: 'In Progress', label: 'In Progress', icon: Wrench },
  { key: 'Resolved', label: 'Resolved', icon: CheckCircle2 },
];

export default function TrackComplaintPage() {
  const { complaintId: paramId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [query, setQuery] = useState(paramId || '');
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTrack = async (code) => {
    if (!code?.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/complaints/track/${encodeURIComponent(code.trim())}`);
      setComplaint(data.complaint);
    } catch (err) {
      setComplaint(null);
      setError(err.response?.data?.message || 'Complaint ID not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramId) {
      setQuery(paramId);
      fetchTrack(paramId);
    }
  }, [paramId]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/track/${query.trim().toUpperCase()}`);
  };

  const activeStep = complaint ? STATUS_META[complaint.status]?.stepIndex ?? 0 : 0;

  const body = (
    <PageTransition className="max-w-4xl mx-auto space-y-6">
      {/* Animated Search Box */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 text-center">
        <span className="text-xs font-bold uppercase tracking-widest text-[#287C78]">Live Civic Tracker</span>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white mt-1">
          Track Complaint Status
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Enter your official Complaint ID (e.g. <span className="font-mono text-[#287C78]">SS-2026-0001</span>) to view live progress.
        </p>

        <form onSubmit={handleSearch} className="mt-6 max-w-xl mx-auto flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#287C78] absolute left-4 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value.toUpperCase())}
              placeholder="Enter Complaint ID (e.g. SS-2026-0001)"
              className="smart-input pl-11 py-3 font-mono uppercase tracking-wider"
            />
          </div>
          <button type="submit" disabled={loading} className="smart-btn-primary px-7 py-3 text-sm">
            {loading ? 'Searching...' : 'Track Status'}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
          <span className="text-slate-400">Try sample:</span>
          {['SS-2026-0001', 'SS-2026-0002', 'SS-2026-0003'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => navigate(`/track/${sample}`)}
              className="font-mono text-[#287C78] hover:underline px-2 py-0.5 rounded-lg bg-[#287C78]/25"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-2xl p-6 border-rose-500/35 text-center text-sm text-rose-500 font-medium"
        >
          {error}
        </motion.div>
      )}

      {complaint && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Summary Card */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-[#287C78]">{complaint.complaintId}</span>
                <StatusBadge status={complaint.status} />
                <PriorityBadge priority={complaint.priority} />
              </div>
              <span className="text-xs text-slate-400">
                Filed on {new Date(complaint.createdAt).toLocaleDateString()}
              </span>
            </div>

            <div>
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">{complaint.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{complaint.description}</p>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#287C78]" />
                {complaint.location?.address || complaint.ward?.name || 'Geo-tagged'}
              </span>
              {complaint.department && <span>Department: {complaint.department.name}</span>}
              {complaint.ward && <span>Ward: {complaint.ward.name}</span>}
            </div>

            {/* Animated 4-Stage Progress Pipeline */}
            <div className="pt-4">
              <div className="relative flex items-center justify-between">
                <div className="absolute left-0 right-0 top-5 h-1 bg-slate-200 dark:bg-slate-800 rounded-full" />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(activeStep / 3) * 100}%` }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className={`absolute left-0 top-5 h-1 rounded-full ${
                    complaint.status === 'Rejected'
                      ? 'bg-slate-500'
                      : 'bg-[#17324D] dark:bg-[#287C78]'
                  }`}
                />

                {PIPELINE.map((stage, idx) => {
                  const Icon = stage.icon;
                  const done = idx <= activeStep;
                  const label = idx === 3 && complaint.status === 'Rejected' ? 'Rejected' : stage.label;
                  return (
                    <div key={stage.key} className="relative z-10 flex flex-col items-center">
                      <motion.div
                        initial={{ scale: 0.8 }}
                        animate={{ scale: done ? 1.05 : 1 }}
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center border-2 transition ${
                          done
                            ? complaint.status === 'Rejected' && idx === 3
                              ? 'bg-slate-600 border-slate-400 text-white'
                              : 'bg-[#17324D] dark:bg-[#287C78] border-[#287C78] text-white shadow-card'
                            : 'bg-white dark:bg-[#071426] border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </motion.div>
                      <span className={`text-[11px] font-semibold mt-2 ${done ? 'text-[#287C78]' : 'text-slate-400'}`}>
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {complaint.adminRemarks && (
              <div className="p-4 rounded-2xl bg-[#287C78] border border-[#287C78]/25 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#287C78] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#287C78]">Latest Officer Remark</p>
                  <p className="text-sm text-slate-800 dark:text-slate-100 mt-0.5">{complaint.adminRemarks}</p>
                </div>
              </div>
            )}
          </div>

          {/* History + Resolution Proof */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Audit Trail & Status History
              </h3>
              <div className="space-y-4 border-l-2 border-[#287C78]/25 pl-4 ml-2">
                {(complaint.history || []).map((h, i) => (
                  <div key={i} className="relative">
                    <span className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-[#287C78] border-2 border-white dark:border-[#071426]" />
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={h.status} />
                      <span className="text-[11px] text-slate-400">{new Date(h.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 mt-1">{h.remark}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Updated by {h.updatedByName}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-4">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Resolution Proof & Photos
              </h3>
              {complaint.resolutionProofImages?.length ? (
                <div className="grid grid-cols-2 gap-3">
                  {complaint.resolutionProofImages.map((img, i) => (
                    <img
                      key={i}
                      src={resolveAssetUrl(img)}
                      alt={`Proof ${i + 1}`}
                      className="rounded-xl w-full h-36 object-cover border border-emerald-500/30"
                    />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                  Resolution proof images will appear here once municipal work is completed.
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </PageTransition>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout title="Track Complaint" subtitle="Real-time municipal progress & audit timeline">
        {body}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#13263A]">
      <PublicNavbar />
      <div className="p-4 sm:p-8 flex-1">{body}</div>
      <PublicFooter />
    </div>
  );
}
