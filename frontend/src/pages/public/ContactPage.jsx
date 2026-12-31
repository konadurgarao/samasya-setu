import { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import SmartCityBackground from '../../components/ui/SmartCityBackground';
import PageTransition from '../../components/ui/PageTransition';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/public/contact', form);
      toast.success(data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to send message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      <SmartCityBackground />
      <PublicNavbar />
      <PageTransition className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-2 space-y-5">
          <span className="text-xs font-bold uppercase tracking-widest text-[#287C78]">Civic Desk</span>
          <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white">Contact Samasya Setu</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Reach out to the Smart City Command Center for technical assistance, municipal partnerships, or urgent civic inquiries.
          </p>

          <div className="glass-card rounded-2xl p-5 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#287C78] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Command Center</p>
                <p className="text-xs text-slate-500">Smart Civic Tower, Central Ward, Pune 411005</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#287C78] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">24x7 Toll-Free Helpline</p>
                <p className="text-xs text-slate-500">1800-11-2026</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#287C78] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Official Support Email</p>
                <p className="text-xs text-slate-500">support@samasyasetu.gov.in</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-3 glass-panel rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Send a Message</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required placeholder="Your Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="smart-input" />
            <input required type="email" placeholder="Your Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="smart-input" />
          </div>
          <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="smart-input" />
          <textarea required rows={5} placeholder="Your message..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="smart-input" />
          <button type="submit" disabled={loading} className="smart-btn-primary text-sm px-7">
            <Send className="w-4 h-4" />
            {loading ? 'Dispatching...' : 'Send Message'}
          </button>
        </form>
      </PageTransition>
      <PublicFooter />
    </div>
  );
}
