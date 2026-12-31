import { useEffect, useState } from 'react';
import { Camera, Save, UserCircle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { resolveAssetUrl } from '../../utils/api';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [wards, setWards] = useState([]);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    ward: user?.ward?._id || user?.ward || '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/wards')
      .then((res) => setWards(res.data?.wards || []))
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('phone', form.phone);
      fd.append('address', form.address);
      if (form.ward) fd.append('ward', form.ward);
      if (avatarFile) fd.append('avatar', avatarFile);

      const { data } = await api.put('/auth/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUser(data.user);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="Manage personal identity, ward assignment & contact details">
      <PageTransition className="max-w-3xl mx-auto">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              {avatarPreview || user?.avatar ? (
                <img
                  src={avatarPreview || resolveAssetUrl(user.avatar)}
                  alt={user?.name}
                  className="w-24 h-24 rounded-3xl object-cover border-2 border-[#287C78]/25 shadow-card"
                />
              ) : (
                <div className="w-24 h-24 rounded-3xl bg-[#17324D] dark:bg-[#287C78] text-white flex items-center justify-center">
                  <UserCircle className="w-12 h-12" />
                </div>
              )}
              <label className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-[#287C78] text-white cursor-pointer shadow-lg hover:bg-[#287C78] transition">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setAvatarFile(f);
                      setAvatarPreview(URL.createObjectURL(f));
                    }
                  }}
                />
              </label>
            </div>
            <div className="text-center sm:text-left">
              <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">{user?.name}</h2>
              <p className="text-sm text-[#287C78] font-medium">{user?.email}</p>
              <span className="inline-block mt-2 px-3 py-0.5 rounded-full text-xs font-bold uppercase bg-[#287C78]/15 text-[#287C78] border border-[#287C78]/25">
                {user?.role}
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="smart-input"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="smart-input"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                Primary Municipal Ward
              </label>
              <select
                value={form.ward}
                onChange={(e) => setForm({ ...form, ward: e.target.value })}
                className="smart-input"
              >
                <option value="">Select Ward</option>
                {wards.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.code} — {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="smart-input"
              />
            </div>

            <button type="submit" disabled={saving} className="smart-btn-primary text-sm px-6">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
