import express from 'express';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { mapEventRow } from '../utils/mappers.js';

const router = express.Router();

async function resolveMemberIdForUser(supabase, user) {
  if (!user) return null;
  if (user.userType === 'MEMBER') return { id: user.id, controlNumber: user.controlNumber };
  if (user.linkedControlNumber) {
    const { data } = await supabase
      .from('members')
      .select('id, control_number')
      .eq('control_number', user.linkedControlNumber)
      .maybeSingle();
    if (data) return { id: data.id, controlNumber: data.control_number };
  }
  return null;
}

// GET /api/events
router.get('/', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { status = '' } = req.query;

    let currentMemberId = null;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(
          authHeader.slice(7).trim(),
          process.env.JWT_SECRET || 'wigo_society_dev_secret'
        );
        if (decoded.userType === 'MEMBER') {
          currentMemberId = decoded.id;
        } else if (decoded.userType === 'ADMIN') {
          const { data: adm } = await supabase
            .from('admins')
            .select('linked_control_number')
            .eq('id', decoded.id)
            .maybeSingle();
          if (adm?.linked_control_number) {
            const { data: mem } = await supabase
              .from('members')
              .select('id')
              .eq('control_number', adm.linked_control_number)
              .maybeSingle();
            currentMemberId = mem?.id || null;
          }
        }
      } catch {
        // Ignore optional invalid token on public events listing
      }
    }

    let query = supabase.from('events').select('*').order('event_date', { ascending: true });
    if (status && status !== 'ALL') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    // Load RSVP counts gracefully (in case event_rsvps table isn't created yet)
    let rsvpCounts = {};
    let userGoingSet = new Set();
    const { data: rsvps, error: rsvpErr } = await supabase
      .from('event_rsvps')
      .select('event_id, member_id');
    if (!rsvpErr && rsvps) {
      for (const r of rsvps) {
        rsvpCounts[r.event_id] = (rsvpCounts[r.event_id] || 0) + 1;
        if (currentMemberId && r.member_id === currentMemberId) {
          userGoingSet.add(r.event_id);
        }
      }
    }

    return res.json({
      events: (data || []).map((row) => ({
        ...mapEventRow(row),
        rsvpCount: rsvpCounts[row.id] || 0,
        userGoing: userGoingSet.has(row.id),
      })),
    });
  } catch {
    return res.status(500).json({ message: 'Failed to load events' });
  }
});

// POST /api/events/:id/rsvp - Toggle "I'm Going" RSVP for logged-in member/officer
router.post('/:id/rsvp', requireAuth, async (req, res) => {
  try {
    const supabase = getSupabase();
    const resolved = await resolveMemberIdForUser(supabase, req.user);
    if (!resolved) {
      return res.status(400).json({ message: 'Your account is not linked to a member Control Number' });
    }

    const { data: existing, error: lookupErr } = await supabase
      .from('event_rsvps')
      .select('id')
      .eq('event_id', req.params.id)
      .eq('member_id', resolved.id)
      .maybeSingle();

    if (lookupErr) {
      return res.status(500).json({ message: 'RSVP table not ready. Please run event_rsvps SQL in Supabase.' });
    }

    if (existing) {
      await supabase.from('event_rsvps').delete().eq('id', existing.id);
      return res.json({ going: false, message: 'RSVP cancelled' });
    }

    await supabase.from('event_rsvps').insert({
      event_id: req.params.id,
      member_id: resolved.id,
      control_number: resolved.controlNumber,
    });
    return res.json({ going: true, message: 'You are marked as Going!' });
  } catch {
    return res.status(500).json({ message: 'Failed to update RSVP' });
  }
});

// POST /api/events
router.post(
  '/',
  requireAuth,
  requireRoles('SUPER_ADMIN', 'OFFICER'),
  [
    body('title').trim().notEmpty().withMessage('Event title is required'),
    body('description').trim().notEmpty().withMessage('Event description is required'),
    body('location').trim().notEmpty().withMessage('Event location is required'),
    body('eventDate').isISO8601().withMessage('Valid event date is required'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('events')
        .insert({
          title: req.body.title,
          description: req.body.description,
          location: req.body.location,
          event_date: new Date(req.body.eventDate).toISOString(),
          category: req.body.category || 'Car Meet',
          chapter: req.body.chapter || 'All Chapters',
          status: req.body.status || 'UPCOMING',
          cover_image: req.body.coverImage || '',
          created_by: req.user.fullName,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return res.status(201).json({ message: 'Event published', event: mapEventRow(data) });
    } catch {
      return res.status(500).json({ message: 'Failed to create event' });
    }
  }
);

// PUT /api/events/:id
router.put('/:id', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const updates = { updated_at: new Date().toISOString() };
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.location !== undefined) updates.location = req.body.location;
    if (req.body.eventDate !== undefined)
      updates.event_date = new Date(req.body.eventDate).toISOString();
    if (req.body.category !== undefined) updates.category = req.body.category;
    if (req.body.chapter !== undefined) updates.chapter = req.body.chapter;
    if (req.body.status !== undefined) updates.status = req.body.status;

    const { data, error } = await supabase
      .from('events')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return res.status(404).json({ message: 'Event not found' });
    }
    return res.json({ message: 'Event updated', event: mapEventRow(data) });
  } catch {
    return res.status(500).json({ message: 'Failed to update event' });
  }
});

// DELETE /api/events/:id
router.delete('/:id', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('events')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return res.status(404).json({ message: 'Event not found' });
    }
    return res.json({ message: 'Event deleted' });
  } catch {
    return res.status(500).json({ message: 'Failed to delete event' });
  }
});

// GET /api/events/:id/attendance - List attendees for a meet (Officer / Super Admin)
router.get('/:id/attendance', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('event_attendance')
      .select('id, event_id, member_id, control_number, checked_in_at, checked_in_by, member:members(full_name, vehicle_variant, vehicle_plate_number, status)')
      .eq('event_id', req.params.id)
      .order('checked_in_at', { ascending: false });

    if (error) throw new Error(error.message);
    return res.json({ attendees: data || [] });
  } catch {
    return res.status(500).json({ message: 'Failed to load event attendance' });
  }
});

// POST /api/events/:id/attendance - Check in a member by Control Number
router.post('/:id/attendance', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const cn = (req.body.controlNumber || '').trim().toUpperCase();
    if (!cn) {
      return res.status(400).json({ message: 'Control Number is required' });
    }

    const { data: member } = await supabase
      .from('members')
      .select('id, control_number, full_name')
      .eq('control_number', cn)
      .maybeSingle();

    if (!member) {
      return res.status(404).json({ message: `No member found with Control Number ${cn}` });
    }

    const { data: record, error } = await supabase
      .from('event_attendance')
      .upsert(
        {
          event_id: req.params.id,
          member_id: member.id,
          control_number: member.control_number,
          checked_in_at: new Date().toISOString(),
          checked_in_by: req.user.fullName,
        },
        { onConflict: 'event_id,member_id' }
      )
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return res.status(201).json({
      message: `${member.full_name} (${member.control_number}) marked present!`,
      record,
    });
  } catch {
    return res.status(500).json({ message: 'Failed to record attendance' });
  }
});

// DELETE /api/events/:id/attendance/:memberId
router.delete('/:id/attendance/:memberId', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    await supabase
      .from('event_attendance')
      .delete()
      .eq('event_id', req.params.id)
      .eq('member_id', req.params.memberId);

    return res.json({ message: 'Attendance removed' });
  } catch {
    return res.status(500).json({ message: 'Failed to remove attendance' });
  }
});

export default router;
