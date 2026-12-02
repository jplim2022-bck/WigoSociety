import express from 'express';
import { getSupabase } from '../config/supabase.js';
import { mapAnnouncementRow, mapEventRow } from '../utils/mappers.js';

const router = express.Router();

// GET /api/public/verify/:controlNumber
// Strict public verification endpoint: NEVER returns private addresses, phone numbers, email, or emergency contacts.
router.get('/verify/:controlNumber', async (req, res) => {
  try {
    const raw = (req.params.controlNumber || '').trim().toUpperCase();
    if (!raw) {
      return res.status(400).json({ valid: false, message: 'Control Number is required' });
    }

    const supabase = getSupabase();
    const { data: member } = await supabase
      .from('members')
      .select(
        'control_number, full_name, profile_picture, vehicle_make, vehicle_model, vehicle_variant, vehicle_year, vehicle_color, vehicle_chapter, status, sticker_issued, date_registered'
      )
      .eq('control_number', raw)
      .maybeSingle();

    if (!member) {
      return res.status(404).json({
        valid: false,
        controlNumber: raw,
        message: 'No WIGO SOCIETY member record found for this Control Number.',
      });
    }

    const isValid = member.status === 'ACTIVE';

    return res.json({
      valid: isValid,
      organization: 'WIGO SOCIETY',
      member: {
        controlNumber: member.control_number,
        fullName: member.full_name,
        profilePicture: member.profile_picture,
        vehicle: `${member.vehicle_make} ${member.vehicle_model} (${member.vehicle_year} ${member.vehicle_variant})`,
        vehicleColor: member.vehicle_color,
        chapter: member.vehicle_chapter,
        status: member.status,
        stickerIssued: member.sticker_issued,
        dateRegistered: member.date_registered,
      },
      verifiedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Verify Error]', err);
    return res.status(500).json({ valid: false, message: 'Verification service error' });
  }
});

// GET /api/public/overview
router.get('/overview', async (_req, res) => {
  try {
    const supabase = getSupabase();
    const [totalRes, activeRes, eventsRes, annRes] = await Promise.all([
      supabase.from('members').select('id', { count: 'exact', head: true }),
      supabase.from('members').select('id', { count: 'exact', head: true }).eq('status', 'ACTIVE'),
      supabase
        .from('events')
        .select('*')
        .in('status', ['UPCOMING', 'ONGOING'])
        .gte('event_date', new Date().toISOString())
        .order('event_date', { ascending: true })
        .limit(6),
      supabase
        .from('announcements')
        .select('*')
        .order('pinned', { ascending: false })
        .order('published_at', { ascending: false })
        .limit(6),
    ]);

    const upcomingEvents = (eventsRes.data || []).map(mapEventRow);
    const announcements = (annRes.data || []).map(mapAnnouncementRow);

    return res.json({
      stats: {
        totalMembers: totalRes.count || 0,
        activeMembers: activeRes.count || 0,
        upcomingEventsCount: upcomingEvents.length,
        announcementsCount: announcements.length,
      },
      upcomingEvents,
      announcements,
    });
  } catch (err) {
    console.error('[Overview Error]', err);
    return res.status(500).json({ message: 'Failed to load club overview' });
  }
});

export default router;
