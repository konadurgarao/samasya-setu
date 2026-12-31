import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SmartCityBackground from '../../components/ui/SmartCityBackground';
import PageTransition from '../../components/ui/PageTransition';
import { useAuth } from '../../context/AuthContext';

const FAQS = [
  {
    q: 'How do I report a civic issue on Samasya Setu?',
    a: 'Sign in to your Citizen Account, click "Report Issue", choose the category, describe the problem, drop a pin on the interactive map (or use GPS), attach optional photos, and submit to receive your official Complaint ID.',
  },
  {
    q: 'How does Email OTP verification work?',
    a: 'During registration or password reset, Samasya Setu generates a time-limited 6-digit verification code and dispatches it via email. Enter all 6 digits on the OTP verification screen within 10 minutes to activate your account.',
  },
  {
    q: 'What do the different marker colors on the Civic Map mean?',
    a: 'Red = Pending, Orange = Under Review, Blue = In Progress, Green = Resolved, and Grey = Rejected. Click any marker to view the complaint summary and timeline.',
  },
  {
    q: 'Is my personal contact information visible on public maps?',
    a: 'Never. Public maps only display the complaint ID, title, category, status, ward, and pinned location. Your email and phone number remain strictly private to authorized municipal officers.',
  },
  {
    q: 'Can I track a complaint without logging in?',
    a: 'Yes! Visit the "Track Issue" page and enter your Complaint ID (e.g. SS-2026-0001) to view the real-time progress timeline and official resolution proof.',
  },
];

export default function HelpSupportPage() {
  const { isAuthenticated } = useAuth();
  const [openIdx, setOpenIdx] = useState(0);

  const content = (
    <PageTransition className="max-w-4xl mx-auto space-y-6 py-4">
      <div className="glass-panel rounded-3xl p-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#287C78]/15 text-[#287C78] flex items-center justify-center mx-auto mb-3">
          <HelpCircle className="w-7 h-7" />
        </div>
        <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white">Help & Support Center</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          Everything you need to know about reporting, tracking, and resolving community issues.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="glass-card rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                className="w-full px-6 py-4 flex items-center justify-between text-left gap-4"
              >
                <span className="font-display font-semibold text-sm sm:text-base text-slate-900 dark:text-white">
                  {item.q}
                </span>
                <ChevronDown className={`w-5 h-5 text-[#287C78] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-6 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                  >
                    {item.a}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </PageTransition>
  );

  if (isAuthenticated) {
    return (
      <DashboardLayout title="Help & Support" subtitle="Frequently asked questions & civic guidelines">
        {content}
      </DashboardLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative">
      <SmartCityBackground />
      <PublicNavbar />
      <div className="flex-1 px-4 py-10">{content}</div>
      <PublicFooter />
    </div>
  );
}
