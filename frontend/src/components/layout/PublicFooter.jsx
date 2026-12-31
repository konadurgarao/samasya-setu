import { Link } from 'react-router-dom';
import { Building2, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer className="border-t border-[#E2E7E5] dark:border-slate-800 bg-white dark:bg-[#13263A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#17324D] dark:bg-[#287C78] flex items-center justify-center">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-lg tracking-tight text-[#17324D] dark:text-white">
                SAMASYASETU
              </span>
            </div>
            <p className="text-sm text-[#687780] dark:text-slate-400 leading-relaxed">
              Connecting Citizens with Authorities. Making Communities Smarter, Safer and Better.
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-xs uppercase tracking-wider text-[#17324D] dark:text-slate-200 mb-3">
              Civic Services
            </h4>
            <ul className="space-y-2 text-sm text-[#687780] dark:text-slate-400">
              <li><Link to="/map" className="hover:text-[#287C78] transition">Interactive Civic Map</Link></li>
              <li><Link to="/report" className="hover:text-[#287C78] transition">Report an Issue</Link></li>
              <li><Link to="/track" className="hover:text-[#287C78] transition">Track Complaint ID</Link></li>
              <li><Link to="/register" className="hover:text-[#287C78] transition">Citizen Registration</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-xs uppercase tracking-wider text-[#17324D] dark:text-slate-200 mb-3">
              Platform & Governance
            </h4>
            <ul className="space-y-2 text-sm text-[#687780] dark:text-slate-400">
              <li><Link to="/about" className="hover:text-[#287C78] transition">About SamasyaSetu</Link></li>
              <li><Link to="/help" className="hover:text-[#287C78] transition">Help & FAQ</Link></li>
              <li><Link to="/contact" className="hover:text-[#287C78] transition">Contact Civic Desk</Link></li>
              <li>
                <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-[#287C78] font-medium hover:underline">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Administrator Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-xs uppercase tracking-wider text-[#17324D] dark:text-slate-200 mb-3">
              Civic Helpdesk
            </h4>
            <ul className="space-y-2.5 text-sm text-[#687780] dark:text-slate-400">
              <li className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#287C78] shrink-0" /> Municipal Civic Center, Central Ward</li>
              <li className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#287C78] shrink-0" /> 1800-11-2026 (24x7 Helpline)</li>
              <li className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#287C78] shrink-0" /> <span className="break-all">support@samasyasetu.gov.in</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E2E7E5] dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#687780] dark:text-slate-400">
          <p>© {new Date().getFullYear()} SamasyaSetu — Smart Community Issue Resolution Platform.</p>
          <p>Transparent Municipal Governance & Public Service Accountability.</p>
        </div>
      </div>
    </footer>
  );
}
