import { useEffect, useState } from 'react';
import {
  UserPlus,
  QrCode,
  Edit3,
  Ban,
  Trash2,
  Shield,
  Search,
  X,
  CheckCircle2,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function AdminPage() {
  const { isSuperAdmin } = useAuth();
  const [tab, setTab] = useState('members');
  const [members, setMembers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [qrModalMember, setQrModalMember] = useState(null);
  const [memberModal, setMemberModal] = useState(null);
  const [adminModal, setAdminModal] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadMembers = async (q = '') => {
    const data = await apiRequest(`/api/admin/members?q=${encodeURIComponent(q)}`);
    setMembers(data.members || []);
  };

  const loadAdmins = async () => {
    if (!isSuperAdmin) return;
    const data = await apiRequest('/api/admin/accounts');
    setAdmins(data.admins || []);
  };

  useEffect(() => {
    const timer = setTimeout(() => loadMembers(query), 200);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (tab === 'admins' && isSuperAdmin) {
      loadAdmins();
    }
  }, [tab, isSuperAdmin]);

  const handleSaveMember = (e) => {
    e.preventDefault();
    setConfirm({
      title: memberModal._id ? 'Save Member Changes?' : 'Add New Member?',
      message: memberModal._id
        ? `Do you want to save changes to ${memberModal.fullName} (${memberModal.controlNumber})?`
        : `Do you want to create a new member account for ${memberModal.fullName}?`,
      onConfirm: async () => {
        setConfirm(null);
        if (memberModal._id) {
          const res = await apiRequest(`/api/admin/members/${memberModal._id}`, {
            method: 'PUT',
            body: memberModal,
          });
          showToast(res.message);
        } else {
          const res = await apiRequest('/api/admin/members', {
            method: 'POST',
            body: memberModal,
          });
          showToast(res.message);
        }
        setMemberModal(null);
        loadMembers(query);
      },
    });
  };

  const handleRegenerateQr = async (member) => {
    const res = await apiRequest(`/api/admin/members/${member._id}/qr`, { method: 'POST' });
    showToast(res.message);
    setQrModalMember({ ...member, qrDataUrl: res.qrDataUrl });
    loadMembers(query);
  };

  const handleApprove = (member) => {
    setConfirm({
      title: 'Approve Member?',
      message: `Do you want to approve ${member.fullName} (${member.controlNumber}) as an ACTIVE member?`,
      onConfirm: async () => {
        setConfirm(null);
        const res = await apiRequest(`/api/admin/members/${member._id}/approve`, {
          method: 'PATCH',
        });
        showToast(res.message);
        loadMembers(query);
      },
    });
  };

  const handleDeactivate = (member) => {
    setConfirm({
      title: 'Deactivate Account?',
      message: `Do you want to deactivate ${member.fullName} (${member.controlNumber})? Their Control Number will remain permanently retired.`,
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        const res = await apiRequest(`/api/admin/members/${member._id}/deactivate`, {
          method: 'PATCH',
        });
        showToast(res.message);
        loadMembers(query);
      },
    });
  };

  const handleDeleteMember = (member) => {
    setConfirm({
      title: 'Delete Account?',
      message: `Do you want to delete the account of ${member.fullName} (${member.controlNumber})? This action cannot be undone.`,
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        const res = await apiRequest(`/api/admin/members/${member._id}`, { method: 'DELETE' });
        showToast(res.message);
        loadMembers(query);
      },
    });
  };

  const handleSaveAdmin = async (e) => {
    e.preventDefault();
    const res = await apiRequest('/api/admin/accounts', {
      method: 'POST',
      body: adminModal,
    });
    showToast(res.message);
    setAdminModal(null);
    loadAdmins();
  };

  const toggleAdminActive = async (admin) => {
    const res = await apiRequest(`/api/admin/accounts/${admin._id}`, {
      method: 'PATCH',
      body: { isActive: !admin.isActive },
    });
    showToast(res.message);
    loadAdmins();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold tracking-wider text-blue-500 uppercase">
            Club Administration
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Admin Panel</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage members, auto-generated WS Control Numbers, QR codes, and officer permissions.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setTab('members')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === 'members'
                ? 'bg-blue-600 text-white'
                : 'border border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            Member Records
          </button>
          {isSuperAdmin && (
            <button
              onClick={() => setTab('admins')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                tab === 'admins'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              Admin Accounts
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {tab === 'members' && (
        <div className="mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search members by name, Control Number, email, or plate..."
                className="w-full bg-transparent py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none"
              />
            </div>

            <button
              onClick={() =>
                setMemberModal({
                  fullName: '',
                  email: '',
                  phone: '',
                  homeAddress: '',
                  status: 'ACTIVE',
                  stickerIssued: true,
                  vehicle: {
                    make: 'Toyota',
                    model: 'Wigo',
                    variant: '1.0 G CVT',
                    year: 2024,
                    color: 'Red Mica Metallic',
                    plateNumber: '',
                    chapter: 'Metro Manila',
                  },
                })
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Add Member (Auto WS-XXXX)
            </button>
          </div>

          <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Control No.</th>
                  <th className="px-4 py-3.5">Member</th>
                  <th className="px-4 py-3.5">Vehicle</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {members.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3.5 font-display font-bold text-blue-400">
                      {m.controlNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white">{m.fullName}</div>
                      <div className="text-xs text-slate-400">{m.email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-300">
                      <div>
                        {m.vehicle?.year} {m.vehicle?.model} {m.vehicle?.variant}
                      </div>
                      <div className="text-slate-400">
                        {m.vehicle?.plateNumber} • {m.vehicle?.chapter}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-2">
                        {m.status === 'PENDING' && (
                          <button
                            onClick={() => handleApprove(m)}
                            title="Approve Member"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </button>
                        )}
                        <button
                          onClick={() => handleRegenerateQr(m)}
                          title="Generate / View QR"
                          className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-blue-500/50 hover:text-white cursor-pointer"
                        >
                          <QrCode className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setMemberModal({ ...m })}
                          title="Edit Member"
                          className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-slate-400 hover:text-white cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        {m.status !== 'DEACTIVATED' && (
                          <button
                            onClick={() => handleDeactivate(m)}
                            title="Deactivate Member"
                            className="rounded-lg border border-amber-700/50 p-1.5 text-amber-400 hover:bg-amber-950/30 cursor-pointer"
                          >
                            <Ban className="h-4 w-4" />
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleDeleteMember(m)}
                            title="Delete Member"
                            className="rounded-lg border border-blue-900/50 p-1.5 text-blue-400 hover:bg-blue-950/30 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'admins' && isSuperAdmin && (
        <div className="mt-6">
          <div className="flex justify-end">
            <button
              onClick={() =>
                setAdminModal({
                  fullName: '',
                  email: '',
                  password: '',
                  role: 'OFFICER',
                  title: 'Club Officer',
                  linkedControlNumber: '',
                })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <Shield className="h-4 w-4" />
              Add Officer / Admin
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {admins.map((a) => (
              <div
                key={a._id}
                className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-bold text-white">
                      {a.fullName}
                    </span>
                    <span className="rounded-md bg-blue-600/15 px-2 py-0.5 text-[11px] font-semibold text-blue-400">
                      {a.role}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {a.title} • {a.email}
                  </div>
                </div>
                <button
                  onClick={() => toggleAdminActive(a)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    a.isActive
                      ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                      : 'border border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  {a.isActive ? 'Active' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* QR Code Preview Modal */}
      {qrModalMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                Sticker QR • {qrModalMember.controlNumber}
              </h3>
              <button onClick={() => setQrModalMember(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="my-6 inline-block rounded-2xl bg-white p-4">
              <QRCodeSVG
                value={`${window.location.origin}/verify/${encodeURIComponent(
                  qrModalMember.controlNumber
                )}`}
                size={180}
                level="M"
              />
            </div>
            <div className="text-sm font-semibold text-white">{qrModalMember.fullName}</div>
            <div className="mt-1 text-xs text-slate-400">
              Links to /verify/{qrModalMember.controlNumber}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Member Modal */}
      {memberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSaveMember}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                {memberModal._id
                  ? `Edit Member • ${memberModal.controlNumber}`
                  : 'Add New Member (Auto WS Control Number)'}
              </h3>
              <button type="button" onClick={() => setMemberModal(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={memberModal.fullName}
                onChange={(e) => setMemberModal({ ...memberModal, fullName: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={memberModal.email}
                onChange={(e) => setMemberModal({ ...memberModal, email: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Phone"
                value={memberModal.phone}
                onChange={(e) => setMemberModal({ ...memberModal, phone: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <select
                value={memberModal.status}
                onChange={(e) => setMemberModal({ ...memberModal, status: e.target.value })}
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="PENDING">PENDING</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="DEACTIVATED">DEACTIVATED</option>
              </select>
              <input
                type="text"
                required
                placeholder="Home Address"
                value={memberModal.homeAddress}
                onChange={(e) => setMemberModal({ ...memberModal, homeAddress: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Wigo Variant (e.g. 1.0 G CVT)"
                value={memberModal.vehicle?.variant || ''}
                onChange={(e) =>
                  setMemberModal({
                    ...memberModal,
                    vehicle: { ...memberModal.vehicle, variant: e.target.value },
                  })
                }
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="text"
                placeholder="Plate Number"
                value={memberModal.vehicle?.plateNumber || ''}
                onChange={(e) =>
                  setMemberModal({
                    ...memberModal,
                    vehicle: { ...memberModal.vehicle, plateNumber: e.target.value },
                  })
                }
                className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white uppercase"
              />
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setMemberModal(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Save Member
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Admin Modal */}
      {adminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSaveAdmin}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">Add Admin / Officer</h3>
              <button type="button" onClick={() => setAdminModal(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={adminModal.fullName}
                onChange={(e) => setAdminModal({ ...adminModal, fullName: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={adminModal.email}
                onChange={(e) => setAdminModal({ ...adminModal, email: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Password (min 8 chars)"
                value={adminModal.password}
                onChange={(e) => setAdminModal({ ...adminModal, password: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <select
                value={adminModal.role}
                onChange={(e) => setAdminModal({ ...adminModal, role: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              >
                <option value="OFFICER">OFFICER</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              </select>
              <input
                type="text"
                placeholder="Title (e.g. Regional Marshal)"
                value={adminModal.title}
                onChange={(e) => setAdminModal({ ...adminModal, title: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAdminModal(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title}
        message={confirm?.message}
        danger={confirm?.danger}
        onConfirm={confirm?.onConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

