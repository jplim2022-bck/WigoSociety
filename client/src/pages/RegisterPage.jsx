import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, ShieldCheck, UserPlus, Clock, Camera } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

export default function RegisterPage() {
  const { register } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    cityProvince: '',
    profilePicture: '',
    variant: '1.0 G CVT',
    year: '2024',
    color: 'Red Mica Metallic',
    plateNumber: '',
    vehicleImage: '',
    emergencyPerson: '',
    emergencyRelationship: 'Spouse',
    emergencyNumber: '',
    confirmAccurate: false,
    agreeTerms: false,
    dpaConsent: false,
  });

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pendingInfo, setPendingInfo] = useState(null);

  const setField = (key) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [key]: val }));
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.confirmAccurate || !form.agreeTerms || !form.dpaConsent) {
      setError('Please check all three Privacy & Agreement boxes before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        phone: form.phone,
        cityProvince: form.cityProvince,
        profilePicture: form.profilePicture,
        vehicle: {
          make: 'Toyota',
          model: 'Wigo',
          variant: form.variant,
          year: Number(form.year),
          color: form.color,
          plateNumber: form.plateNumber,
          chapter: form.cityProvince,
          image: form.vehicleImage,
        },
        emergency: {
          contactPerson: form.emergencyPerson,
          relationship: form.emergencyRelationship,
          contactNumber: form.emergencyNumber,
        },
        dpaConsent: form.dpaConsent,
      });
      setPendingInfo(res);
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (pendingInfo) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6 animate-fade-up">
        <div className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
            <Clock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Pending Officer / Admin Approval
          </h1>
          <p className="mt-2 text-sm text-slate-300">{pendingInfo.message}</p>
          <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950 p-4">
            <div className="text-[11px] font-semibold text-slate-400 uppercase">
              Assigned Control Number
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-blue-400">
              {pendingInfo.controlNumber}
            </div>
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/"
              className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-white hover:border-slate-500"
            >
              Back to Home
            </Link>
            <Link
              to="/login"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none';

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 animate-fade-up">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-10 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 text-blue-500 ring-1 ring-blue-500/30">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold tracking-wider text-blue-400 uppercase">
              WIGO SOCIETY
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              Membership Registration
            </h1>
            <p className="text-xs text-slate-400">
              Your Control Number, Digital ID, and QR Code are generated automatically upon
              submission and activated once approved.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-8">
          {/* 1. Member Information */}
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-blue-400 uppercase">
              1. Member Information
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-slate-300">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={setField('fullName')}
                  placeholder="Juan Dela Cruz"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={setField('email')}
                  placeholder="juan@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Password (min 8 chars) *</label>
                <PasswordInput
                  required
                  minLength={8}
                  value={form.password}
                  onChange={setField('password')}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Mobile Number *</label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={setField('phone')}
                  placeholder="+63 917 555 0101"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-slate-300">City / Province *</label>
                <input
                  type="text"
                  required
                  value={form.cityProvince}
                  onChange={setField('cityProvince')}
                  placeholder="e.g. Dasmariñas, Cavite / Quezon City, Metro Manila"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <div className="flex items-center gap-3">
                  {form.profilePicture ? (
                    <img
                      src={form.profilePicture}
                      alt="Profile Preview"
                      className="h-12 w-12 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-slate-400">
                      <UserPlus className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-semibold text-white">Profile Photo (Optional)</div>
                    <div className="text-[11px] text-slate-400">Shown on your Digital Member ID</div>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 cursor-pointer">
                  <Camera className="h-3.5 w-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        compressImage(file, 400, (url) =>
                          setForm((p) => ({ ...p, profilePicture: url }))
                        );
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* 2. Toyota Wigo Details */}
          <div>
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-blue-400 uppercase">
              <Car className="h-4 w-4" />
              2. Toyota Wigo Details
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-slate-300">Variant / Trim *</label>
                <input
                  type="text"
                  required
                  value={form.variant}
                  onChange={setField('variant')}
                  placeholder="1.0 G CVT"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Model Year *</label>
                <input
                  type="number"
                  required
                  min={2012}
                  max={2030}
                  value={form.year}
                  onChange={setField('year')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Car Color *</label>
                <input
                  type="text"
                  required
                  value={form.color}
                  onChange={setField('color')}
                  placeholder="Red Mica Metallic"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Plate Number *</label>
                <input
                  type="text"
                  required
                  value={form.plateNumber}
                  onChange={setField('plateNumber')}
                  placeholder="NAA 4821"
                  className={`${inputClass} uppercase`}
                />
              </div>
              <div className="sm:col-span-2 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <div className="flex items-center gap-3">
                  {form.vehicleImage ? (
                    <img
                      src={form.vehicleImage}
                      alt="Car Preview"
                      className="h-12 w-20 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-20 items-center justify-center rounded-lg bg-slate-900 text-slate-400">
                      <Car className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-semibold text-white">Car Photo (Optional)</div>
                    <div className="text-[11px] text-slate-400">Upload 1 photo of your Toyota Wigo</div>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 cursor-pointer">
                  <Camera className="h-3.5 w-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        compressImage(file, 900, (url) =>
                          setForm((p) => ({ ...p, vehicleImage: url }))
                        );
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* 3. Emergency Contact Information */}
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-blue-400 uppercase">
              3. Emergency Contact Information (Private — Authorized Officers Only)
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-slate-300">Emergency Contact Person *</label>
                <input
                  type="text"
                  required
                  value={form.emergencyPerson}
                  onChange={setField('emergencyPerson')}
                  placeholder="Maria Dela Cruz"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Relationship *</label>
                <input
                  type="text"
                  required
                  value={form.emergencyRelationship}
                  onChange={setField('emergencyRelationship')}
                  placeholder="Spouse / Parent"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Emergency Contact Number *</label>
                <input
                  type="text"
                  required
                  value={form.emergencyNumber}
                  onChange={setField('emergencyNumber')}
                  placeholder="+63 917 555 0199"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* 4. Privacy & Agreement */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-400 uppercase">
              <ShieldCheck className="h-4 w-4" />
              4. Privacy & Agreement
            </div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.confirmAccurate}
                onChange={setField('confirmAccurate')}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-300">
                I confirm that all information provided is accurate.
              </span>
            </label>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.agreeTerms}
                onChange={setField('agreeTerms')}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-300">
                I agree to the WIGO SOCIETY Membership Terms and Conditions.
              </span>
            </label>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.dpaConsent}
                onChange={setField('dpaConsent')}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-300">
                I consent to the collection and processing of my personal information for membership
                and emergency purposes (RA 10173).
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Submitting Application...' : 'Submit Membership Application'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Already a member?{' '}
          <Link to="/login" className="font-semibold text-blue-400 hover:text-blue-300">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
