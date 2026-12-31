import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageSquareHeart, Send, Star } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';

export default function FeedbackPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [myComplaints, setMyComplaints] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [form, setForm] = useState({
    complaint: searchParams.get('complaint') || '',
    rating: 5,
    category: 'Resolution Quality',
    comment: '',
  });
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      const [cRes, fRes] = await Promise.all([api.get('/complaints/my?limit=50'), api.get('/feedback/my')]);
      setMyComplaints(cRes.data?.complaints || []);
      setFeedbacks(fRes.data?.feedbacks || []);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.comment.trim()) {
      toast.error('Please write your feedback comment.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/feedback', form);
      toast.success('Thank you! Your civic feedback has been recorded.');
      setForm({ complaint: '', rating: 5, category: 'Resolution Quality', comment: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Citizen Feedback" subtitle="Rate municipal resolution quality & platform experience">
      <PageTransition className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <MessageSquareHeart className="w-6 h-6 text-[#287C78]" />
            <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Share Your Feedback</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                Rating
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((num) => (
                  <motion.button
                    key={num}
                    type="button"
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setForm({ ...form, rating: num })}
                    className="p-1.5"
                  >
                    <Star
                      className={`w-7 h-7 transition ${
                        num <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                Feedback Topic
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="smart-input"
              >
                <option>Resolution Quality</option>
                <option>Response Speed</option>
                <option>Platform Experience</option>
                <option>Map & Tracking</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                Related Complaint (Optional)
              </label>
              <select
                value={form.complaint}
                onChange={(e) => setForm({ ...form, complaint: e.target.value })}
                className="smart-input"
              >
                <option value="">General Platform Feedback</option>
                {myComplaints.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.complaintId} — {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                Your Comments
              </label>
              <textarea
                rows={4}
                required
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
                placeholder="Tell us how the resolution crew or platform performed..."
                className="smart-input"
              />
            </div>

            <button type="submit" disabled={loading} className="smart-btn-primary w-full py-3 text-sm">
              <Send className="w-4 h-4" />
              {loading ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
          <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">Your Submitted Feedback</h3>
          {feedbacks.length === 0 ? (
            <p className="text-xs text-slate-500 py-10 text-center">No feedback submitted yet.</p>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto">
              {feedbacks.map((f) => (
                <div
                  key={f._id}
                  className="p-4 rounded-2xl bg-white/60 dark:bg-[#07162d]/80 border border-slate-200 dark:border-[#287C78]/25 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#287C78]">{f.category}</span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: f.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200">{f.comment}</p>
                  {f.complaint && (
                    <p className="text-[11px] font-mono text-slate-400">
                      Ref: {f.complaint.complaintId} — {f.complaint.title}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
