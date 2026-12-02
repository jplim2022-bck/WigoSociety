import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, QrCode, Search, ShieldCheck, Car } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function VerifyPage() {
  const { controlNumber } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(controlNumber || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!controlNumber) {
      setResult(null);
      setError('');
      return;
    }

    setQuery(controlNumber);
    setLoading(true);
    setError('');
    apiRequest(`/api/public/verify/${encodeURIComponent(controlNumber)}`)
      .then((data) => setResult(data))
      .catch((err) => {
        setResult(null);
        setError(err.message || 'Member record not found');
      })
      .finally(() => setLoading(false));
  }, [controlNumber]);

  const handleSearch = (e) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (cleaned) {
      navigate(`/verify/${encodeURIComponent(cleaned)}`);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 animate-fade-up">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/15 text-blue-500 ring-1 ring-blue-500/30">
          <QrCode className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold text-white">
          Official Member Verification
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Scan a WIGO SOCIETY sticker QR code or enter a Control Number to verify membership status.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="mt-8 flex flex-col gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-2 sm:flex-row"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter Control Number (e.g. WS-0001)"
          className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white uppercase placeholder-slate-400 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 cursor-pointer"
        >
          <Search className="h-4 w-4" />
          Verify
        </button>
      </form>

      {loading && (
        <div className="mt-10 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        </div>
      )}

      {!loading && error && (
        <div className="mt-8 rounded-2xl border border-blue-500/40 bg-slate-900/80 p-8 text-center">
          <XCircle className="mx-auto h-12 w-12 text-blue-500" />
          <h2 className="mt-3 font-display text-xl font-bold text-white">
            Unverified Control Number
          </h2>
          <p className="mt-2 text-sm text-slate-400">{error}</p>
        </div>
      )}

      {!loading && result && (
        <div
          className={`mt-8 rounded-2xl border p-8 shadow-2xl ${
            result.valid
              ? 'border-emerald-500/40 bg-slate-900/90'
              : 'border-blue-500/40 bg-slate-900/90'
          }`}
        >
          <div className="flex flex-col items-center gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:justify-between">
            <div className="flex items-center gap-3">
              {result.valid ? (
                <CheckCircle2 className="h-10 w-10 text-emerald-400" />
              ) : (
                <XCircle className="h-10 w-10 text-blue-400" />
              )}
              <div>
                <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  WIGO SOCIETY Verification
                </div>
                <div className="font-display text-xl font-bold text-white">
                  {result.valid ? 'VALID OFFICIAL MEMBER' : 'MEMBERSHIP NOT ACTIVE'}
                </div>
              </div>
            </div>
            <StatusBadge status={result.member.status} />
          </div>

          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
            {result.member.profilePicture ? (
              <img
                src={result.member.profilePicture}
                alt={result.member.fullName}
                className="h-24 w-24 rounded-2xl object-cover ring-2 ring-slate-700"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-slate-800 font-display text-2xl font-bold text-blue-400">
                {result.member.fullName?.charAt(0)}
              </div>
            )}

            <div className="grid flex-1 grid-cols-1 gap-4 text-center sm:grid-cols-2 sm:text-left">
              <div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase">Member Name</div>
                <div className="mt-0.5 text-base font-bold text-white">
                  {result.member.fullName}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase">
                  Control Number
                </div>
                <div className="mt-0.5 font-display text-lg font-bold text-blue-400">
                  {result.member.controlNumber}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] font-semibold text-slate-400 uppercase">
                  Registered Vehicle
                </div>
                <div className="mt-0.5 inline-flex items-center gap-2 text-sm font-medium text-slate-200">
                  <Car className="h-4 w-4 text-blue-500" />
                  {result.member.vehicle} • {result.member.vehicleColor}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            Private home addresses and emergency contact information are protected and hidden on
            public verification pages.
          </div>
        </div>
      )}
    </div>
  );
}

