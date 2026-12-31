import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Building, Plus, Trash2, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import { SkeletonCard } from '../../components/ui/SkeletonCard';
import api from '../../utils/api';
import { COMPLAINT_CATEGORIES } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function DepartmentsPage() {
  const { isSuperAdmin } = useAuth();
  const toast = useToast();

  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    headName: '',
    contactEmail: '',
    slaHours: 48,
    description: '',
    categories: [],
  });

  const loadDepts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/departments');
      setDepartments(data.departments || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepts();
  }, []);

  const toggleCat = (catId) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(catId)
        ? prev.categories.filter((c) => c !== catId)
        : [...prev.categories, catId],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/departments', form);
      toast.success('Department created!');
      setModalOpen(false);
      setForm({ name: '', code: '', headName: '', contactEmail: '', slaHours: 48, description: '', categories: [] });
      loadDepts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create department.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/departments/${id}`);
      toast.success('Department removed.');
      loadDepts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove department.');
    }
  };

  return (
    <DashboardLayout title="Department Management" subtitle="Municipal wings, SLA targets & category routing">
      <PageTransition className="space-y-5">
        <div className="flex justify-between items-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">{departments.length} active civic departments</p>
          <button onClick={() => setModalOpen(true)} className="smart-btn-primary text-xs">
            <Plus className="w-4 h-4" /> Add Department
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {departments.map((d) => (
              <div key={d._id} className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-[#287C78]/15 text-[#287C78] flex items-center justify-center">
                        <Building className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="font-mono text-[11px] font-bold text-[#287C78]">{d.code}</span>
                        <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                          {d.name}
                        </h3>
                      </div>
                    </div>
                    {isSuperAdmin && (
                      <button onClick={() => handleDelete(d._id)} className="text-slate-400 hover:text-rose-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">{d.description}</p>
                  <div className="mt-3 text-xs space-y-1 text-slate-600 dark:text-slate-300">
                    <p>Head: <b>{d.headName || 'Assigned Officer'}</b></p>
                    <p>SLA Target: <b className="text-[#287C78]">{d.slaHours} hrs</b></p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 text-center text-xs">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{d.stats?.total || 0}</p>
                    <p className="text-[10px] text-slate-400">Assigned</p>
                  </div>
                  <div>
                    <p className="font-bold text-emerald-500">{d.stats?.resolved || 0}</p>
                    <p className="text-[10px] text-slate-400">Resolved</p>
                  </div>
                  <div>
                    <p className="font-bold text-[#287C78]">{d.stats?.resolutionRate || 0}%</p>
                    <p className="text-[10px] text-slate-400">Rate</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <AnimatePresence>
          {modalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setModalOpen(false)}
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="glass-panel rounded-3xl max-w-lg w-full p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg">Create Civic Department</h3>
                  <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleCreate} className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="text-xs font-semibold block mb-1">Department Name</label>
                      <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="smart-input" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Code</label>
                      <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="e.g. PWD" className="smart-input uppercase" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold block mb-1">Head Officer</label>
                      <input value={form.headName} onChange={(e) => setForm({ ...form, headName: e.target.value })} className="smart-input" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">SLA (Hours)</label>
                      <input type="number" value={form.slaHours} onChange={(e) => setForm({ ...form, slaHours: e.target.value })} className="smart-input" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Description</label>
                    <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="smart-input" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Handled Categories</label>
                    <div className="flex flex-wrap gap-1.5">
                      {COMPLAINT_CATEGORIES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCat(c.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                            form.categories.includes(c.id) ? 'bg-[#287C78] text-white border-[#287C78]' : 'border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {c.id}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs">Cancel</button>
                    <button type="submit" className="smart-btn-primary text-xs">Create Department</button>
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
