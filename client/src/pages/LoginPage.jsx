import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6 animate-fade-up">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/15 text-blue-500 ring-1 ring-blue-500/30">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Member Portal Login</h1>
          <p className="mt-1 text-sm text-slate-400">
            Sign in with your WIGO SOCIETY member or officer account
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-3 text-sm text-blue-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@wigosociety.ph"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign In to Portal'}
          </button>
        </form>

        {/* Quick Demo Credentials */}
        <div className="mt-6 border-t border-slate-800 pt-5">
          <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Quick Demo Accounts
          </div>
          <div className="mt-2.5 grid gap-2">
            <button
              type="button"
              onClick={() => fillDemo('juan.delacruz@wigosociety.ph', 'WigoMember2026!')}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-left text-xs text-slate-300 hover:border-slate-600 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                Member (Juan Dela Cruz • WS-0001)
              </span>
              <span className="text-slate-400">Fill</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('officer@wigosociety.ph', 'WigoOfficer2026!')}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-left text-xs text-slate-300 hover:border-slate-600 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-amber-400" />
                Safety Officer (Clarisse Mendoza)
              </span>
              <span className="text-slate-400">Fill</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('superadmin@wigosociety.ph', 'WigoAdmin2026!')}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-left text-xs text-slate-300 hover:border-slate-600 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-blue-400" />
                Super Admin (Marco Villanueva)
              </span>
              <span className="text-slate-400">Fill</span>
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          New Toyota Wigo owner?{' '}
          <Link to="/register" className="font-semibold text-blue-400 hover:text-blue-300">
            Register for membership
          </Link>
        </p>
      </div>
    </div>
  );
}

