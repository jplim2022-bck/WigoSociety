import Navbar from './Navbar.jsx';
import Logo from './Logo.jsx';
import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#050811] bg-carbon-grid text-slate-100">
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="no-print border-t border-slate-800/80 bg-[#040710] py-8 text-sm text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Logo />
            <p className="mt-1 text-xs text-slate-400">
              Official Toyota Wigo Owners & Enthusiasts Club • Digital Membership & Safety Portal
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <ShieldCheck className="h-4 w-4 text-blue-500" />
              RA 10173 Data Privacy Compliant
            </span>
            <Link to="/verify" className="text-slate-300 hover:text-white transition">
              Verify Sticker QR
            </Link>
            <Link to="/events" className="text-slate-300 hover:text-white transition">
              Club Events
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

