import bcrypt from 'bcryptjs';
import { getSupabase } from '../config/supabase.js';
import { generateMemberQrDataUrl } from './qr.js';

export async function generateNextControlNumber() {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('generate_next_control_number');
  if (error) {
    throw new Error(`Failed to generate control number: ${error.message}`);
  }
  return data;
}

export async function seedInitialData() {
  const supabase = getSupabase();

  const { count: adminCount, error: adminErr } = await supabase
    .from('admins')
    .select('id', { count: 'exact', head: true });

  if (adminErr) {
    throw new Error(`Supabase admins check failed: ${adminErr.message}`);
  }

  if ((adminCount || 0) === 0) {
    const superAdminHash = await bcrypt.hash('WigoAdmin2026!', 12);
    const officerHash = await bcrypt.hash('WigoOfficer2026!', 12);

    await supabase.from('admins').insert([
      {
        full_name: 'Marco Villanueva',
        email: 'superadmin@wigosociety.ph',
        password_hash: superAdminHash,
        role: 'SUPER_ADMIN',
        title: 'Club President & Founder',
        linked_control_number: 'WS-0001',
        is_active: true,
      },
      {
        full_name: 'Clarisse Mendoza',
        email: 'officer@wigosociety.ph',
        password_hash: officerHash,
        role: 'OFFICER',
        title: 'Safety & Membership Officer',
        linked_control_number: 'WS-0002',
        is_active: true,
      },
    ]);
  }

  const { count: memberCount } = await supabase
    .from('members')
    .select('id', { count: 'exact', head: true });

  if ((memberCount || 0) === 0) {
    const defaultPasswordHash = await bcrypt.hash('WigoMember2026!', 12);

    const sampleMembers = [
      {
        control_number: 'WS-0001',
        full_name: 'Juan Dela Cruz',
        email: 'juan.delacruz@wigosociety.ph',
        password_hash: defaultPasswordHash,
        phone: '+63 917 555 0101',
        home_address: '142 Katipunan Ave, Loyola Heights, Quezon City',
        profile_picture:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
        vehicle_make: 'Toyota',
        vehicle_model: 'Wigo',
        vehicle_variant: '1.0 G CVT (2nd Gen)',
        vehicle_year: 2024,
        vehicle_color: 'Red Mica Metallic',
        vehicle_plate_number: 'NAA 4821',
        vehicle_chapter: 'Metro Manila North',
        status: 'ACTIVE',
        sticker_issued: true,
        date_registered: '2025-01-15T00:00:00.000Z',
        emergency: {
          contact_person: 'Maria Dela Cruz',
          relationship: 'Spouse',
          contact_number: '+63 917 555 0199',
          blood_type: 'O+',
          medical_conditions: 'None declared',
          notes: 'Prefers St. Luke’s Medical Center QC in case of emergency.',
        },
      },
      {
        control_number: 'WS-0002',
        full_name: 'Clarisse Mendoza',
        email: 'clarisse.mendoza@wigosociety.ph',
        password_hash: defaultPasswordHash,
        phone: '+63 918 555 0202',
        home_address: '88 Aguirre Ave, BF Homes, Parañaque City',
        profile_picture:
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
        vehicle_make: 'Toyota',
        vehicle_model: 'Wigo',
        vehicle_variant: '1.0 TRD S AT',
        vehicle_year: 2022,
        vehicle_color: 'Pearl White',
        vehicle_plate_number: 'NFK 9104',
        vehicle_chapter: 'Metro Manila South',
        status: 'ACTIVE',
        sticker_issued: true,
        date_registered: '2025-02-03T00:00:00.000Z',
        emergency: {
          contact_person: 'Roberto Mendoza',
          relationship: 'Father',
          contact_number: '+63 918 555 0288',
          blood_type: 'A+',
          medical_conditions: 'Mild asthma (carries inhaler)',
          notes: 'Emergency kit stored in trunk.',
        },
      },
      {
        control_number: 'WS-0003',
        full_name: 'Paolo Santos',
        email: 'paolo.santos@wigosociety.ph',
        password_hash: defaultPasswordHash,
        phone: '+63 927 555 0303',
        home_address: '27 Paseo de Roxas, Bel-Air, Makati City',
        profile_picture:
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
        vehicle_make: 'Toyota',
        vehicle_model: 'Wigo',
        vehicle_variant: '1.0 G MT',
        vehicle_year: 2021,
        vehicle_color: 'Attitude Black Mica',
        vehicle_plate_number: 'NGM 2235',
        vehicle_chapter: 'Makati / BGC',
        status: 'ACTIVE',
        sticker_issued: true,
        date_registered: '2025-03-10T00:00:00.000Z',
        emergency: {
          contact_person: 'Elena Santos',
          relationship: 'Mother',
          contact_number: '+63 927 555 0377',
          blood_type: 'B+',
          medical_conditions: 'None declared',
          notes: 'No known drug allergies.',
        },
      },
      {
        control_number: 'WS-0004',
        full_name: 'Kristine Reyes',
        email: 'kristine.reyes@wigosociety.ph',
        password_hash: defaultPasswordHash,
        phone: '+63 919 555 0404',
        home_address: '19 Solenad Drive, Nuvali, Santa Rosa, Laguna',
        profile_picture:
          'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=300&q=80',
        vehicle_make: 'Toyota',
        vehicle_model: 'Wigo',
        vehicle_variant: '1.0 E MT',
        vehicle_year: 2023,
        vehicle_color: 'Silver Metallic',
        vehicle_plate_number: 'DBG 7742',
        vehicle_chapter: 'Laguna / South Luzon',
        status: 'ACTIVE',
        sticker_issued: true,
        date_registered: '2025-04-21T00:00:00.000Z',
        emergency: {
          contact_person: 'Jericho Reyes',
          relationship: 'Brother',
          contact_number: '+63 919 555 0455',
          blood_type: 'AB+',
          medical_conditions: 'Penicillin allergy',
          notes: 'Avoid penicillin-based antibiotics.',
        },
      },
      {
        control_number: 'WS-0005',
        full_name: 'Miguel Bautista',
        email: 'miguel.bautista@wigosociety.ph',
        password_hash: defaultPasswordHash,
        phone: '+63 906 555 0505',
        home_address: '514 Marcos Highway, Antipolo City, Rizal',
        profile_picture:
          'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80',
        vehicle_make: 'Toyota',
        vehicle_model: 'Wigo',
        vehicle_variant: '1.0 G CVT (All-New)',
        vehicle_year: 2025,
        vehicle_color: 'Yellow SE',
        vehicle_plate_number: 'NEQ 5109',
        vehicle_chapter: 'Rizal East',
        status: 'PENDING',
        sticker_issued: false,
        date_registered: '2026-01-12T00:00:00.000Z',
        emergency: {
          contact_person: 'Andrea Bautista',
          relationship: 'Spouse',
          contact_number: '+63 906 555 0566',
          blood_type: 'O-',
          medical_conditions: 'None declared',
          notes: 'Available 24/7 at emergency contact.',
        },
      },
      {
        control_number: 'WS-0006',
        full_name: 'Rafael Soriano',
        email: 'rafael.soriano@wigosociety.ph',
        password_hash: defaultPasswordHash,
        phone: '+63 915 555 0606',
        home_address: '103 Session Road Ext., Baguio City',
        profile_picture:
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
        vehicle_make: 'Toyota',
        vehicle_model: 'Wigo',
        vehicle_variant: '1.0 G AT',
        vehicle_year: 2019,
        vehicle_color: 'Gray Metallic',
        vehicle_plate_number: 'YAA 3310',
        vehicle_chapter: 'North Luzon',
        status: 'DEACTIVATED',
        sticker_issued: true,
        date_registered: '2024-11-05T00:00:00.000Z',
        emergency: {
          contact_person: 'Lorna Soriano',
          relationship: 'Mother',
          contact_number: '+63 915 555 0644',
          blood_type: 'A-',
          medical_conditions: 'None declared',
          notes: 'Control number permanently retired upon deactivation.',
        },
      },
    ];

    for (const item of sampleMembers) {
      const { emergency, ...memberData } = item;
      const { qrDataUrl } = await generateMemberQrDataUrl(memberData.control_number);
      const { data: created, error: insertErr } = await supabase
        .from('members')
        .insert({ ...memberData, qr_data_url: qrDataUrl })
        .select('id, control_number')
        .single();

      if (insertErr) {
        throw new Error(`Failed seeding member ${memberData.control_number}: ${insertErr.message}`);
      }

      await supabase.from('emergency_contacts').insert({
        member_id: created.id,
        control_number: created.control_number,
        ...emergency,
        last_updated_by: 'Initial Seed',
      });
    }

    await supabase.rpc('sync_control_number_counter', { min_seq: 6 });
  }

  const { count: eventCount } = await supabase
    .from('events')
    .select('id', { count: 'exact', head: true });

  if ((eventCount || 0) === 0) {
    await supabase.from('events').insert([
      {
        title: 'WIGO SOCIETY Night Meet & Sticker Distribution',
        description:
          'Monthly evening tambay, official WS sticker badge claiming for newly verified members, and night photography session.',
        location: 'Arca South Open Grounds, Taguig City',
        event_date: '2026-12-19T18:30:00+08:00',
        category: 'Car Meet',
        chapter: 'Metro Manila',
        status: 'UPCOMING',
        created_by: 'Marco Villanueva',
      },
      {
        title: 'Tagaytay Sunrise Fun Run & Coffee Cruise',
        description:
          'Early morning convoy from SLEX Mamplasan Shell to Tagaytay Ridge. Safety briefing at 5:00 AM sharp. Two-way radios on Channel 4.',
        location: 'SLEX Mamplasan Petron to Tagaytay Highlands',
        event_date: '2027-01-10T05:00:00+08:00',
        category: 'Fun Run',
        chapter: 'All Chapters',
        status: 'UPCOMING',
        created_by: 'Clarisse Mendoza',
      },
      {
        title: 'Wigo PMS & Defensive Driving Tech Clinic',
        description:
          'Hands-on preventive maintenance workshop, tire safety check, and emergency roadside response orientation led by club officers.',
        location: 'Toyota Pasig Service Annex, C5 Road',
        event_date: '2027-01-24T09:00:00+08:00',
        category: 'Tech Clinic',
        chapter: 'Metro Manila North',
        status: 'UPCOMING',
        created_by: 'Clarisse Mendoza',
      },
    ]);
  }

  const { count: annCount } = await supabase
    .from('announcements')
    .select('id', { count: 'exact', head: true });

  if ((annCount || 0) === 0) {
    await supabase.from('announcements').insert([
      {
        title: '2026 Official QR Sticker & Digital ID Rollout',
        content:
          'All active WIGO SOCIETY members must ensure their emergency contact details are up to date. Physical windshield stickers carry your permanent WS-XXXX Control Number and scannable QR verification link.',
        priority: 'IMPORTANT',
        pinned: true,
        published_at: '2026-11-28T10:00:00+08:00',
        author_name: 'Marco Villanueva (Club President)',
      },
      {
        title: 'Convoy Discipline & Road Courtesy Reminder',
        content:
          'During official fun runs and meets, strictly observe speed limits, maintain safe braking distances, and follow marshal signals. No reckless revving or street racing.',
        priority: 'URGENT',
        pinned: true,
        published_at: '2026-11-25T15:30:00+08:00',
        author_name: 'Clarisse Mendoza (Safety Officer)',
      },
      {
        title: 'Data Privacy Compliance Notice (RA 10173)',
        content:
          'Public QR scans only display your name, Control Number, vehicle, and membership validity. Home addresses and emergency contacts are strictly restricted to authorized club officers.',
        priority: 'NORMAL',
        pinned: false,
        published_at: '2026-11-20T09:00:00+08:00',
        author_name: 'WIGO SOCIETY Secretariat',
      },
    ]);
  }
}
