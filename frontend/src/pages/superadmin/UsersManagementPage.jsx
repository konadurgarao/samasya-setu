import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Search, ShieldCheck, UserCheck, UserX, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';

export default function UsersManagementPage({ mode = 'users' }) {
  const toast = useToast();
  const isAdminsMode = mode === 'admins';

  const [users, setUsers] = useState([]);
  const [wards, setWards] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(isAdminsMode ? 'admin' : 'citizen');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'admin',
    designation: 'Ward Officer',
    ward: '',
    department: '',
  });

  useEffect(() => {
    setRoleFilter(isAdminsMode ? 'admin' : 'citizen');
  }, [isAdminsMode]);

  useEffect(() => {
    Promise.all([api.get('/wards'), api.get('/departments')])
      .then(([wRes, dRes]) => {
        setWards(wRes.data?.wards || []);
        setDepartments(dRes.data?.departments || []);
      })
      .catch(() => {});
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 50 });
      if (roleFilter !== 'All') params.append('role', roleFilter);
      if (search.trim()) params.append('search', search.trim());
      const { data } = await api.get(`/admin/users?${params.toString()}`);
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
      toast.success(`${u.name} is now ${!u.isActive ? 'active' : 'suspended'}.`);
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/admins', form);
      toast.success('Administrator account created!');
      setModalOpen(false);
      setForm({ name: '', email: '', password: '', phone: '', role: 'admin', designation: 'Ward Officer', ward: '', department: '' });
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create admin.');
    }
  };

  return (
    <DashboardLayout
      title={isAdminsMode ? 'Administrator Management' : 'Citizen Directory'}
      subtitle={isAdminsMode ? 'Manage ward officers, department heads & Super Admins' : 'View verified citizens & account status'}
    >
      <PageTransition className="space-y-5">
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-[#287C78] absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email..."
                className="smart-input pl-10 py-2 text-xs"
              />
            </div>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="smart-input w-auto py-2 text-xs">
              <option value="All">All Roles</option>
              <option value="citizen">Citizens</option>
              <option value="admin">Admins</option>
              <option value="superadmin">Super Admins</option>
            </select>
          </div>

          <button onClick={() => setModalOpen(true)} className="smart-btn-primary text-xs">
            <Plus className="w-4 h-4" /> Add Administrator
          </button>
        </div>

        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 dark:bg-[#13263A] text-slate-500 dark:text-[#4EA8A3] uppercase border-b border-slate-200 dark:border-[#287C78]/25">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Ward / Department</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-8 text-slate-400">Loading directory...</td></tr>
                ) : users.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-slate-400">No users found.</td></tr>
                ) : (
                  users.map((u) => (
                    <tr key={u._id} className="hover:bg-[#287C78]/25">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{u.name}</p>
                        <p className="text-[11px] text-slate-400">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#287C78]/15 text-[#287C78] border border-[#287C78]/25">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-300">
                        {u.ward?.name || u.department?.name || u.designation || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            u.isActive ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => toggleActive(u)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            u.isActive
                              ? 'border-rose-500/30 text-rose-500 hover:bg-rose-500/10'
                              : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10'
                          }`}
                        >
                          {u.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          {u.isActive ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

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
                  <h3 className="font-display font-bold text-lg flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#287C78]" /> Create Admin Account
                  </h3>
                  <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handleCreateAdmin} className="space-y-3">
                  <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="smart-input" />
                  <input required type="email" placeholder="Official Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="smart-input" />
                  <input required type="password" minLength={6} placeholder="Temporary Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="smart-input" />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="smart-input">
                      <option value="admin">Admin</option>
                      <option value="superadmin">Super Admin</option>
                    </select>
                    <input placeholder="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="smart-input" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <select value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} className="smart-input">
                      <option value="">All / No Ward</option>
                      {wards.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
                    </select>
                    <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="smart-input">
                      <option value="">All / No Dept</option>
                      {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs">Cancel</button>
                    <button type="submit" className="smart-btn-primary text-xs">Create Account</button>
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
