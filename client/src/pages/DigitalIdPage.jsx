import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, ShieldCheck, Download, Settings } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import Logo from '../components/Logo.jsx';

export default function DigitalIdPage() {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/members/me/card')
      .then((data) => setMember(data.member))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadSticker = () => {
    if (!member) return;
    const canvas = document.createElement('canvas');
    canvas.width = 840;
    canvas.height = 380;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

    ctx.fillStyle = '#60a5fa';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('OFFICIAL MEMBER', 54, 86);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px Inter, sans-serif';
    ctx.fillText('WIGO SOCIETY', 54, 142);

    ctx.fillStyle = '#3b82f6';
    ctx.font = 'bold 64px Inter, sans-serif';
    ctx.fillText(member.controlNumber, 54, 232);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px Inter, sans-serif';
    ctx.fillText(member.fullName, 54, 286);
    ctx.font = '20px Inter, sans-serif';
    ctx.fillText(
      `${member.vehicle?.year || ''} ${member.vehicle?.make || ''} ${member.vehicle?.model || ''} • ${member.vehicle?.plateNumber || ''}`,
      54,
      322
    );

    const finalize = () => {
      const link = document.createElement('a');
      link.download = `WIGO-SOCIETY-${member.controlNumber}-Sticker.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    const qrSource = member.qrDataUrl;
    if (qrSource) {
      const qrImg = new Image();
      qrImg.onload = () => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(560, 65, 226, 226);
        ctx.drawImage(qrImg, 570, 75, 206, 206);
        finalize();
      };
      qrImg.src = qrSource;
    } else {
      finalize();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-8">
          <h2 className="font-display text-xl font-bold text-white">No Linked Digital ID</h2>
          <p className="mt-2 text-sm text-slate-400">
            {error || 'This administrator account is not linked to a member Control Number.'}
          </p>
        </div>
      </div>
    );
  }

  const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(member.controlNumber)}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold tracking-wider text-blue-500 uppercase">
            Official Credential
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Digital Member ID & Sticker Badge
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleDownloadSticker}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Download Sticker PNG
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-blue-500/50 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print ID / Sticker
          </button>
          <Link
            to="/settings"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-blue-500/50"
          >
            <Settings className="h-4 w-4" />
            Edit in Settings
          </Link>
        </div>
      </div>

      {/* Cards Row */}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Digital Membership Card */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-700/80 bg-gradient-to-br from-[#0d162b] via-[#060b17] to-black p-7 shadow-2xl">
          <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-blue-600/15 blur-2xl" />
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <div className="text-[10px] font-bold tracking-[0.26em] text-blue-500 uppercase">
                Official Member ID
              </div>
              <Logo className="mt-1 -ml-1" />
            </div>
            <StatusBadge status={member.status} />
          </div>

          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
            {member.profilePicture ? (
              <img
                src={member.profilePicture}
                alt={member.fullName}
                className="h-24 w-24 rounded-2xl object-cover ring-2 ring-blue-500/40"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-slate-800 font-display text-3xl font-bold text-blue-400">
                {member.fullName?.charAt(0)}
              </div>
            )}

            <div className="grid flex-1 grid-cols-2 gap-3 text-sm">
              <div className="col-span-2">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Member Name</div>
                <div className="font-display text-lg font-bold text-white">{member.fullName}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase">
                  Control Number
                </div>
                <div className="font-display text-base font-bold text-blue-400">
                  {member.controlNumber}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Plate No.</div>
                <div className="font-semibold text-slate-200">
                  {member.vehicle?.plateNumber || '—'}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Vehicle</div>
                <div className="text-slate-200">
                  {member.vehicle?.make} {member.vehicle?.model} • {member.vehicle?.year}{' '}
                  {member.vehicle?.variant} ({member.vehicle?.color})
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-2xl border border-slate-800 bg-white/5 p-4">
            <div>
              <div className="text-xs font-semibold text-white">QR Verification Link</div>
              <div className="mt-1 break-all text-[11px] text-slate-400">{verifyUrl}</div>
            </div>
            <div className="shrink-0 rounded-xl bg-white p-2">
              <QRCodeSVG value={verifyUrl} size={76} level="M" />
            </div>
          </div>
        </div>

        {/* Physical Windshield Sticker Badge Preview */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-slate-950 p-7">
          <div>
            <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Matching Physical Sticker Badge
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Your physical windshield sticker carries the exact same Control Number and QR link.
            </p>
          </div>

          <div className="my-6 mx-auto flex w-full max-w-sm flex-col items-center justify-between gap-4 rounded-2xl border-2 border-blue-600 bg-black p-5 shadow-xl sm:flex-row">
            <div>
              <div className="text-[10px] font-bold tracking-[0.25em] text-blue-500 uppercase">
                Official Member
              </div>
              <Logo className="mt-0.5 -ml-1" />
              <div className="mt-1 font-display text-2xl font-bold tracking-widest text-blue-500">
                {member.controlNumber}
              </div>
              <div className="mt-1 text-[10px] text-slate-400">
                {member.vehicle?.chapter || 'Philippines'}
              </div>
            </div>
            <div className="rounded-xl bg-white p-2">
              <QRCodeSVG value={verifyUrl} size={88} level="M" />
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Sticker Status:{' '}
            <strong className="text-white">
              {member.stickerIssued ? 'Issued & Synchronized' : 'Queued for Issuance'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
