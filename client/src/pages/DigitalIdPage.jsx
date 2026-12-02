import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Save, ShieldCheck, CheckCircle2, Camera, Car, Download, KeyRound } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Logo from '../components/Logo.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function DigitalIdPage() {
  const { user, isAdminOrOfficer } = useAuth();
  const [member, setMember] = useState(null);
  const [emergency, setEmergency] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirmSave, setConfirmSave] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [confirmPw, setConfirmPw] = useState(false);

  const [form, setForm] = useState({
    phone: '',
    homeAddress: '',
    profilePicture: '',
    vehicleImage: '',
    contactPerson: '',
    relationship: '',
    contactNumber: '',
    bloodType: '',
    notes: '',
  });

  useEffect(() => {
    apiRequest('/api/members/me/card')
      .then((data) => {
        setMember(data.member);
        setEmergency(data.emergency);
        setForm({
          phone: data.member?.phone || '',
          homeAddress: data.member?.homeAddress || '',
          profilePicture: data.member?.profilePicture || '',
          vehicleImage: data.member?.vehicle?.image || '',
          contactPerson: data.emergency?.contactPerson || '',
          relationship: data.emergency?.relationship || '',
          contactNumber: data.emergency?.contactNumber || '',
          bloodType: data.emergency?.bloodType || '',
          notes: data.emergency?.notes || '',
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const compressImage = (file, maxWidth, onDone) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        onDone(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleProfileImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImage(file, 400, (compressed) =>
      setForm((prev) => ({ ...prev, profilePicture: compressed }))
    );
  };

  const handleCarImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    compressImage(file, 900, (compressed) =>
      setForm((prev) => ({ ...prev, vehicleImage: compressed }))
    );
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setConfirmSave(true);
  };

  const executeSaveProfile = async () => {
    setConfirmSave(false);
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const data = await apiRequest('/api/members/me', {
        method: 'PUT',
        body: {
          phone: form.phone,
          homeAddress: form.homeAddress,
          profilePicture: form.profilePicture,
          vehicle: {
            image: form.vehicleImage,
          },
          emergency: {
            contactPerson: form.contactPerson,
            relationship: form.relationship,
            contactNumber: form.contactNumber,
            bloodType: form.bloodType,
            notes: form.notes,
          },
        },
      });
      setMember(data.member);
      setEmergency(data.emergency);
      setMessage('Your profile photo, car photo, and emergency info have been updated.');
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadSticker = () => {
    if (!member) return;
    const canvas = document.createElement('canvas');
    canvas.width = 840;
    canvas.height = 380;
    const ctx = canvas.getContext('2d');

    // Black rounded background + blue border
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

  const handleChangePassword = (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('New passwords do not match.');
      return;
    }
    setConfirmPw(true);
  };

  const executeChangePassword = async () => {
    setConfirmPw(false);
    setPwSaving(true);
    try {
      const res = await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: {
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        },
      });
      setPwMsg(res.message);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwErr(err.message || 'Failed to update password');
    } finally {
      setPwSaving(false);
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

      {/* Self-service Profile & Emergency Contact Update (Members, Officers, Admins with linked ID) */}
      {member && (
        <form
          onSubmit={handleSaveProfile}
          className="no-print mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8"
        >
          <h2 className="font-display text-xl font-bold text-white">
            Update My Profile & Emergency Information
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Manage your profile photo, Toyota Wigo photo, contact info, and emergency details.
          </p>

          {message && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              {message}
            </div>
          )}
          {error && (
            <div className="mt-4 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-blue-300">
              {error}
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {/* Profile Picture Upload */}
            <div className="sm:col-span-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  {form.profilePicture ? (
                    <img
                      src={form.profilePicture}
                      alt={member.fullName}
                      className="h-16 w-16 rounded-2xl object-cover ring-1 ring-slate-700"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 font-display text-xl font-bold text-blue-400">
                      {member.fullName?.charAt(0)}
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">My Profile Picture</div>
                    <div className="text-xs text-slate-400">
                      Shown on your Digital Member ID and Members page
                    </div>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-600/15 px-4 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 cursor-pointer">
                  <Camera className="h-4 w-4" />
                  {form.profilePicture ? 'Change Profile Photo' : 'Upload Profile Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProfileImageChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Car Photo Upload */}
            <div className="sm:col-span-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  {form.vehicleImage ? (
                    <img
                      src={form.vehicleImage}
                      alt="My Toyota Wigo"
                      className="h-20 w-32 rounded-xl object-cover ring-1 ring-slate-700"
                    />
                  ) : (
                    <div className="flex h-20 w-32 items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900 text-slate-400">
                      <Car className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">My Toyota Wigo Photo</div>
                    <div className="text-xs text-slate-400">
                      Upload 1 photo of your car (visible in the Members page)
                    </div>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-600/15 px-4 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 cursor-pointer">
                  <Camera className="h-4 w-4" />
                  {form.vehicleImage ? 'Change Car Photo' : 'Upload Car Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCarImageChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300">Mobile Number</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Home Address</label>
              <input
                type="text"
                required
                value={form.homeAddress}
                onChange={(e) => setForm({ ...form, homeAddress: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Emergency Contact Person</label>
              <input
                type="text"
                required
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Relationship</label>
              <input
                type="text"
                required
                value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Emergency Contact Number</label>
              <input
                type="text"
                required
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Blood Type</label>
              <input
                type="text"
                value={form.bloodType}
                onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-300">Additional Emergency Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Change Password Form */}
      <form
        onSubmit={handleChangePassword}
        className="no-print mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-blue-400" />
          <h2 className="font-display text-xl font-bold text-white">Change Password</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Update your login password anytime.
        </p>

        {pwMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {pwMsg}
          </div>
        )}
        {pwErr && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {pwErr}
          </div>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-xs font-medium text-slate-300">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-300">New Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-300">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pwSaving}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-600/20 px-5 py-2.5 text-sm font-semibold text-blue-300 hover:bg-blue-600/30 disabled:opacity-60 cursor-pointer"
        >
          <KeyRound className="h-4 w-4" />
          {pwSaving ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      <ConfirmDialog
        open={confirmSave}
        title="Save Changes?"
        message="Do you want to save the changes to your profile and emergency information?"
        onConfirm={executeSaveProfile}
        onCancel={() => setConfirmSave(false)}
      />

      <ConfirmDialog
        open={confirmPw}
        title="Change Password?"
        message="Do you want to update your account password?"
        onConfirm={executeChangePassword}
        onCancel={() => setConfirmPw(false)}
      />
    </div>
  );
}

