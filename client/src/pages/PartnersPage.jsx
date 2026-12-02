import { useEffect, useState } from 'react';
import {
  Handshake,
  MapPin,
  Tag,
  Phone,
  ExternalLink,
  Plus,
  Edit3,
  Trash2,
  Search,
  X,
  IdCard,
  Send,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const CATEGORIES = [
  'ALL',
  'Car Shop & PMS',
  'Detailing & Tint',
  'Tires & Wheels',
  'Accessories & Audio',
  'Insurance & Roadside',
];

export default function PartnersPage() {
  const { isAdminOrOfficer } = useAuth();
  const [partners, setPartners] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [proposalModal, setProposalModal] = useState(null);
  const [proposalError, setProposalError] = useState('');
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [toast, setToast] = useState('');
  const [confirm, setConfirm] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 5000);
  };

  const loadPartners = async (q = '', cat = 'ALL') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (cat && cat !== 'ALL') params.set('category', cat);
      const requests = [apiRequest(`/api/partners?${params.toString()}`)];
      if (isAdminOrOfficer) {
        requests.push(apiRequest('/api/partners/proposals'));
      }
      const [partnersRes, proposalsRes] = await Promise.all(requests);
      setPartners(partnersRes.partners || []);
      if (proposalsRes) {
        setProposals(proposalsRes.proposals || []);
      }
    } catch {
      setPartners([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadPartners(query, category), 200);
    return () => clearTimeout(timer);
  }, [query, category, isAdminOrOfficer]);

  const handleSave = (e) => {
    e.preventDefault();
    setConfirm({
      title: modal._id ? 'Save Partner Changes?' : 'Post Sponsor / Car Shop?',
      message: `Do you want to ${modal._id ? 'save changes to' : 'publish'} "${modal.name}"?`,
      onConfirm: async () => {
        setConfirm(null);
        if (modal._id) {
          await apiRequest(`/api/partners/${modal._id}`, { method: 'PUT', body: modal });
        } else {
          await apiRequest('/api/partners', { method: 'POST', body: modal });
        }
        setModal(null);
        loadPartners(query, category);
      },
    });
  };

  const handleDelete = (id, label = 'sponsor / car shop') => {
    setConfirm({
      title: 'Delete Partner?',
      message: `Do you want to remove this ${label}? This action cannot be undone.`,
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        await apiRequest(`/api/partners/${id}`, { method: 'DELETE' });
        showToast('Partner / proposal removed.');
        loadPartners(query, category);
      },
    });
  };

  const handleApproveProposal = (proposal) => {
    setConfirm({
      title: 'Approve & Publish Sponsor?',
      message: `Do you want to approve "${proposal.name}" and publish it on the public Sponsors page?`,
      onConfirm: async () => {
        setConfirm(null);
        const res = await apiRequest(`/api/partners/${proposal._id}/approve`, {
          method: 'PATCH',
        });
        showToast(res.message);
        loadPartners(query, category);
      },
    });
  };

  const handleSubmitProposal = async (e) => {
    e.preventDefault();
    setProposalError('');
    setSubmittingProposal(true);
    try {
      const res = await apiRequest('/api/partners/propose', {
        method: 'POST',
        body: proposalModal,
      });
      setProposalModal(null);
      showToast(res.message);
      if (isAdminOrOfficer) {
        loadPartners(query, category);
      }
    } catch (err) {
      setProposalError(err.message || 'Failed to submit sponsorship proposal');
    } finally {
      setSubmittingProposal(false);
    }
  };

  const tierStyle = {
    'TITLE SPONSOR': 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
    'GOLD PARTNER': 'bg-blue-500/15 text-blue-300 ring-blue-500/30',
    'OFFICIAL PARTNER': 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-blue-400 uppercase">
            <Handshake className="h-4 w-4" />
            Sponsors & Club Partnerships
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Partner Car Shops & Member Perks
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Present your active WIGO SOCIETY Digital Member ID or windshield sticker to claim
            exclusive discounts and perks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setProposalError('');
              setProposalModal({
                name: '',
                category: 'Car Shop & PMS',
                tier: 'OFFICIAL PARTNER',
                location: '',
                discountOffer: '',
                perks: '',
                contactPerson: '',
                contactInfo: '',
                mapUrl: '',
              });
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            Become a Sponsor / Submit Promo
          </button>
          {isAdminOrOfficer && (
            <button
              onClick={() =>
                setModal({
                  name: '',
                  category: 'Car Shop & PMS',
                  tier: 'OFFICIAL PARTNER',
                  location: '',
                  discountOffer: '',
                  perks: '',
                  contactInfo: '',
                  mapUrl: '',
                })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Post Sponsor / Car Shop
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

      {/* Member Verification Reminder */}
      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-blue-500/30 bg-blue-950/20 px-4 py-3 text-xs text-blue-200">
        <IdCard className="h-4 w-4 shrink-0 text-blue-400" />
        <span>
          <strong>How to claim:</strong> Show your Digital Member ID (<code>WS-XXXX</code>) or let
          the partner shop scan your sticker QR code to verify your <strong>ACTIVE</strong> status.
        </span>
      </div>

      {/* Search & Category Filter */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3 sm:flex-row">
        <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-950 px-3.5">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search car shop, city/location, or discount perk..."
            className="w-full bg-transparent py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'ALL' ? 'All Categories' : c}
            </option>
          ))}
        </select>
      </div>

      {/* Pending Sponsor Proposals (Officers & Super Admins) */}
      {isAdminOrOfficer && proposals.length > 0 && (
        <div className="mt-6 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
            <Clock className="h-4 w-4" />
            Pending Sponsor &amp; Promo Proposals ({proposals.length})
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Review submitted partner proposals below. Approve to publish on the public Sponsors page.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {proposals.map((prop) => (
              <div
                key={prop._id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/90 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                      {prop.category}
                    </span>
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 ring-1 ring-amber-500/30">
                      {prop.tier} • PENDING
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-white">{prop.name}</h3>
                  <div className="mt-1 text-[11px] text-slate-400">{prop.createdBy}</div>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-600/15 px-2.5 py-1 text-xs font-semibold text-blue-300">
                    <Tag className="h-3 w-3" />
                    {prop.discountOffer}
                  </div>
                  <p className="mt-2 text-xs text-slate-300">{prop.perks}</p>
                  <div className="mt-2 space-y-1 text-xs text-slate-400">
                    <div>📍 {prop.location}</div>
                    {prop.contactInfo && <div>📞 {prop.contactInfo}</div>}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-800 pt-3">
                  <button
                    onClick={() => handleApproveProposal(prop)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Publish
                  </button>
                  <button
                    onClick={() => setModal({ ...prop })}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 hover:border-slate-500 cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(prop._id, 'proposal')}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-900/50 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-950/30 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Partners Grid */}
      {loading ? (
        <div className="mt-12 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        </div>
      ) : partners.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center text-sm text-slate-400">
          No partner car shops or sponsors posted yet.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {partners.map((p) => (
            <div
              key={p._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-6 transition hover:border-blue-500/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                    {p.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide ring-1 ${
                      tierStyle[p.tier] || tierStyle['OFFICIAL PARTNER']
                    }`}
                  >
                    {p.tier}
                  </span>
                </div>

                <h2 className="mt-4 font-display text-xl font-bold text-white">{p.name}</h2>

                {/* Discount Highlight */}
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-600/15 px-3 py-1.5 text-xs font-bold text-blue-300">
                  <Tag className="h-3.5 w-3.5 text-blue-400" />
                  {p.discountOffer}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">{p.perks}</p>
              </div>

              <div className="mt-5 space-y-2 border-t border-slate-800 pt-4 text-xs text-slate-300">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500" />
                  <span>{p.location}</span>
                </div>
                {p.contactInfo && (
                  <div className="flex items-center gap-2 text-slate-400">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                    <span>{p.contactInfo}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  {p.mapUrl ? (
                    <a
                      href={p.mapUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
                    >
                      Open Map <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span />
                  )}

                  {isAdminOrOfficer && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setModal({ ...p })}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:border-slate-500 cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(p._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-900/50 px-2.5 py-1 text-xs text-red-400 hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Partner Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                {modal._id ? 'Edit Partner Car Shop' : 'Post Sponsor / Partner Car Shop'}
              </h3>
              <button type="button" onClick={() => setModal(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Car Shop / Sponsor Name"
                value={modal.name}
                onChange={(e) => setModal({ ...modal, name: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={modal.category}
                  onChange={(e) => setModal({ ...modal, category: e.target.value })}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                >
                  {CATEGORIES.filter((c) => c !== 'ALL').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={modal.tier}
                  onChange={(e) => setModal({ ...modal, tier: e.target.value })}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                >
                  <option value="OFFICIAL PARTNER">OFFICIAL PARTNER</option>
                  <option value="GOLD PARTNER">GOLD PARTNER</option>
                  <option value="TITLE SPONSOR">TITLE SPONSOR</option>
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Discount Offer (e.g. 15% OFF PMS & Labor)"
                value={modal.discountOffer}
                onChange={(e) => setModal({ ...modal, discountOffer: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Shop Location / Address"
                value={modal.location}
                onChange={(e) => setModal({ ...modal, location: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <textarea
                rows={3}
                required
                placeholder="Member perks & mechanics (e.g. Free 20-point checkup, 10% off tires...)"
                value={modal.perks}
                onChange={(e) => setModal({ ...modal, perks: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="text"
                placeholder="Contact Number / FB Page"
                value={modal.contactInfo || ''}
                onChange={(e) => setModal({ ...modal, contactInfo: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="url"
                placeholder="Google Maps Link (optional, https://...)"
                value={modal.mapUrl || ''}
                onChange={(e) => setModal({ ...modal, mapUrl: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Save Partner
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Public Sponsor / Promo Proposal Modal */}
      {proposalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSubmitProposal}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Sponsor &amp; Partner Proposal
                </h3>
                <p className="text-xs text-slate-400">
                  Submit your shop or promo offer. Officers will review and publish it once approved.
                </p>
              </div>
              <button type="button" onClick={() => setProposalModal(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            {proposalError && (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                {proposalError}
              </div>
            )}

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Shop / Brand Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Auto Care & PMS"
                  value={proposalModal.name}
                  onChange={(e) => setProposalModal({ ...proposalModal, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                    Category
                  </label>
                  <select
                    value={proposalModal.category}
                    onChange={(e) =>
                      setProposalModal({ ...proposalModal, category: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  >
                    {CATEGORIES.filter((c) => c !== 'ALL').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                    Proposed Tier
                  </label>
                  <select
                    value={proposalModal.tier}
                    onChange={(e) => setProposalModal({ ...proposalModal, tier: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  >
                    <option value="OFFICIAL PARTNER">OFFICIAL PARTNER</option>
                    <option value="GOLD PARTNER">GOLD PARTNER</option>
                    <option value="TITLE SPONSOR">TITLE SPONSOR</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Discount / Promo Offer
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 15% OFF PMS & Labor for WIGO SOCIETY"
                  value={proposalModal.discountOffer}
                  onChange={(e) =>
                    setProposalModal({ ...proposalModal, discountOffer: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Shop Location / Address
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Molino Blvd, Bacoor, Cavite"
                  value={proposalModal.location}
                  onChange={(e) => setProposalModal({ ...proposalModal, location: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Member Perks &amp; Promo Details
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe perks, mechanics, or validity..."
                  value={proposalModal.perks}
                  onChange={(e) => setProposalModal({ ...proposalModal, perks: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={proposalModal.contactPerson}
                    onChange={(e) =>
                      setProposalModal({ ...proposalModal, contactPerson: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                    Mobile / Email / FB Page
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="0917... / email / FB link"
                    value={proposalModal.contactInfo}
                    onChange={(e) =>
                      setProposalModal({ ...proposalModal, contactInfo: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
                  Google Maps Link (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://maps.google.com/..."
                  value={proposalModal.mapUrl}
                  onChange={(e) => setProposalModal({ ...proposalModal, mapUrl: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setProposalModal(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingProposal}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {submittingProposal ? 'Submitting...' : 'Submit Proposal'}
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

