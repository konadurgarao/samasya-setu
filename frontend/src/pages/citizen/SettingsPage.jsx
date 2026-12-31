import { useState } from 'react';
import { Moon, Save, Sun } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../utils/api';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, setUser } = useAuth();
  const { language, setLanguage, LANGUAGES, t } = useLanguage();
  const toast = useToast();

  const [emailNotifications, setEmailNotifications] = useState(user?.settings?.emailNotifications ?? true);
  const [statusAlerts, setStatusAlerts] = useState(user?.settings?.statusAlerts ?? true);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', {
        settings: { theme, emailNotifications, statusAlerts },
      });
      setUser(data.user);
      toast.success('Preferences saved.');
    } catch {
      toast.error('Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Preferences & Settings" subtitle="Customize appearance & alert channels">
      <PageTransition className="max-w-2xl mx-auto">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Interface Theme</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Switch between futuristic Smart City Dark Mode and clean Daylight Mode.
            </p>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-4 rounded-2xl border flex items-center gap-3 transition ${
                  theme === 'dark' ? 'border-[#287C78] bg-[#287C78]/15 text-[#287C78]' : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <Moon className="w-5 h-5" />
                <span className="text-sm font-semibold">Futuristic Dark</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-4 rounded-2xl border flex items-center gap-3 transition ${
                  theme === 'light' ? 'border-[#287C78] bg-[#287C78]/15 text-[#287C78]' : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <Sun className="w-5 h-5" />
                <span className="text-sm font-semibold">Clean Daylight</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">{t('languageLabel')}</h3>
            <div className="grid grid-cols-3 gap-3">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    setLanguage(lang.code);
                    toast.success(`Language changed to ${lang.label}`);
                  }}
                  className={`p-3 rounded-xl border text-center transition ${
                    language === lang.code
                      ? 'border-[#287C78] bg-[#287C78]/10 text-[#17324D] dark:text-white font-bold'
                      : 'border-[#E2E7E5] dark:border-slate-700 text-[#687780] dark:text-slate-300'
                  }`}
                >
                  <p className="text-sm font-semibold">{lang.nativeLabel}</p>
                  <p className="text-[11px] opacity-75">{lang.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Alert Preferences</h3>

            <label className="flex items-center justify-between p-4 rounded-2xl bg-white/50 dark:bg-[#07162d]/80 border border-slate-200 dark:border-[#287C78]/25 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Email Notifications</p>
                <p className="text-xs text-slate-500">Receive email updates on complaint resolution</p>
              </div>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="w-5 h-5 accent-[#287C78]"
              />
            </label>

            <label className="flex items-center justify-between p-4 rounded-2xl bg-white/50 dark:bg-[#07162d]/80 border border-slate-200 dark:border-[#287C78]/25 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">In-App Status Alerts</p>
                <p className="text-xs text-slate-500">Show real-time badge notifications in header</p>
              </div>
              <input
                type="checkbox"
                checked={statusAlerts}
                onChange={(e) => setStatusAlerts(e.target.checked)}
                className="w-5 h-5 accent-[#287C78]"
              />
            </label>
          </div>

          <button onClick={handleSave} disabled={saving} className="smart-btn-primary text-sm px-6">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
