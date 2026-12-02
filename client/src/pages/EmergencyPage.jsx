import { useEffect, useState } from 'react';
import { ShieldAlert, Search, Phone, MapPin, HeartPulse, Edit3, X } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function EmergencyPage() {
  const [records, setRecords] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadRecords = async (q = '') => {
    setLoading(true);
    try {
      const data = await apiRequest(`/api/emergency?q=${encodeURIComponent(q)}`);
      setRecords(data.records || []);
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadRecords(query), 200);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/api/emergency/${encodeURIComponent(editing.controlNumber)}`, {
        method: 'PUT',
        body: {
          contactPerson: editing.contactPerson,
          relationship: editing.relationship,
          contactNumber: editing.contactNumber,
          bloodType: editing.bloodType,
          medicalConditions: editing.medicalConditions,
          notes: editing.notes,
        },
      });
      setEditing(null);
      loadRecords(query);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-blue-500 uppercase">
            <ShieldAlert className="h-4 w-4" />
            Authorized Officers & Admins Only
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Emergency Information System
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Confidential member emergency contacts, home addresses, and medical notes.
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-2">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by Control Number, Member Name, Plate Number, or Emergency Contact..."
          className="w-full bg-transparent py-2 text-sm text-white placeholder-slate-400 focus:outline-none"
        />
      </div>

      {loading ? (
        <div className="mt-12 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {records.map((rec) => (
            <div
              key={rec._id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-display text-base font-bold text-blue-400">
                      {rec.controlNumber}
                    </span>
                    {rec.member?.status && <StatusBadge status={rec.member.status} />}
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">
                    {rec.member?.fullName || 'Unknown Member'}
                  </h2>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {rec.member?.vehicle?.make} {rec.member?.vehicle?.model} •{' '}
                    {rec.member?.vehicle?.variant} ({rec.member?.vehicle?.plateNumber})
                  </div>
                </div>
                <button
                  onClick={() => setEditing({ ...rec })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-blue-500/50 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>

              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-start gap-2 text-slate-300">
                    <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Member Contact</div>
                      <div>{rec.member?.phone}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 text-slate-300">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <div>
                      <div className="text-[10px] text-slate-400 uppercase">Home Address</div>
                      <div>{rec.member?.homeAddress}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-blue-500/20 bg-blue-950/10 p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-blue-400">
                    <HeartPulse className="h-3.5 w-3.5" />
                    Emergency Contact
                  </div>
                  <div className="text-sm font-semibold text-white">
                    {rec.contactPerson} ({rec.relationship})
                  </div>
                  <div className="text-slate-200">{rec.contactNumber}</div>
                  <div className="text-slate-400">
                    Blood Type: <strong className="text-white">{rec.bloodType}</strong>
                  </div>
                </div>
              </div>

              {(rec.medicalConditions || rec.notes) && (
                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs text-slate-300">
                  <div>
                    <span className="text-slate-400">Medical:</span> {rec.medicalConditions}
                  </div>
                  {rec.notes && (
                    <div className="mt-1">
                      <span className="text-slate-400">Notes:</span> {rec.notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                Edit Emergency Info • {editing.controlNumber}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs text-slate-400">Emergency Contact Person</label>
                <input
                  type="text"
                  required
                  value={editing.contactPerson}
                  onChange={(e) => setEditing({ ...editing, contactPerson: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Relationship</label>
                  <input
                    type="text"
                    required
                    value={editing.relationship}
                    onChange={(e) => setEditing({ ...editing, relationship: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Contact Number</label>
                  <input
                    type="text"
                    required
                    value={editing.contactNumber}
                    onChange={(e) => setEditing({ ...editing, contactNumber: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Blood Type</label>
                  <input
                    type="text"
                    value={editing.bloodType || ''}
                    onChange={(e) => setEditing({ ...editing, bloodType: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Medical Conditions</label>
                  <input
                    type="text"
                    value={editing.medicalConditions || ''}
                    onChange={(e) => setEditing({ ...editing, medicalConditions: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400">Additional Notes</label>
                <textarea
                  rows={2}
                  value={editing.notes || ''}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Record'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

