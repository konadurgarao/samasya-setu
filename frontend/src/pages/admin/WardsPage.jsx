import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Plus, Trash2, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import { SkeletonCard } from '../../components/ui/SkeletonCard';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function WardsPage() {
  const { isSuperAdmin } = useAuth();
  const toast = useToast();

  const [wards, setWards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    zone: 'Central Zone',
    population: 100000,
    areaSqKm: 8,
    lat: 18.5204,
    lng: 73.8567,
  });

  const loadWards = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/wards');
      setWards(data.wards || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWards();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    const d = 0.015;
    try {
      await api.post('/wards', {
        name: form.name,
        code: form.code,
        zone: form.zone,
        population: Number(form.population),
        areaSqKm: Number(form.areaSqKm),
        center: { lat, lng },
        boundary: {
          type: 'Polygon',
          coordinates: [[[lng - d, lat + d], [lng + d, lat + d], [lng + d, lat - d], [lng - d, lat - d], [lng - d, lat + d]]],
        },
      });
      toast.success('Ward created with geographic boundary!');
      setModalOpen(false);
      loadWards();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create ward.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/wards/${id}`);
      toast.success('Ward deleted.');
      loadWards();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete ward.');
    }
  };

  return (
    <DashboardLayout title="Ward Management" subtitle="Geographic zones, ward boundaries & resolution metrics">
      <PageTransition className="space-y-5">
        <div className="flex justify-between items-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">{wards.length} municipal wards configured</p>
          <button onClick={() => setModalOpen(true)} className="smart-btn-primary text-xs">
            <Plus className="w-4 h-4" /> Add Ward
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {wards.map((w) => (
              <div key={w._id} className="glass-card glass-card-hover rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#287C78]/15 text-[#287C78] flex items-center justify-center">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#287C78]">{w.code}</span>
                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">{w.name}</h3>
                    </div>
                  </div>
                  {isSuperAdmin && (
                    <button onClick={() => handleDelete(w._id)} className="text-slate-400 hover:text-rose-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                  <p>Zone: <b className="text-slate-700 dark:text-slate-200">{w.zone}</b></p>
                  <p>Population: <b>{w.population?.toLocaleString()}</b> • Area: <b>{w.areaSqKm} km²</b></p>
                  <p className="font-mono text-[11px]">Center: {w.center?.lat?.toFixed(4)}, {w.center?.lng?.toFixed(4)}</p>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Resolution Rate</span>
                    <span className="font-bold text-[#287C78]">{w.stats?.resolutionRate || 0}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#17324D] dark:bg-[#287C78]"
                      style={{ width: `${w.stats?.resolutionRate || 0}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-2">
                    <span>Total: {w.stats?.total || 0}</span>
                    <span>Resolved: {w.stats?.resolved || 0}</span>
                    <span>Pending: {w.stats?.pending || 0}</span>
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
                className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg">Add Municipal Ward</h3>
                  <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleCreate} className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="text-xs font-semibold block mb-1">Ward Name</label>
                      <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="smart-input" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Code</label>
                      <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="WARD-07" className="smart-input uppercase" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Zone</label>
                    <input value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} className="smart-input" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold block mb-1">Center Latitude</label>
                      <input type="number" step="any" required value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} className="smart-input" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Center Longitude</label>
                      <input type="number" step="any" required value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} className="smart-input" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold block mb-1">Population</label>
                      <input type="number" value={form.population} onChange={(e) => setForm({ ...form, population: e.target.value })} className="smart-input" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-1">Area (km²)</label>
                      <input type="number" step="0.1" value={form.areaSqKm} onChange={(e) => setForm({ ...form, areaSqKm: e.target.value })} className="smart-input" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs">Cancel</button>
                    <button type="submit" className="smart-btn-primary text-xs">Save Ward</button>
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
