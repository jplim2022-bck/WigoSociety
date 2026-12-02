import { useEffect, useState } from 'react';
import { Save, CheckCircle2, Camera, Car, KeyRound, Settings } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

export default function SettingsPage() {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirmSave, setConfirmSave] = useState(false);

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

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [confirmPw, setConfirmPw] = useState(false);

  useEffect(() => {
    apiRequest('/api/members/me/card')
      .then((data) => {
        setMember(data.member);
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
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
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
      setMessage('Your profile photo, car photo, and emergency info have been updated.');
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 text-blue-400 ring-1 ring-blue-500/30">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs font-semibold tracking-wider text-blue-400 uppercase">
            Account Preferences
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Account Settings</h1>
        </div>
      </div>

      {/* Profile & Emergency Form */}
      {member ? (
        <form
          onSubmit={handleSaveProfile}
          className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8"
        >
          <h2 className="font-display text-xl font-bold text-white">
            Update My Profile & Emergency Information
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Manage your profile photo, Toyota Wigo photo, contact info, and emergency details.
          </p>

          {message && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {message}
            </div>
          )}
          {error && (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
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
              <label className="text-xs font-medium text-slate-300">Address / City</label>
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
      ) : (
        <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
          This admin account is not linked to a member profile record.
        </div>
      )}

      {/* Change Password Form */}
      <form
        onSubmit={handleChangePassword}
        className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-blue-400" />
          <h2 className="font-display text-xl font-bold text-white">Change Password</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">Update your login password anytime.</p>

        {pwMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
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
            <PasswordInput
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              wrapperClassName="mt-1"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-300">New Password (min 8 chars)</label>
            <PasswordInput
              required
              minLength={8}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              wrapperClassName="mt-1"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-300">Confirm New Password</label>
            <PasswordInput
              required
              minLength={8}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              wrapperClassName="mt-1"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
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

