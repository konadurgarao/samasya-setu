import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, CheckCircle2, Globe2, MapPin, ShieldCheck, Zap } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import SmartCityBackground from '../../components/ui/SmartCityBackground';
import PageTransition from '../../components/ui/PageTransition';

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col relative">
      <SmartCityBackground />
      <PublicNavbar />
      <PageTransition className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-[#287C78]">Smart City Mission</span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-slate-900 dark:text-white">
            About <span className="smart-gradient-text">Samasya Setu</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed">
            Samasya Setu bridges citizens and municipal authorities through real-time geospatial reporting, automated ward routing, and transparent resolution proof.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: MapPin, title: 'Geospatial Precision', desc: 'OpenStreetMap & Leaflet integration allows citizens to pin issues down to exact coordinates and wards.' },
            { icon: Zap, title: 'Rapid SLA Routing', desc: 'Complaints automatically route to the responsible department and ward officer for faster action.' },
            { icon: ShieldCheck, title: 'Verified Accountability', desc: 'Officers attach real resolution proof images and timestamped audit remarks at every milestone.' },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="glass-card glass-card-hover rounded-3xl p-6 space-y-3"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#287C78]/15 text-[#287C78] flex items-center justify-center">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>

        <div className="glass-panel rounded-3xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#287C78] uppercase">
              <Globe2 className="w-4 h-4" /> Citizen-First Governance
            </div>
            <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
              Ready to improve your neighborhood?
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Explore live neighborhood reports or submit an issue in under 60 seconds.
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/map" className="px-5 py-3 rounded-xl border border-[#287C78]/25 text-sm font-semibold text-[#287C78]">
              View Civic Map
            </Link>
            <Link to="/register" className="smart-btn-primary text-sm">
              <CheckCircle2 className="w-4 h-4" /> Join Platform
            </Link>
          </div>
        </div>
      </PageTransition>
      <PublicFooter />
    </div>
  );
}
