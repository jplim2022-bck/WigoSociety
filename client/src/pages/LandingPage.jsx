import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  QrCode,
  Calendar,
  ArrowRight,
  Car,
  HeartPulse,
  Award,
  MapPin,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function LandingPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    apiRequest('/api/public/overview')
      .then(setOverview)
      .catch(() => { });
  }, []);

  return (
    <div className="animate-fade-up">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-black">
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-600/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-blue-400 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                Official Toyota Wigo Owners Community
              </div>

              <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Built for Wigo Owners. <br />
                <span className="text-blue-500">Connected by Passion.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Welcome to <strong className="text-white">WIGO SOCIETY</strong>, a community where
                Toyota Wigo owners come together. Enjoy easy access to your digital member ID,
                personalized membership information, and essential details that help keep our
                community connected and organized.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {user ? (
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition hover:bg-blue-500"
                  >
                    Open Member Portal
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition hover:bg-blue-500"
                    >
                      Join WIGO SOCIETY
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-slate-400 hover:bg-slate-800"
                    >
                      Member Portal Login
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <img
                src="/wigo-hero-bg.jpg"
                alt="WIGO SOCIETY Toyota Wigo Lineup"
                className="w-full rounded-2xl object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Live Stats Strip */}
      <section className="border-b border-slate-800/80 bg-slate-950/60">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div>
            <div className="text-xs font-medium text-slate-400 uppercase">Registered Members</div>
            <div className="mt-1 font-display text-3xl font-bold text-white">
              {overview?.stats?.totalMembers ?? '—'}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400 uppercase">Active Members</div>
            <div className="mt-1 font-display text-3xl font-bold text-emerald-400">
              {overview?.stats?.activeMembers ?? '—'}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400 uppercase">Upcoming Meets</div>
            <div className="mt-1 font-display text-3xl font-bold text-blue-500">
              {overview?.stats?.upcomingEventsCount ?? '—'}
            </div>
          </div>
        </div>
      </section>

      {/* Membership Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold text-white">
            Built for Community. <span className="text-blue-500">Engineered for Safety.</span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Every WIGO SOCIETY member receives a permanent Control Number (WS-XXXX) synchronized
            across your digital membership card, physical windshield sticker, and officer emergency
            registry.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Award,
              title: 'Permanent Control Number',
              desc: 'Unique WS-XXXX identifier permanently assigned to you and never reused.',
            },
            {
              icon: QrCode,
              title: 'QR Sticker Verification',
              desc: 'Instant public verification of membership status without exposing private data.',
            },
            {
              icon: HeartPulse,
              title: 'Emergency Registry',
              desc: 'Encrypted emergency contact & medical notes accessible only to authorized officers.',
            },
            {
              icon: Car,
              title: 'Convoys & Tech Clinics',
              desc: 'Monthly night meets, sunrise fun runs, PMS workshops, and regional chapters.',
            },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-6 transition hover:border-blue-500/40"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 text-blue-500 ring-1 ring-blue-500/20">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-white">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Events */}
      <section className="border-t border-slate-800/80 bg-slate-950/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-3xl font-bold text-white">Upcoming Club Activities</h2>
              <p className="mt-2 text-sm text-slate-400">
                Join fellow Toyota Wigo drivers at our next official meet or fun run.
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 hover:text-blue-300"
            >
              View all events <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {(overview?.upcomingEvents || []).slice(0, 3).map((ev) => (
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
                  <p className="mt-2 line-clamp-3 text-sm text-slate-400">{ev.description}</p>
                </div>

                <div className="mt-5 space-y-1.5 border-t border-slate-800 pt-4 text-xs text-slate-400">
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
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Join CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-blue-500/30 bg-gradient-to-r from-slate-900 via-[#0c1630] to-slate-900 p-8 sm:p-12">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-blue-400 uppercase">
                <ShieldCheck className="h-4 w-4" />
                Official Membership Registration
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">
                Ready to get your WS Control Number?
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Register your Toyota Wigo today, receive your instant Digital Member ID, and qualify
                for your official WIGO SOCIETY windshield sticker badge.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/register"
                className="rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/50 transition hover:bg-blue-500"
              >
                Register Now
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-slate-700 bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-slate-400"
              >
                Member Login
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

