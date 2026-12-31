import { useEffect, useState } from 'react';
import { Save, Sliders } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';

export default function PlatformSettingsPage() {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then((res) => setSettings(res.data?.settings)).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/admin/settings', settings);
      setSettings(data.settings);
      toast.success('Global platform settings saved to MongoDB.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return (
      <DashboardLayout title="Platform Settings" subtitle="Global Samasya Setu configuration">
        <div className="p-10 text-center text-sm text-slate-400">Loading settings...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Platform Settings" subtitle="Configure registration, SLA thresholds, map defaults & governance rules">
      <PageTransition className="max-w-3xl mx-auto">
        <form onSubmit={handleSave} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200 dark:border-slate-800">
            <Sliders className="w-5 h-5 text-[#287C78]" />
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">System Configuration</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold block mb-1">Platform Name</label>
              <input value={settings.platformName || ''} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} className="smart-input" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Helpline Number</label>
              <input value={settings.helplineNumber || ''} onChange={(e) => setSettings({ ...settings, helplineNumber: e.target.value })} className="smart-input" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Support Email</label>
              <input value={settings.supportEmail || ''} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="smart-input" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Max Images Per Complaint</label>
              <input type="number" min={1} max={10} value={settings.maxImagesPerComplaint || 5} onChange={(e) => setSettings({ ...settings, maxImagesPerComplaint: Number(e.target.value) })} className="smart-input" />
            </div>
          </div>

          <div className="space-y-3">
            {[
              { key: 'allowPublicRegistration', label: 'Allow Public Citizen Registration' },
              { key: 'requireEmailOtp', label: 'Require Email OTP Verification' },
              { key: 'autoAssignDepartment', label: 'Auto-Assign Department by Category' },
              { key: 'autoDetectWard', label: 'Auto-Detect Ward from Map Coordinates' },
              { key: 'maintenanceMode', label: 'Maintenance Mode Banner' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-white/50 dark:bg-[#07162d]/80 border border-slate-200 dark:border-[#287C78]/25 cursor-pointer"
              >
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[item.key])}
                  onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })}
                  className="w-5 h-5 accent-[#287C78]"
                />
              </label>
            ))}
          </div>

          <button type="submit" disabled={saving} className="smart-btn-primary text-sm px-7">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Platform Settings'}
          </button>
        </form>
      </PageTransition>
    </DashboardLayout>
  );
}
