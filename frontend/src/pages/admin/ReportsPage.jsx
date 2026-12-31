import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import AnimatedCounter from '../../components/ui/AnimatedCounter';
import { StatusBadge } from '../../components/ui/StatusBadge';
import api from '../../utils/api';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../utils/constants';
import { exportComplaintsToExcel, exportComplaintsToPdf } from '../../utils/reportExporter';

export default function ReportsPage() {
  const [wards, setWards] = useState([]);
  const [filters, setFilters] = useState({ from: '', to: '', ward: 'All', category: 'All', status: 'All' });
  const [report, setReport] = useState({ summary: {}, complaints: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/wards').then((res) => setWards(res.data?.wards || [])).catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v && v !== 'All') params.append(k, v);
      });
      const { data } = await api.get(`/admin/reports?${params.toString()}`);
      setReport({ summary: data.summary || {}, complaints: data.complaints || [] });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const exportCsv = () => {
    const headers = ['Complaint ID', 'Title', 'Category', 'Status', 'Priority', 'Ward', 'Department', 'Created At'];
    const rows = report.complaints.map((c) => [
      c.complaintId,
      `"${(c.title || '').replace(/"/g, '""')}"`,
      `"${c.category}"`,
      c.status,
      c.priority,
      `"${c.ward?.name || ''}"`,
      `"${c.department?.name || ''}"`,
      new Date(c.createdAt).toISOString(),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `samasya-setu-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const s = report.summary;

  return (
    <DashboardLayout title="Civic Reports & Exports" subtitle="Filterable municipal performance statements & CSV downloads">
      <PageTransition className="space-y-6">
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">From</label>
              <input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className="smart-input py-1.5 text-xs" />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">To</label>
              <input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className="smart-input py-1.5 text-xs" />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Ward</label>
              <select value={filters.ward} onChange={(e) => setFilters({ ...filters, ward: e.target.value })} className="smart-input py-1.5 text-xs">
                <option value="All">All Wards</option>
                {wards.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Category</label>
              <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} className="smart-input py-1.5 text-xs">
                <option value="All">All Categories</option>
                {COMPLAINT_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Status</label>
              <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className="smart-input py-1.5 text-xs">
                <option value="All">All Statuses</option>
                {COMPLAINT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => window.print()} className="px-3.5 py-2 rounded-xl border border-[#E2E7E5] dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5">
              <Printer className="w-4 h-4" /> Print
            </button>
            <button
              onClick={() => exportComplaintsToPdf({ complaints: report.complaints, summary: s })}
              disabled={!report.complaints.length}
              className="smart-btn-primary text-xs"
            >
              <FileText className="w-4 h-4" /> Download PDF
            </button>
            <button
              onClick={() => exportComplaintsToExcel({ complaints: report.complaints, summary: s })}
              disabled={!report.complaints.length}
              className="civic-btn-secondary text-xs"
            >
              <FileSpreadsheet className="w-4 h-4" /> Download Excel
            </button>
            <button onClick={exportCsv} className="civic-btn-outline text-xs py-2 px-3.5">
              <Download className="w-4 h-4" /> CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Complaints', val: s.total || 0 },
            { label: 'Pending / Review', val: s.pending || 0 },
            { label: 'Approved (Accepted)', val: s.approved || 0 },
            { label: 'In Progress', val: s.inProgress || 0 },
            { label: 'Resolved', val: s.resolved || 0 },
          ].map((k) => (
            <div key={k.label} className="glass-card rounded-2xl p-4">
              <p className="text-xs text-[#687780] dark:text-slate-400">{k.label}</p>
              <p className="font-display font-extrabold text-2xl text-[#17324D] dark:text-white mt-1">
                <AnimatedCounter value={k.val} suffix={k.suffix || ''} />
              </p>
            </div>
          ))}
        </div>

        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F7F2] dark:bg-[#13263A] text-[#687780] dark:text-[#4EA8A3] uppercase border-b border-[#E2E7E5] dark:border-slate-700">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Issue & Location</th>
                  <th className="px-4 py-3">Citizen Details</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Assigned Officer</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7E5] dark:divide-slate-800">
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-[#687780]">Generating report...</td></tr>
                ) : report.complaints.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-[#687780]">No records found for this filter.</td></tr>
                ) : (
                  report.complaints.map((c) => (
                    <tr key={c._id}>
                      <td className="px-4 py-3 font-mono font-bold text-[#287C78] whitespace-nowrap">{c.complaintId}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#263238] dark:text-white">{c.title}</p>
                        <p className="text-[11px] text-[#687780]">{c.location?.address || c.ward?.name || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#263238] dark:text-slate-200">{c.citizen?.name || 'Citizen'}</p>
                        <p className="text-[11px] text-[#687780]">{c.citizen?.email || ''}</p>
                      </td>
                      <td className="px-4 py-3">{c.category}</td>
                      <td className="px-4 py-3">
                        {c.assignedOfficer?.name ? (
                          <div>
                            <p className="font-medium text-[#17324D] dark:text-white">{c.assignedOfficer.name}</p>
                            <p className="text-[11px] text-[#687780]">{c.assignedOfficer.designation || c.assignedOfficer.department || ''}</p>
                          </div>
                        ) : (
                          c.assignedAdmin?.name || '—'
                        )}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3 text-[#687780] whitespace-nowrap">{new Date(c.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
