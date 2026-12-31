import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Edit3, ExternalLink, ImagePlus, Search, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState, ErrorState, SkeletonCard } from '../../components/ui/SkeletonCard';
import api from '../../utils/api';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES, COMPLAINT_STATUSES } from '../../utils/constants';
import { useToast } from '../../context/ToastContext';

export default function AdminComplaintsPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [complaints, setComplaints] = useState([]);
  const [wards, setWards] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [ward, setWard] = useState('All');
  const [priority, setPriority] = useState('All');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [selected, setSelected] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'Pending',
    priority: 'Medium',
    ward: '',
    department: '',
    assignedAdmin: '',
    officerName: '',
    officerDepartment: '',
    officerDesignation: '',
    officerContact: '',
    adminRemarks: '',
    rejectionReason: '',
  });
  const [proofFiles, setProofFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadMeta = async () => {
    try {
      const [wRes, dRes, uRes] = await Promise.all([
        api.get('/wards'),
        api.get('/departments'),
        api.get('/admin/users?role=admin&limit=50'),
      ]);
      setWards(wRes.data?.wards || []);
      setDepartments(dRes.data?.departments || []);
      setAdmins(uRes.data?.users || []);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadMeta();
  }, []);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page, limit: 12 });
      if (search.trim()) params.append('search', search.trim());
      if (status !== 'All') params.append('status', status);
      if (category !== 'All') params.append('category', category);
      if (ward !== 'All') params.append('ward', ward);
      if (priority !== 'All') params.append('priority', priority);

      const { data } = await api.get(`/complaints/admin/all?${params.toString()}`);
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, category, ward, priority]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const openManageModal = (c) => {
    setSelected(c);
    setEditForm({
      status: c.status,
      priority: c.priority,
      ward: c.ward?._id || '',
      department: c.department?._id || '',
      assignedAdmin: c.assignedAdmin?._id || '',
      officerName: c.assignedOfficer?.name || '',
      officerDepartment: c.assignedOfficer?.department || c.department?.name || '',
      officerDesignation: c.assignedOfficer?.designation || '',
      officerContact: c.assignedOfficer?.contact || '',
      adminRemarks: c.adminReply || c.adminRemarks || '',
      rejectionReason: c.rejectionReason || '',
    });
    setProofFiles([]);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    if (editForm.status === 'Rejected' && !editForm.rejectionReason.trim()) {
      toast.error('Rejection reason is required when rejecting a complaint.');
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('status', editForm.status);
      fd.append('priority', editForm.priority);
      fd.append('ward', editForm.ward);
      fd.append('department', editForm.department);
      fd.append('assignedAdmin', editForm.assignedAdmin);
      fd.append(
        'assignedOfficer',
        JSON.stringify({
          name: editForm.officerName,
          department: editForm.officerDepartment,
          designation: editForm.officerDesignation,
          contact: editForm.officerContact,
        })
      );
      fd.append('adminReply', editForm.adminRemarks);
      fd.append('rejectionReason', editForm.rejectionReason);
      proofFiles.forEach((f) => fd.append('resolutionProofImages', f));

      await api.put(`/complaints/admin/${selected._id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(`Updated ${selected.complaintId}!`);
      setSelected(null);
      loadComplaints();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Complaint Management" subtitle="Filter, assign officers, add remarks & upload resolution proof">
      <PageTransition className="space-y-5">
        {/* Filters */}
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#287C78] absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, title or street..."
              className="smart-input pl-10 py-2 text-xs"
            />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="smart-input w-auto py-2 text-xs">
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="smart-input w-auto py-2 text-xs">
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <select value={ward} onChange={(e) => { setWard(e.target.value); setPage(1); }} className="smart-input w-auto py-2 text-xs">
            <option value="All">All Wards</option>
            {wards.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
          </select>
          <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }} className="smart-input w-auto py-2 text-xs">
            <option value="All">All Priorities</option>
            {COMPLAINT_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="space-y-3">{[1, 2, 3].map((i) => <SkeletonCard key={i} />)}</div>
        ) : error ? (
          <ErrorState message={error} onRetry={loadComplaints} />
        ) : complaints.length === 0 ? (
          <EmptyState title="No matching complaints" description="Adjust filters to view civic reports." />
        ) : (
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/80 dark:bg-[#13263A] text-slate-500 dark:text-[#4EA8A3] uppercase tracking-wider border-b border-slate-200 dark:border-[#287C78]/25">
                  <tr>
                    <th className="px-4 py-3.5">ID</th>
                    <th className="px-4 py-3.5">Issue & Citizen</th>
                    <th className="px-4 py-3.5">Category & Ward</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/80">
                  {complaints.map((c) => (
                    <tr key={c._id} className="hover:bg-[#287C78] transition">
                      <td className="px-4 py-3.5 font-mono font-bold text-[#287C78] whitespace-nowrap">{c.complaintId}</td>
                      <td className="px-4 py-3.5 max-w-[260px]">
                        <p className="font-semibold text-slate-900 dark:text-white truncate">{c.title}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          By {(c.citizen || c.userId)?.name || 'Citizen'} ({(c.citizen || c.userId)?.mobileNumber || (c.citizen || c.userId)?.phone || '—'})
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {c.location?.address || 'Pinned'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-slate-700 dark:text-slate-200">{c.category}</p>
                        <p className="text-[11px] text-slate-400">{c.ward?.name || 'Unassigned'}</p>
                      </td>
                      <td className="px-4 py-3.5"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-4 py-3.5"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3.5 text-slate-400 whitespace-nowrap">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#287C78] text-slate-500 hover:text-[#287C78]"
                            title="View Full Details"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => openManageModal(c)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#287C78]/10 text-[#287C78] border border-[#287C78]/30 hover:bg-[#287C78] hover:text-white font-semibold transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Manage
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.pages > 1 && (
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  Page {pagination.page} of {pagination.pages} ({pagination.total} issues)
                </span>
                <div className="flex gap-1.5">
                  {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-8 h-8 rounded-lg font-bold ${
                        p === page ? 'bg-[#287C78] text-white' : 'border border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Manage & Resolution Modal */}
        <AnimatePresence>
          {selected && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setSelected(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.93, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.93, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                className="glass-panel rounded-3xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#287C78]">{selected.complaintId}</span>
                    <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mt-0.5">
                      {selected.title}
                    </h3>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleUpdate} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold block mb-1">Status</label>
                      <select
                        value={editForm.status}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                        className="smart-input"
                      >
                        {COMPLAINT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Priority</label>
                      <select
                        value={editForm.priority}
                        onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                        className="smart-input"
                      >
                        {COMPLAINT_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold block mb-1">Assign Department</label>
                      <select
                        value={editForm.department}
                        onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                        className="smart-input"
                      >
                        <option value="">Unassigned</option>
                        {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Assign Ward</label>
                      <select
                        value={editForm.ward}
                        onChange={(e) => setEditForm({ ...editForm, ward: e.target.value })}
                        className="smart-input"
                      >
                        <option value="">Unassigned</option>
                        {wards.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold block mb-1">Assign Officer (Portal Account)</label>
                    <select
                      value={editForm.assignedAdmin}
                      onChange={(e) => setEditForm({ ...editForm, assignedAdmin: e.target.value })}
                      className="smart-input"
                    >
                      <option value="">Select Municipal Officer</option>
                      {admins.map((a) => <option key={a._id} value={a._id}>{a.name} ({a.email})</option>)}
                    </select>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F7F7F2] dark:bg-[#0D1B2A] border border-[#E2E7E5] dark:border-slate-700 space-y-3">
                    <p className="text-xs font-bold text-[#17324D] dark:text-white">
                      Assigned Field Officer Details (Visible to Citizen)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={editForm.officerName}
                        onChange={(e) => setEditForm({ ...editForm, officerName: e.target.value })}
                        placeholder="Officer Full Name"
                        className="smart-input text-xs"
                      />
                      <input
                        type="text"
                        value={editForm.officerDesignation}
                        onChange={(e) => setEditForm({ ...editForm, officerDesignation: e.target.value })}
                        placeholder="Designation (e.g. Junior Engineer)"
                        className="smart-input text-xs"
                      />
                      <input
                        type="text"
                        value={editForm.officerDepartment}
                        onChange={(e) => setEditForm({ ...editForm, officerDepartment: e.target.value })}
                        placeholder="Department"
                        className="smart-input text-xs"
                      />
                      <input
                        type="text"
                        value={editForm.officerContact}
                        onChange={(e) => setEditForm({ ...editForm, officerContact: e.target.value })}
                        placeholder="Contact Phone / Email"
                        className="smart-input text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold block mb-1">Admin Reply / Official Remarks</label>
                    <textarea
                      rows={3}
                      value={editForm.adminRemarks}
                      onChange={(e) => setEditForm({ ...editForm, adminRemarks: e.target.value })}
                      placeholder="Provide action taken, crew dispatch notes, or resolution summary..."
                      className="smart-input"
                    />
                  </div>

                  {editForm.status === 'Rejected' && (
                    <div>
                      <label className="text-xs font-semibold text-rose-500 block mb-1">Rejection Reason (Required)</label>
                      <textarea
                        rows={2}
                        required
                        value={editForm.rejectionReason}
                        onChange={(e) => setEditForm({ ...editForm, rejectionReason: e.target.value })}
                        placeholder="State why this complaint is being rejected..."
                        className="smart-input border-rose-500/40"
                      />
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-semibold block mb-1">Upload Resolution Proof Images (Optional)</label>
                    <label className="flex items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-[#287C78]/40 bg-[#287C78]/5 cursor-pointer text-xs text-[#287C78] font-semibold">
                      <ImagePlus className="w-4 h-4" />
                      {proofFiles.length ? `${proofFiles.length} proof file(s) selected` : 'Select Resolution Proof Photos'}
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setProofFiles(Array.from(e.target.files || []).slice(0, 5))}
                      />
                    </label>
                  </div>

                  <div className="flex justify-end gap-3 pt-3">
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button type="submit" disabled={saving} className="smart-btn-primary text-xs px-6">
                      {saving ? 'Updating...' : 'Save & Notify Citizen'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </PageTransition>
    </DashboardLayout>
  );
}
