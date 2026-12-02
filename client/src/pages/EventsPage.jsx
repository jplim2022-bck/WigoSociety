import { useEffect, useRef, useState } from 'react';
import { Calendar, MapPin, Megaphone, Plus, Trash2, Edit3, X, UserCheck, QrCode, Users } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function EventsPage() {
  const { user, isAdminOrOfficer } = useAuth();
  const [events, setEvents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const [eventModal, setEventModal] = useState(null);
  const [annModal, setAnnModal] = useState(null);
  const [attModal, setAttModal] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [allMembers, setAllMembers] = useState([]);
  const [checkInCode, setCheckInCode] = useState('');
  const [attMessage, setAttMessage] = useState('');
  const [attError, setAttError] = useState('');
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef(null);
  const [confirm, setConfirm] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [evRes, annRes] = await Promise.all([
        apiRequest('/api/events'),
        apiRequest('/api/announcements'),
      ]);
      setEvents(evRes.events || []);
      setAnnouncements(annRes.announcements || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveEvent = (e) => {
    e.preventDefault();
    setConfirm({
      title: eventModal._id ? 'Save Event Changes?' : 'Publish New Event?',
      message: `Do you want to ${eventModal._id ? 'save changes to' : 'publish'} "${eventModal.title}"?`,
      onConfirm: async () => {
        setConfirm(null);
        if (eventModal._id) {
          await apiRequest(`/api/events/${eventModal._id}`, {
            method: 'PUT',
            body: eventModal,
          });
        } else {
          await apiRequest('/api/events', {
            method: 'POST',
            body: eventModal,
          });
        }
        setEventModal(null);
        loadAll();
      },
    });
  };

  const deleteEvent = (id) => {
    setConfirm({
      title: 'Delete Event?',
      message: 'Do you want to delete this event? This action cannot be undone.',
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        await apiRequest(`/api/events/${id}`, { method: 'DELETE' });
        loadAll();
      },
    });
  };

  const saveAnnouncement = (e) => {
    e.preventDefault();
    setConfirm({
      title: annModal._id ? 'Save Announcement?' : 'Publish Announcement?',
      message: `Do you want to ${annModal._id ? 'save changes to' : 'publish'} "${annModal.title}"?`,
      onConfirm: async () => {
        setConfirm(null);
        if (annModal._id) {
          await apiRequest(`/api/announcements/${annModal._id}`, {
            method: 'PUT',
            body: annModal,
          });
        } else {
          await apiRequest('/api/announcements', {
            method: 'POST',
            body: annModal,
          });
        }
        setAnnModal(null);
        loadAll();
      },
    });
  };

  const deleteAnnouncement = (id) => {
    setConfirm({
      title: 'Delete Announcement?',
      message: 'Do you want to delete this announcement?',
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        await apiRequest(`/api/announcements/${id}`, { method: 'DELETE' });
        loadAll();
      },
    });
  };

  const openAttendance = async (ev) => {
    setAttModal(ev);
    setCheckInCode('');
    setAttMessage('');
    setAttError('');
    try {
      const [attRes, memRes] = await Promise.all([
        apiRequest(`/api/events/${ev._id}/attendance`),
        apiRequest('/api/admin/members'),
      ]);
      setAttendees(attRes.attendees || []);
      setAllMembers(memRes.members || []);
    } catch {
      setAttendees([]);
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    setAttMessage('');
    setAttError('');
    try {
      const res = await apiRequest(`/api/events/${attModal._id}/attendance`, {
        method: 'POST',
        body: { controlNumber: checkInCode },
      });
      setAttMessage(res.message);
      setCheckInCode('');
      const data = await apiRequest(`/api/events/${attModal._id}/attendance`);
      setAttendees(data.attendees || []);
    } catch (err) {
      setAttError(err.message || 'Check-in failed');
    }
  };

  const handleRemoveAttendance = async (memberId) => {
    await apiRequest(`/api/events/${attModal._id}/attendance/${memberId}`, { method: 'DELETE' });
    const data = await apiRequest(`/api/events/${attModal._id}/attendance`);
    setAttendees(data.attendees || []);
  };

  const stopQrScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Ignore if already stopped
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  const closeAttendanceModal = async () => {
    await stopQrScanner();
    setAttModal(null);
  };

  const startQrScanner = async () => {
    setAttError('');
    setAttMessage('');
    setScanning(true);
    setTimeout(async () => {
      try {
        const html5Qr = new Html5Qrcode('ws-qr-reader');
        scannerRef.current = html5Qr;
        await html5Qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            const match = decodedText.toUpperCase().match(/WS-\d{4,}/);
            if (!match) return;
            const cn = match[0];
            await stopQrScanner();
            try {
              const res = await apiRequest(`/api/events/${attModal._id}/attendance`, {
                method: 'POST',
                body: { controlNumber: cn },
              });
              setAttMessage(res.message);
              const data = await apiRequest(`/api/events/${attModal._id}/attendance`);
              setAttendees(data.attendees || []);
            } catch (err) {
              setAttError(err.message || `Failed to check in ${cn}`);
            }
          },
          () => {}
        );
      } catch {
        setScanning(false);
        setAttError('Could not access camera. Please allow camera permission or select from the dropdown.');
      }
    }, 100);
  };

  const handleToggleRsvp = async (ev) => {
    try {
      await apiRequest(`/api/events/${ev._id}/rsvp`, { method: 'POST' });
      loadAll();
    } catch {
      // Ignore error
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-semibold tracking-wider text-blue-500 uppercase">
            Club Calendar & Bulletins
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Events & Announcements
          </h1>
        </div>

        {isAdminOrOfficer && (
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() =>
                setEventModal({
                  title: '',
                  description: '',
                  location: '',
                  eventDate: new Date().toISOString().slice(0, 16),
                  category: 'Car Meet',
                  chapter: 'All Chapters',
                  status: 'UPCOMING',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
            <button
              onClick={() =>
                setAnnModal({
                  title: '',
                  content: '',
                  priority: 'NORMAL',
                  pinned: false,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:border-blue-500/50 cursor-pointer"
            >
              <Megaphone className="h-4 w-4 text-amber-400" />
              Post Announcement
            </button>
          </div>
        )}
      </div>

      {/* Announcements */}
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold text-white">Club Announcements</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {announcements.map((a) => (
            <div
              key={a._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={a.priority} />
                  <span className="text-xs text-slate-400">
                    {new Date(a.publishedAt).toLocaleDateString('en-PH')}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-white">{a.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{a.content}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-[11px] text-slate-400">
                <span>By {a.authorName}</span>
                {isAdminOrOfficer && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setAnnModal({ ...a })}
                      className="text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Edit announcement"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteAnnouncement(a._id)}
                      className="text-slate-400 hover:text-blue-400 cursor-pointer"
                      aria-label="Delete announcement"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Events */}
      <section className="mt-12">
        <h2 className="font-display text-xl font-bold text-white">Car Meets & Events</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <div
              key={ev._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
                    {ev.category}
                  </span>
                  <StatusBadge status={ev.status} />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-white">{ev.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{ev.description}</p>
              </div>

              <div className="mt-5 border-t border-slate-800 pt-4 text-xs text-slate-300 space-y-1.5">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-blue-500" />
                  {new Date(ev.eventDate).toLocaleString('en-PH', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-blue-500" />
                  {ev.location}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                    <Users className="h-3.5 w-3.5 text-blue-400" />
                    {ev.rsvpCount || 0} going
                  </span>
                  {user && (ev.status === 'UPCOMING' || ev.status === 'ONGOING') && (
                    <button
                      onClick={() => handleToggleRsvp(ev)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                        ev.userGoing
                          ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border border-blue-500/40 bg-blue-600/15 text-blue-300 hover:bg-blue-600/25'
                      }`}
                    >
                      {ev.userGoing ? '✓ Going' : "I'm Going"}
                    </button>
                  )}
                </div>
                {isAdminOrOfficer && (
                  <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <button
                      onClick={() => openAttendance(ev)}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-600/15 px-2.5 py-1 text-xs font-semibold text-blue-300 hover:bg-blue-600/25 cursor-pointer"
                    >
                      <UserCheck className="h-3 w-3" /> Attendance
                    </button>
                    <button
                      onClick={() =>
                        setEventModal({
                          ...ev,
                          eventDate: new Date(ev.eventDate).toISOString().slice(0, 16),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:border-slate-400 cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                    <button
                      onClick={() => deleteEvent(ev._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-900/50 px-2.5 py-1 text-xs text-blue-400 hover:bg-blue-950/30 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Event Modal */}
      {eventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={saveEvent}
            className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                {eventModal._id ? 'Update Event' : 'Create Club Event'}
              </h3>
              <button type="button" onClick={() => setEventModal(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Event Title"
                value={eventModal.title}
                onChange={(e) => setEventModal({ ...eventModal, title: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Location"
                value={eventModal.location}
                onChange={(e) => setEventModal({ ...eventModal, location: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="datetime-local"
                  required
                  value={eventModal.eventDate}
                  onChange={(e) => setEventModal({ ...eventModal, eventDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
                <select
                  value={eventModal.category}
                  onChange={(e) => setEventModal({ ...eventModal, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                >
                  <option>Car Meet</option>
                  <option>Fun Run</option>
                  <option>Charity Drive</option>
                  <option>Track Day</option>
                  <option>Tech Clinic</option>
                  <option>General Assembly</option>
                </select>
              </div>
              <select
                value={eventModal.status === 'DONE' ? 'COMPLETED' : eventModal.status}
                onChange={(e) => setEventModal({ ...eventModal, status: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              >
                <option value="UPCOMING">UPCOMING</option>
                <option value="ONGOING">ONGOING</option>
                <option value="COMPLETED">DONE / COMPLETED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
              <textarea
                rows={3}
                required
                placeholder="Event description..."
                value={eventModal.description}
                onChange={(e) => setEventModal({ ...eventModal, description: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEventModal(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Save Event
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Announcement Modal */}
      {annModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={saveAnnouncement}
            className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                {annModal._id ? 'Update Announcement' : 'Post Club Announcement'}
              </h3>
              <button type="button" onClick={() => setAnnModal(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Announcement Title"
                value={annModal.title}
                onChange={(e) => setAnnModal({ ...annModal, title: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <select
                value={annModal.priority}
                onChange={(e) => setAnnModal({ ...annModal, priority: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              >
                <option value="NORMAL">NORMAL</option>
                <option value="IMPORTANT">IMPORTANT</option>
                <option value="URGENT">URGENT</option>
              </select>
              <textarea
                rows={4}
                required
                placeholder="Announcement details..."
                value={annModal.content}
                onChange={(e) => setAnnModal({ ...annModal, content: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setAnnModal(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Publish
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Attendance Modal */}
      {attModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Meet Attendance</h3>
                <p className="text-xs text-slate-400">{attModal.title}</p>
              </div>
              <button type="button" onClick={closeAttendanceModal}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={scanning ? stopQrScanner : startQrScanner}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  scanning
                    ? 'border border-red-500/40 bg-red-500/15 text-red-300'
                    : 'border border-blue-500/40 bg-blue-600/15 text-blue-300 hover:bg-blue-600/25'
                }`}
              >
                <QrCode className="h-4 w-4" />
                {scanning ? 'Stop Camera Scanner' : 'Scan Member QR (Camera)'}
              </button>
            </div>

            {scanning && (
              <div
                id="ws-qr-reader"
                className="mt-3 overflow-hidden rounded-xl border border-slate-700 bg-black"
              />
            )}

            <form onSubmit={handleCheckIn} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <select
                required
                value={checkInCode}
                onChange={(e) => setCheckInCode(e.target.value)}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
              >
                <option value="">-- Select Member (Control No. — Name) --</option>
                {allMembers
                  .filter((m) => !attendees.some((a) => a.control_number === m.controlNumber))
                  .map((m) => (
                    <option key={m._id} value={m.controlNumber}>
                      {m.controlNumber} — {m.fullName} ({m.vehicle?.plateNumber || m.vehicle?.variant})
                    </option>
                  ))}
              </select>
              <button
                type="submit"
                disabled={!checkInCode}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
              >
                Mark Present
              </button>
            </form>

            {attMessage && (
              <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {attMessage}
              </div>
            )}
            {attError && (
              <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {attError}
              </div>
            )}

            <div className="mt-5 max-h-64 space-y-2 overflow-y-auto">
              <div className="text-xs font-semibold text-slate-400 uppercase">
                Checked-In Members ({attendees.length})
              </div>
              {attendees.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-center text-xs text-slate-400">
                  No members checked in yet.
                </div>
              ) : (
                attendees.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-display font-bold text-blue-400">
                        {a.control_number}
                      </span>{' '}
                      <span className="font-semibold text-white">{a.member?.full_name}</span>
                      <div className="text-[11px] text-slate-400">
                        {a.member?.vehicle_variant} • {a.member?.vehicle_plate_number}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttendance(a.member_id)}
                      className="text-slate-400 hover:text-red-400 cursor-pointer"
                      title="Remove attendance"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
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

