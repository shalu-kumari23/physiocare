import { Link } from "react-router-dom";
import { Activity, Mail, MapPin, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white">
                <Activity className="h-4 w-4" />
              </span>
              <span className="text-lg font-bold text-slate-900">
                Physio<span className="text-teal-600">Care</span>
              </span>
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              PhysioCare connects patients with admin-verified physiotherapists
              for structured, transparent, home-visit rehabilitation and
              recovery support.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800">
              <ShieldCheck className="h-4 w-4" />
              Admin-verified physiotherapist credential checks
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/services" className="hover:text-teal-600">
                  Browse Services
                </Link>
              </li>
              <li>
                <Link to="/therapists" className="hover:text-teal-600">
                  Verified Therapists
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-teal-600">
                  About PhysioCare
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-teal-600">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Contact (Placeholder)
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-teal-600" />
                <span>support@physiocare.example</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <span>Demo Operations Hub (Placeholder Address)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} PhysioCare. All rights reserved.</p>
          <p>
            Home-visit physiotherapy marketplace — sample placeholder contact info
            shown for development preview.
          </p>
        </div>
      </div>
    </footer>
  );
}
