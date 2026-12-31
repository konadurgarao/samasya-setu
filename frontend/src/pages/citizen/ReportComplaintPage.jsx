import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  CheckCircle2,
  Construction,
  Droplets,
  FileCheck2,
  GraduationCap,
  HelpCircle,
  ImagePlus,
  Layers,
  MapPin,
  Receipt,
  Scale,
  ShieldAlert,
  Sparkles,
  Store,
  Trash2,
  TrafficCone,
  Trees,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageTransition from '../../components/ui/PageTransition';
import LocationPickerMap from '../../components/map/LocationPickerMap';
import api from '../../utils/api';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES } from '../../utils/constants';
import { useToast } from '../../context/ToastContext';

const ICON_MAP = {
  Construction,
  Droplets,
  Zap,
  Trash2,
  Waves,
  ShieldAlert,
  Trees,
  TrafficCone,
  GraduationCap,
  Bus,
  Sparkles,
  Scale,
  Store,
  Receipt,
  HelpCircle,
  Layers,
};

const STEPS = ['Category', 'Issue Details', 'Map Location', 'Evidence Photos', 'Review & Submit'];

export default function ReportComplaintPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const prefill = location.state?.prefillLocation;

  const [step, setStep] = useState(0);
  const [wards, setWards] = useState([]);
  const [form, setForm] = useState({
    category: '',
    title: '',
    description: '',
    priority: 'Medium',
    lat: prefill?.lat ?? null,
    lng: prefill?.lng ?? null,
    address: prefill?.address ?? '',
    landmark: '',
    ward: '',
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState(null);

  useEffect(() => {
    api
      .get('/wards')
      .then((res) => setWards(res.data?.wards || []))
      .catch(() => {});
  }, []);

  const handleFilesChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const merged = [...files, ...selected].slice(0, 5);
    setFiles(merged);
    setPreviews(merged.map((f) => URL.createObjectURL(f)));
  };

  const removeFile = (index) => {
    const nextFiles = files.filter((_, i) => i !== index);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const validateStep = (s) => {
    const nextErr = {};
    if (s === 0 && !form.category) nextErr.category = 'Please choose a complaint category.';
    if (s === 1) {
      if (form.title.trim().length < 5) nextErr.title = 'Title must be at least 5 characters.';
      if (form.description.trim().length < 10) nextErr.description = 'Please describe the issue in at least 10 characters.';
    }
    if (s === 2) {
      if (form.lat == null || form.lng == null) {
        nextErr.location = 'Please click on the map (or use GPS) to pin the exact location.';
      }
    }
    setErrors(nextErr);
    return Object.keys(nextErr).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('category', form.category);
      fd.append('title', form.title.trim());
      fd.append('description', form.description.trim());
      fd.append('priority', form.priority);
      fd.append('latitude', form.lat);
      fd.append('longitude', form.lng);
      fd.append('address', form.address);
      fd.append('landmark', form.landmark);
      if (form.ward) fd.append('ward', form.ward);
      files.forEach((f) => fd.append('images', f));

      const { data } = await api.post('/complaints', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setCreatedComplaint(data.complaint);
      toast.success(`Registered ${data.complaint.complaintId}!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdComplaint) {
    return (
      <DashboardLayout title="Complaint Submitted" subtitle="Official tracking ID generated">
        <PageTransition>
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="max-w-xl mx-auto glass-panel rounded-3xl p-8 text-center shadow-2xl mt-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              className="w-20 h-20 rounded-3xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center mx-auto mb-5"
            >
              <CheckCircle2 className="w-10 h-10" />
            </motion.div>
            <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
              Complaint Registered Successfully!
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              Your issue has been routed to the municipal authority and pinned on the live civic map.
            </p>
            <div className="my-6 p-4 rounded-2xl bg-[#287C78] border border-[#287C78]/25">
              <span className="text-xs uppercase tracking-widest text-slate-400 block">Complaint Tracking ID</span>
              <span className="font-mono font-extrabold text-3xl text-[#287C78] tracking-wider mt-1 block">
                {createdComplaint.complaintId}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => navigate(`/track/${createdComplaint.complaintId}`)}
                className="smart-btn-primary text-sm"
              >
                Track Progress <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                to="/map"
                className="px-5 py-2.5 rounded-xl border border-[#287C78]/25 text-sm font-semibold text-[#287C78] hover:bg-[#287C78]/25"
              >
                View on Civic Map
              </Link>
            </div>
          </motion.div>
        </PageTransition>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Report Civic Issue" subtitle="5-step geo-tagged complaint submission wizard">
      <PageTransition className="max-w-4xl mx-auto space-y-6">
        {/* Progress Stepper */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
            {STEPS.map((label, idx) => {
              const active = idx === step;
              const completed = idx < step;
              return (
                <div key={label} className="flex items-center gap-2 shrink-0">
                  <div
                    className={`w-8 h-8 rounded-xl text-xs font-bold flex items-center justify-center transition ${
                      completed
                        ? 'bg-emerald-500 text-white'
                        : active
                        ? 'bg-[#17324D] dark:bg-[#287C78] text-white shadow-card'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {completed ? '✓' : idx + 1}
                  </div>
                  <span className={`text-xs font-semibold ${active ? 'text-[#287C78]' : 'text-slate-500 dark:text-slate-400'}`}>
                    {label}
                  </span>
                  {idx < STEPS.length - 1 && <div className="hidden sm:block w-6 h-0.5 bg-slate-200 dark:bg-slate-800 mx-1" />}
                </div>
              );
            })}
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 mt-4 overflow-hidden">
            <motion.div
              animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              className="h-full bg-[#17324D] dark:bg-[#287C78]"
            />
          </div>
        </div>

        {/* Step Card */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="s0"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
              >
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  Step 1: Select Complaint Category
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
                  Choose the municipal category that best describes the issue.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {COMPLAINT_CATEGORIES.map((cat) => {
                    const Icon = ICON_MAP[cat.icon] || Layers;
                    const selected = form.category === cat.id;
                    return (
                      <motion.button
                        key={cat.id}
                        type="button"
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setForm({ ...form, category: cat.id });
                          setErrors({});
                        }}
                        className={`text-left p-4 rounded-2xl border transition-all ${
                          selected
                            ? 'bg-[#287C78] border-[#287C78] shadow-card'
                            : 'bg-white/60 dark:bg-[#07162d]/70 border-slate-200 dark:border-[#287C78]/25 hover:border-[#287C78]/25'
                        }`}
                      >
                        <div
                          style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                          className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <p className="font-display font-bold text-sm text-slate-900 dark:text-white">{cat.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">{cat.desc}</p>
                      </motion.button>
                    );
                  })}
                </div>
                {errors.category && <p className="text-xs text-rose-500 mt-3 font-medium">{errors.category}</p>}
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="s1"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-4"
              >
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  Step 2: Describe the Problem
                </h2>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                    Complaint Title
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Broken streetlight near Central Bus Stop"
                    className="smart-input"
                  />
                  {errors.title && <p className="text-xs text-rose-500 mt-1">{errors.title}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                    Detailed Description
                  </label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Provide details on severity, duration, and impact on commuters or residents..."
                    className="smart-input"
                  />
                  {errors.description && <p className="text-xs text-rose-500 mt-1">{errors.description}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                    Urgency / Priority Level
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {COMPLAINT_PRIORITIES.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setForm({ ...form, priority: p })}
                        className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                          form.priority === p
                            ? 'bg-[#287C78] text-white border-[#287C78] shadow-card'
                            : 'border-slate-300 dark:border-[#287C78]/25 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="s2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-4"
              >
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  Step 3: Pin Location on Smart Map
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Grant location permission or click anywhere on the map to select exact coordinates.
                </p>

                <LocationPickerMap
                  lat={form.lat}
                  lng={form.lng}
                  onLocationSelect={({ lat, lng, address }) => {
                    setForm((prev) => ({ ...prev, lat, lng, address: address || prev.address }));
                    setErrors({});
                  }}
                />
                {errors.location && <p className="text-xs text-rose-500 font-medium">{errors.location}</p>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                      Detected / Street Address
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Street, Area, City"
                      className="smart-input"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-1.5">
                      Landmark / Ward (Auto-detected if blank)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={form.landmark}
                        onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                        placeholder="Near landmark"
                        className="smart-input"
                      />
                      <select
                        value={form.ward}
                        onChange={(e) => setForm({ ...form, ward: e.target.value })}
                        className="smart-input"
                      >
                        <option value="">Auto Ward</option>
                        {wards.map((w) => (
                          <option key={w._id} value={w._id}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="s3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-4"
              >
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                  Step 4: Upload Supporting Evidence
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Attach up to 5 photos showing the issue clearly (optional, helps faster resolution).
                </p>

                <label className="flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-[#287C78]/25 bg-[#287C78] hover:bg-[#287C78] cursor-pointer transition">
                  <ImagePlus className="w-10 h-10 text-[#287C78] mb-2" />
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Click to select photos ({files.length}/5)
                  </span>
                  <span className="text-xs text-slate-400 mt-1">JPG, PNG, WEBP up to 8MB each</span>
                  <input type="file" multiple accept="image/*" onChange={handleFilesChange} className="hidden" />
                </label>

                {previews.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {previews.map((src, idx) => (
                      <div key={src} className="relative rounded-xl overflow-hidden border border-[#287C78]/25 aspect-square group">
                        <img src={src} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-950/75 text-white hover:bg-rose-600 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="s4"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <FileCheck2 className="w-6 h-6 text-[#287C78]" />
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                    Step 5: Review & Submit Complaint
                  </h2>
                </div>

                <div className="p-5 rounded-2xl bg-white/60 dark:bg-[#07162d]/80 border border-slate-200 dark:border-[#287C78]/25 space-y-3 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-xs text-slate-400 block">Category</span>
                      <span className="font-semibold text-[#287C78]">{form.category}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Priority</span>
                      <span className="font-semibold">{form.priority}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block">Title</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{form.title}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block">Description</span>
                    <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed mt-0.5">{form.description}</p>
                  </div>
                  <div className="flex items-start gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <MapPin className="w-4 h-4 text-[#287C78] shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{form.address || 'Pinned coordinates'}</p>
                      <p className="font-mono text-slate-400">
                        Lat: {Number(form.lat).toFixed(5)} | Lng: {Number(form.lng).toFixed(5)}
                      </p>
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block">Attached Images</span>
                    <span className="text-xs font-medium">{files.length} photo(s) ready to upload</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Footer */}
          <div className="flex items-center justify-between mt-8 pt-5 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => s - 1)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            {step < 4 ? (
              <button type="button" onClick={handleNext} className="smart-btn-primary text-sm">
                Next Step <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" disabled={submitting} onClick={handleSubmit} className="smart-btn-primary text-sm px-7">
                {submitting ? 'Submitting to Civic Grid...' : 'Submit Official Complaint'}
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
}
