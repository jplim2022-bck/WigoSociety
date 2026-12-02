import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Calendar,
  Megaphone,
  IdCard,
  ArrowRight,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function DashboardPage() {
  const { user, isAdminOrOfficer } = useAuth();
  const [overview, setOverview] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest('/api/public/overview').then(setOverview).catch(() => {}),
      apiRequest('/api/members/me/attendance')
        .then((d) => setAttendance(d.attendance || []))
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold tracking-wider text-blue-500 uppercase">
            WIGO SOCIETY Member Portal
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Welcome back, {user?.fullName}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/digital-id"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition hover:bg-blue-500"
          >
            <IdCard className="h-4 w-4" />
            Digital Member ID
          </Link>
          {isAdminOrOfficer && (
            <Link
              to="/emergency"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-blue-500/50"
            >
              <ShieldAlert className="h-4 w-4 text-blue-500" />
              Emergency Registry
            </Link>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Total Registered Members</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {overview?.stats?.totalMembers ?? 0}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Active Members</span>
            <UserCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-emerald-400">
            {overview?.stats?.activeMembers ?? 0}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Upcoming Car Meets</span>
            <Calendar className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {overview?.stats?.upcomingEventsCount ?? 0}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Club Announcements</span>
            <Megaphone className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            {overview?.stats?.announcementsCount ?? 0}
          </div>
        </div>
      </div>

      {/* Profile Overview + Digital ID Shortcut */}
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-black p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Profile Overview</h2>
            {user?.status && <StatusBadge status={user.status} />}
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div>
              <div className="text-xs text-slate-400">Full Name</div>
              <div className="font-semibold text-white">{user?.fullName}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Role / Control Number</div>
              <div className="font-display font-bold text-blue-400">
                {user?.controlNumber || user?.linkedControlNumber || user?.role}
              </div>
            </div>
            {user?.vehicle && (
              <div>
                <div className="text-xs text-slate-400">Registered Vehicle</div>
                <div className="text-slate-200">
                  {user.vehicle.make} {user.vehicle.model} ({user.vehicle.year}{' '}
                  {user.vehicle.variant}) • {user.vehicle.plateNumber}
                </div>
              </div>
            )}
          </div>

          <Link
            to="/digital-id"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:border-blue-500/50 hover:bg-slate-800"
          >
            Open Digital ID & Sticker Badge
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Upcoming Car Meets */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Upcoming Car Meets</h2>
            <Link to="/events" className="text-xs font-semibold text-blue-400 hover:text-blue-300">
              All Events →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {(overview?.upcomingEvents || []).slice(0, 3).map((ev) => (
              <div
                key={ev._id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-blue-400">{ev.category}</span>
                    <span className="text-xs text-slate-600">•</span>
                    <span className="text-xs text-slate-400">{ev.chapter}</span>
                  </div>
                  <div className="mt-1 font-semibold text-white">{ev.title}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-blue-500" />
                    {ev.location}
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-xs font-semibold text-slate-200">
                    {new Date(ev.eventDate).toLocaleDateString('en-PH', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </div>
                  <div className="mt-1">
                    <StatusBadge status={ev.status} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* My Meets Attended */}
      <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">My Meets Attended</h2>
            <p className="text-xs text-slate-400">
              Official car meets and club runs where your Control Number was checked in.
            </p>
          </div>
          <span className="rounded-full bg-blue-600/15 px-3 py-1 font-display text-xs font-bold text-blue-400 ring-1 ring-blue-500/30">
            {attendance.length} Attended
          </span>
        </div>

        {attendance.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs text-slate-400">
            No meet attendance recorded yet. Present your Digital ID / Control Number at the next
            club meet!
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {attendance.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <div className="text-xs font-semibold text-blue-400">
                  {item.event?.category || 'Club Meet'}
                </div>
                <div className="mt-1 font-semibold text-white">{item.event?.title}</div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-blue-500" />
                  {item.event?.location}
                </div>
                <div className="mt-2 text-[11px] text-slate-400">
                  Checked in:{' '}
                  {new Date(item.checked_in_at).toLocaleDateString('en-PH', {
                    dateStyle: 'medium',
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Latest Announcements */}
      <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Latest Announcements</h2>
          <Link to="/events" className="text-xs font-semibold text-blue-400 hover:text-blue-300">
            Manage / View All →
          </Link>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {(overview?.announcements || []).slice(0, 3).map((a) => (
            <div key={a._id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge status={a.priority} />
                <span className="text-[11px] text-slate-400">
                  {new Date(a.publishedAt).toLocaleDateString('en-PH')}
                </span>
              </div>
              <h3 className="mt-3 font-semibold text-white">{a.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{a.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

