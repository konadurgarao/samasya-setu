import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, Home } from 'lucide-react';
import SmartCityBackground from '../components/ui/SmartCityBackground';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen relative flex items-center justify-center p-6">
      <SmartCityBackground />
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel rounded-3xl p-10 max-w-md w-full text-center space-y-4"
      >
        <div className="w-16 h-16 rounded-2xl bg-[#287C78] border border-[#287C78]/25 text-[#287C78] flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8 animate-spin" style={{ animationDuration: '12s' }} />
        </div>
        <h1 className="font-display font-black text-6xl smart-gradient-text">404</h1>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Sector Not Found</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          The requested Samasya Setu route does not exist on the civic grid.
        </p>
        <Link to="/" className="smart-btn-primary text-sm inline-flex mt-2">
          <Home className="w-4 h-4" />
          Return to Welcome Portal
        </Link>
      </motion.div>
    </div>
  );
}
