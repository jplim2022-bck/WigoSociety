import { useEffect, useState } from 'react';
import { Search, Car, Calendar, Edit3, X, Eye, HeartPulse, Phone, MapPin, Camera } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { compressImage } from '../lib/image.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function DirectoryPage() {
  const { isSuperAdmin, isAdminOrOfficer } = useAuth();
  const [members, setMembers] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [editModal, setEditModal] = useState(null);
  const [viewModal, setViewModal] = useState(null);
  const [viewEmergency, setViewEmergency] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);

  const fetchMembers = async (q, status) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (status && status !== 'ALL') params.set('status', status);
      const data = await apiRequest(`/api/members?${params.toString()}`);
      setMembers(data.members || []);
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMembers(query, statusFilter);
    }, 200);
    return () => clearTimeout(timer);
  }, [query, statusFilter]);

  const openEditModal = async (member) => {
    try {
      const res = await apiRequest(`/api/admin/members?q=${encodeURIComponent(member.controlNumber)}`);
      const full = (res.members || []).find((m) => m._id === member._id) || member;
      setEditModal({ ...full });
    } catch {
      setEditModal({ ...member });
    }
  };

  const openViewModal = async (member) => {
    setViewModal(member);
    setViewEmergency(null);
    if (isAdminOrOfficer) {
      try {
        const res = await apiRequest(`/api/emergency/${encodeURIComponent(member.controlNumber)}`);
        setViewEmergency(res.record || null);
      } catch {
        setViewEmergency(null);
      }
    }
  };

  const handleAdminCarImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file, 900);
    setEditModal((prev) => ({
      ...prev,
      vehicle: { ...prev.vehicle, image: compressed },
    }));
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    setConfirmSave(true);
  };

  const executeSaveEdit = async () => {
    setConfirmSave(false);
    setSaving(true);
    try {
      await apiRequest(`/api/admin/members/${editModal._id}`, {
        method: 'PUT',
        body: editModal,
      });
      setEditModal(null);
      fetchMembers(query, statusFilter);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold tracking-wider text-blue-400 uppercase">
            Official Registry
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Members</h1>
          <p className="mt-1 text-sm text-slate-400">
            Search verified WIGO SOCIETY members by full name, Control Number, or vehicle details.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-400">
          Showing <span className="font-bold text-white">{members.length}</span> members
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3 sm:flex-row">
        <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950 px-3.5">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Name or Control Number (e.g. WS-0001)..."
            className="w-full bg-transparent py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="PENDING">PENDING</option>
          <option value="INACTIVE">INACTIVE</option>
          <option value="DEACTIVATED">DEACTIVATED</option>
        </select>
      </div>

      {/* Member Grid */}
      {loading ? (
        <div className="mt-12 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        </div>
      ) : members.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center text-sm text-slate-400">
          No members matched your search criteria.
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => (
            <div
              key={m._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-blue-500/40"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {m.profilePicture ? (
                      <img
                        src={m.profilePicture}
                        alt={m.fullName}
                        className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-slate-700 sm:h-14 sm:w-14"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-800 font-display text-base font-bold text-blue-400 sm:h-14 sm:w-14 sm:text-lg">
                        {m.fullName?.charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="font-display text-sm font-bold text-white sm:text-base">
                        {m.fullName}
                        {m.isPresident && <span className="text-amber-400"> - President</span>}
                        {m.isVicePresident && (
                          <span className="text-amber-400"> - Vice President</span>
                        )}
                        {m.isOfficer && <span className="text-blue-400"> - OG</span>}
                      </div>
                      <div className="font-display text-xs font-bold text-blue-400 sm:text-sm">
                        {m.controlNumber}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={m.status} />
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <Car className="h-3.5 w-3.5 text-blue-500" />
                    <span>
                      {m.vehicle?.make} {m.vehicle?.model} ({m.vehicle?.year} {m.vehicle?.variant})
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Color: {m.vehicle?.color} • Location: {m.vehicle?.chapter}
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    Registered:{' '}
                    {new Date(m.dateRegistered || m.createdAt).toLocaleDateString('en-PH', {
                      dateStyle: 'medium',
                    })}
                  </div>
                </div>

                {m.vehicle?.image && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                    <img
                      src={m.vehicle.image}
                      alt={`${m.fullName}'s Toyota Wigo`}
                      className="h-36 w-full object-cover"
                    />
                  </div>
                )}

                <div className="mt-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                    <span>Meets Attended</span>
                    <span className="text-blue-400">{m.attendedMeets?.length || 0}</span>
                  </div>
                  {m.attendedMeets?.length > 0 ? (
                    <ul className="mt-1.5 space-y-1 text-[11px] text-slate-400">
                      {m.attendedMeets.slice(0, 3).map((ev) => (
                        <li key={ev.id} className="truncate">
                          • {ev.title}
                        </li>
                      ))}
                      {m.attendedMeets.length > 3 && (
                        <li className="text-blue-400">+{m.attendedMeets.length - 3} more</li>
                      )}
                    </ul>
                  ) : (
                    <div className="mt-1 text-[11px] text-slate-400">No meets attended yet</div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                <span className="text-[11px] text-slate-400">
                  Sticker: {m.stickerIssued ? 'Issued' : 'Pending'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openViewModal(m)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-blue-500/50 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Profile
                  </button>
                  {isAdminOrOfficer && (
                    <button
                      onClick={() => openEditModal(m)}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-600/15 px-2.5 py-1 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View Profile Modal (Includes Emergency Info for Officers & Super Admins) */}
      {viewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <h3 className="font-display text-lg font-bold text-white">
                  {viewModal.fullName}
                </h3>
                <span className="font-display text-sm font-bold text-blue-400">
                  {viewModal.controlNumber}
                </span>
              </div>
              <button type="button" onClick={() => setViewModal(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                {viewModal.vehicle?.image ? (
                  <img
                    src={viewModal.vehicle.image}
                    alt={`${viewModal.fullName}'s Toyota Wigo`}
                    className="h-52 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-36 flex-col items-center justify-center gap-1.5 text-slate-400">
                    <Car className="h-7 w-7 text-blue-500/70" />
                    <span>No Wigo photo uploaded yet</span>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-1.5">
                <div className="font-semibold text-slate-200">
                  {viewModal.vehicle?.make} {viewModal.vehicle?.model} ({viewModal.vehicle?.year}{' '}
                  {viewModal.vehicle?.variant})
                </div>
                <div className="text-slate-400">
                  Color: {viewModal.vehicle?.color} • Location: {viewModal.vehicle?.chapter}
                </div>
                <div className="text-slate-400">
                  Status: <strong className="text-white">{viewModal.status}</strong> • Sticker:{' '}
                  <strong className="text-white">
                    {viewModal.stickerIssued ? 'Issued' : 'Pending'}
                  </strong>
                </div>
              </div>

              {isAdminOrOfficer && viewEmergency && (
                <div className="rounded-xl border border-blue-500/30 bg-blue-950/20 p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 font-semibold text-blue-300 uppercase">
                    <HeartPulse className="h-4 w-4 text-blue-400" />
                    Emergency & Private Contact Info
                  </div>
                  <div className="flex items-center gap-2 text-slate-200">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>Member Phone: {viewEmergency.member?.phone}</span>
                  </div>
                  <div className="flex items-start gap-2 text-slate-200">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>Address: {viewEmergency.member?.homeAddress}</span>
                  </div>
                  <div className="border-t border-slate-800 pt-2">
                    <div className="font-semibold text-white">
                      Emergency Contact: {viewEmergency.contactPerson} ({viewEmergency.relationship})
                    </div>
                    <div className="text-slate-300">{viewEmergency.contactNumber}</div>
                    <div className="mt-1 text-slate-400">
                      Blood Type: <strong className="text-white">{viewEmergency.bloodType}</strong> •
                      Medical: {viewEmergency.medicalConditions}
                    </div>
                    {viewEmergency.notes && (
                      <div className="mt-1 text-slate-400">Notes: {viewEmergency.notes}</div>
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                <div className="font-semibold text-slate-300">
                  Meets Attended ({viewModal.attendedMeets?.length || 0})
                </div>
                {viewModal.attendedMeets?.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-slate-400">
                    {viewModal.attendedMeets.map((ev) => (
                      <li key={ev.id}>• {ev.title}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-1 text-slate-400">No meets attended yet.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Edit Member Modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                Edit Member • {editModal.controlNumber}
              </h3>
              <button type="button" onClick={() => setEditModal(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={editModal.fullName || ''}
                  onChange={(e) => setEditModal({ ...editModal, fullName: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={editModal.email || ''}
                  onChange={(e) => setEditModal({ ...editModal, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Mobile Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="Phone"
                  value={editModal.phone || ''}
                  onChange={(e) => setEditModal({ ...editModal, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Membership Status
                </label>
                <select
                  value={editModal.status || 'ACTIVE'}
                  onChange={(e) => setEditModal({ ...editModal, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PENDING">PENDING</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="DEACTIVATED">DEACTIVATED</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Address / City
                </label>
                <input
                  type="text"
                  required
                  placeholder="Home Address"
                  value={editModal.homeAddress || ''}
                  onChange={(e) =>
                    setEditModal({
                      ...editModal,
                      homeAddress: e.target.value,
                      vehicle: { ...editModal.vehicle, chapter: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Wigo Variant / Trim
                </label>
                <input
                  type="text"
                  required
                  placeholder="Wigo Variant"
                  value={editModal.vehicle?.variant || ''}
                  onChange={(e) =>
                    setEditModal({
                      ...editModal,
                      vehicle: { ...editModal.vehicle, variant: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Year Model
                </label>
                <input
                  type="number"
                  min={2012}
                  max={2030}
                  required
                  placeholder="2024"
                  value={editModal.vehicle?.year || ''}
                  onChange={(e) =>
                    setEditModal({
                      ...editModal,
                      vehicle: { ...editModal.vehicle, year: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Car Color
                </label>
                <input
                  type="text"
                  placeholder="Color"
                  value={editModal.vehicle?.color || ''}
                  onChange={(e) =>
                    setEditModal({
                      ...editModal,
                      vehicle: { ...editModal.vehicle, color: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Plate Number
                </label>
                <input
                  type="text"
                  placeholder="Plate Number"
                  value={editModal.vehicle?.plateNumber || ''}
                  onChange={(e) =>
                    setEditModal({
                      ...editModal,
                      vehicle: { ...editModal.vehicle, plateNumber: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white uppercase"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Location
                </label>
                <input
                  type="text"
                  placeholder="Location (e.g. Cavite, Metro Manila)"
                  value={editModal.vehicle?.chapter ?? editModal.homeAddress ?? ''}
                  onChange={(e) =>
                    setEditModal({
                      ...editModal,
                      homeAddress: e.target.value,
                      vehicle: { ...editModal.vehicle, chapter: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-300 pt-1">
                <input
                  type="checkbox"
                  checked={Boolean(editModal.stickerIssued)}
                  onChange={(e) =>
                    setEditModal({ ...editModal, stickerIssued: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-600"
                />
                Official Windshield Sticker Issued
              </label>
              <label className="sm:col-span-2 flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(editModal.isOg)}
                  onChange={(e) => setEditModal({ ...editModal, isOg: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-blue-600"
                />
                Mark as OG (- OG)
              </label>

              <div className="sm:col-span-2 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-3">
                <div className="flex items-center gap-3">
                  {editModal.vehicle?.image ? (
                    <img
                      src={editModal.vehicle.image}
                      alt="Wigo Preview"
                      className="h-12 w-20 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-20 items-center justify-center rounded-lg bg-slate-900 text-slate-400">
                      <Car className="h-5 w-5" />
                    </div>
                  )}
                  <span className="text-xs text-slate-300">Member Wigo Photo</span>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 cursor-pointer">
                  <Camera className="h-3.5 w-3.5" />
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handleAdminCarImage} className="hidden" />
                </label>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={confirmSave}
        title="Save Member Changes?"
        message={`Do you want to save the updated profile information for ${editModal?.fullName}?`}
        onConfirm={executeSaveEdit}
        onCancel={() => setConfirmSave(false)}
      />
    </div>
  );
}
