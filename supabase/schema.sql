-- WIGO SOCIETY — Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor: https://supabase.com/dashboard/project/wsymachmsciodonqwevd/sql

create extension if not exists "pgcrypto";

-- 1. Persistent Counter for Permanent Control Numbers (WS-0001, WS-0002, ...)
create table if not exists public.counters (
  id text primary key,
  seq integer not null default 0 check (seq >= 0)
);

insert into public.counters (id, seq)
values ('member_control_number', 0)
on conflict (id) do nothing;

-- Atomic function to generate next WS-XXXX Control Number (never reused)
create or replace function public.generate_next_control_number()
returns text
language plpgsql
as $$
declare
  next_seq integer;
begin
  insert into public.counters (id, seq)
  values ('member_control_number', 1)
  on conflict (id) do update set seq = public.counters.seq + 1
  returning seq into next_seq;

  return 'WS-' || lpad(next_seq::text, 4, '0');
end;
$$;

create or replace function public.sync_control_number_counter(min_seq integer)
returns void
language plpgsql
as $$
begin
  insert into public.counters (id, seq)
  values ('member_control_number', min_seq)
  on conflict (id) do update set seq = greatest(public.counters.seq, min_seq);
end;
$$;

-- 2. Members Table
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  control_number text not null unique check (control_number ~ '^WS-[0-9]{4,}$'),
  full_name text not null,
  email text not null unique,
  password_hash text not null,
  phone text not null,
  home_address text not null,
  profile_picture text not null default '',
  vehicle_make text not null default 'Toyota',
  vehicle_model text not null default 'Wigo',
  vehicle_variant text not null default '1.0 G AT',
  vehicle_year integer not null default 2023 check (vehicle_year between 2012 and 2030),
  vehicle_color text not null default 'Silver Metallic',
  vehicle_plate_number text not null default '',
  vehicle_chapter text not null default 'Metro Manila',
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'PENDING', 'INACTIVE', 'DEACTIVATED')),
  sticker_issued boolean not null default true,
  qr_data_url text not null default '',
  dpa_consent_accepted boolean not null default true,
  dpa_consent_accepted_at timestamptz not null default now(),
  dpa_consent_version text not null default 'RA-10173-v1',
  date_registered timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_members_control_number on public.members (control_number);
create index if not exists idx_members_status on public.members (status);

-- 3. Emergency Contacts Table (Restricted to Officers & Super Admins)
create table if not exists public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.members(id) on delete cascade,
  control_number text not null unique,
  contact_person text not null,
  relationship text not null,
  contact_number text not null,
  blood_type text not null default 'Unspecified',
  medical_conditions text not null default 'None declared',
  notes text not null default '',
  last_updated_by text not null default 'Member Self-Service',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_emergency_control_number on public.emergency_contacts (control_number);

-- 4. Admins & Officers Table
create table if not exists public.admins (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'OFFICER' check (role in ('SUPER_ADMIN', 'OFFICER')),
  title text not null default 'Club Officer',
  linked_control_number text not null default '',
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Events Table
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  location text not null,
  event_date timestamptz not null,
  category text not null default 'Car Meet' check (category in ('Car Meet', 'Fun Run', 'Charity Drive', 'Track Day', 'Tech Clinic', 'General Assembly')),
  chapter text not null default 'All Chapters',
  status text not null default 'UPCOMING' check (status in ('UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED')),
  cover_image text not null default '',
  created_by text not null default 'WIGO SOCIETY Admin',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_events_date on public.events (event_date);

-- 6. Announcements Table
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  priority text not null default 'NORMAL' check (priority in ('NORMAL', 'IMPORTANT', 'URGENT')),
  pinned boolean not null default false,
  published_at timestamptz not null default now(),
  author_name text not null default 'WIGO SOCIETY Secretariat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


-- 7. Event Attendance Table (Tracks which meets each member attended)
create table if not exists public.event_attendance (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  control_number text not null,
  checked_in_at timestamptz not null default now(),
  checked_in_by text not null default 'Club Officer',
  unique (event_id, member_id)
);

create index if not exists idx_attendance_event on public.event_attendance (event_id);
create index if not exists idx_attendance_member on public.event_attendance (member_id);

-- 8. Club Sponsors & Partner Car Shops Table
create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Car Shop & PMS',
  tier text not null default 'OFFICIAL PARTNER' check (tier in ('TITLE SPONSOR', 'GOLD PARTNER', 'OFFICIAL PARTNER')),
  location text not null,
  discount_offer text not null,
  perks text not null,
  contact_info text not null default '',
  map_url text not null default '',
  is_active boolean not null default true,
  created_by text not null default 'WIGO SOCIETY Admin',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Member Vehicle Photo Column
alter table public.members add column if not exists vehicle_image text not null default '';

-- 10. Optional OG Tag on Members
alter table public.members add column if not exists is_og boolean not null default false;

-- 11. Event RSVPs Table ("I'm Going" headcount)
create table if not exists public.event_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  control_number text not null,
  created_at timestamptz not null default now(),
  unique (event_id, member_id)
);

create index if not exists idx_rsvps_event on public.event_rsvps (event_id);
