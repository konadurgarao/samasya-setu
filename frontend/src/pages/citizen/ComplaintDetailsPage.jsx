import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  MessageSquareHeart,
  ShieldCheck,
  ThumbsUp,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PageTransition from '../../components/ui/PageTransition';
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { ErrorState, SkeletonCard } from '../../components/ui/SkeletonCard';
import { createStatusMarkerIcon, getTileConfig } from '../../components/map/LeafletSetup';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import api, { resolveAssetUrl } from '../../utils/api';

export default function ComplaintDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { isDark } = useTheme();
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [upvotes, setUpvotes] = useState(0);

  const loadDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/complaints/${id}`);
      setComplaint(data.complaint);
      setUpvotes(data.complaint.upvotes?.length || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Complaint not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  const handleUpvote = async () => {
    if (!isAuthenticated) {
      toast.info('Please log in to support community complaints.');
      return;
    }
    try {
      const { data } = await api.post(`/complaints/${complaint._id}/upvote`);
      setUpvotes(data.upvoteCount);
      toast.success(data.upvoted ? 'Added community support!' : 'Support removed.');
    } catch {
      toast.error('Unable to update support vote.');
    }
  };

  const tile = getTileConfig(isDark ? 'dark' : 'osm');
  const coords = complaint?.location?.coordinates;
  const mapCenter = coords?.length === 2 ? [coords[1], coords[0]] : null;

  const content = (
    <PageTransition className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to={isAuthenticated ? '/complaints' : '/map'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#287C78] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
        {complaint && (
          <Link
            to={`/track/${complaint.complaintId}`}
            className="text-xs font-semibold text-[#287C78] hover:underline"
          >
            Open Public Tracking Timeline →
          </Link>
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadDetails} />
      ) : (
        <>
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-sm font-extrabold px-3 py-1 rounded-xl bg-[#287C78]/15 text-[#287C78] border border-[#287C78]/25">
                  {complaint.complaintId}
                </span>
                <StatusBadge status={complaint.status} />
                <PriorityBadge priority={complaint.priority} />
              </div>

              <button
                onClick={handleUpvote}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#287C78]/25 bg-[#287C78]/15 text-[#287C78] text-xs font-semibold hover:bg-[#287C78]/25 transition"
              >
                <ThumbsUp className="w-4 h-4" />
                Support Issue ({upvotes})
              </button>
            </div>

            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
                {complaint.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-2">
                <span>Category: <b className="text-slate-700 dark:text-slate-200">{complaint.category}</b></span>
                {complaint.ward && <span>Ward: <b className="text-slate-700 dark:text-slate-200">{complaint.ward.name}</b></span>}
                {complaint.department && (
                  <span>Dept: <b className="text-slate-700 dark:text-slate-200">{complaint.department.name}</b></span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {new Date(complaint.createdAt).toLocaleString()}
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {complaint.description}
            </p>

            {(complaint.adminReply || complaint.adminRemarks) && (
              <div className="p-4 rounded-2xl bg-[#287C78]/10 border border-[#287C78]/25 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#287C78] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#287C78]">Official Admin Reply</p>
                  <p className="text-sm text-[#263238] dark:text-slate-100 mt-1">{complaint.adminReply || complaint.adminRemarks}</p>
                </div>
              </div>
            )}

            {(complaint.assignedOfficer?.name || complaint.assignedAdmin?.name) && (
              <div className="p-4 rounded-2xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-[#687780] font-medium">Assigned Officer</p>
                  <p className="font-bold text-[#17324D] dark:text-white mt-0.5">
                    {complaint.assignedOfficer?.name || complaint.assignedAdmin?.name}
                  </p>
                </div>
                <div>
                  <p className="text-[#687780] font-medium">Department</p>
                  <p className="font-semibold text-[#263238] dark:text-slate-200 mt-0.5">
                    {complaint.assignedOfficer?.department || complaint.department?.name || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#687780] font-medium">Designation</p>
                  <p className="font-semibold text-[#263238] dark:text-slate-200 mt-0.5">
                    {complaint.assignedOfficer?.designation || complaint.assignedAdmin?.designation || 'Municipal Officer'}
                  </p>
                </div>
                <div>
                  <p className="text-[#687780] font-medium">Contact</p>
                  <p className="font-semibold text-[#287C78] mt-0.5">
                    {complaint.assignedOfficer?.contact || complaint.department?.contactEmail || '—'}
                  </p>
                </div>
              </div>
            )}

            {complaint.status === 'Resolved' && isAuthenticated && (
              <Link
                to={`/feedback?complaint=${complaint._id}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-semibold hover:bg-emerald-500/25"
              >
                <MessageSquareHeart className="w-4 h-4" />
                Rate This Resolution
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Embedded Mini Map */}
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#287C78]" />
                Geo-Tagged Location
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {complaint.location?.address || 'Coordinates recorded'}
              </p>
              {mapCenter && (
                <div className="h-64 rounded-2xl overflow-hidden border border-[#287C78]/25">
                  <MapContainer center={mapCenter} zoom={15} className="h-full w-full" scrollWheelZoom={false}>
                    <TileLayer key={isDark ? 'dark' : 'osm'} url={tile.url} attribution={tile.attribution} className={tile.className} />
                    <Marker position={mapCenter} icon={createStatusMarkerIcon(complaint.status)} />
                  </MapContainer>
                </div>
              )}
            </div>

            {/* Chronological History Timeline */}
            <div className="glass-card rounded-2xl p-5 space-y-4">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Resolution History Timeline
              </h3>
              <div className="space-y-4 border-l-2 border-[#287C78]/25 pl-4 ml-2">
                {(complaint.history || []).map((entry, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.06 }}
                    className="relative"
                  >
                    <span className="absolute -left-[23px] top-1 w-3 h-3 rounded-full bg-[#287C78] border-2 border-white dark:border-[#071426]" />
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={entry.status} />
                      <span className="text-[11px] text-slate-400">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 mt-1.5">{entry.remark}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">By {entry.updatedByName}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* Evidence & Resolution Proof Photos */}
          {(complaint.images?.length > 0 || complaint.resolutionProofImages?.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {complaint.images?.length > 0 && (
                <div className="glass-card rounded-2xl p-5 space-y-3">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    Citizen Evidence Photos
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {complaint.images.map((img, i) => (
                      <img
                        key={i}
                        src={resolveAssetUrl(img)}
                        alt={`Evidence ${i + 1}`}
                        className="rounded-xl w-full h-40 object-cover border border-slate-200 dark:border-slate-800"
                      />
                    ))}
                  </div>
                </div>
              )}

              {complaint.resolutionProofImages?.length > 0 && (
                <div className="glass-card rounded-2xl p-5 space-y-3 border-emerald-500/30">
                  <h3 className="font-display font-bold text-sm text-emerald-500 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Official Resolution Proof
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {complaint.resolutionProofImages.map((img, i) => (
                      <img
                        key={i}
                        src={resolveAssetUrl(img)}
                        alt={`Resolution proof ${i + 1}`}
                        className="rounded-xl w-full h-40 object-cover border border-emerald-500/30"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </PageTransition>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout title="Complaint Details" subtitle="Full evidence, map coordinates & status timeline">
        {content}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#13263A]">
      <PublicNavbar />
      <div className="p-4 sm:p-8 flex-1">{content}</div>
    </div>
  );
}
