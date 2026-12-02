import express from 'express';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { mapEventRow } from '../utils/mappers.js';

const router = express.Router();

// GET /api/events
router.get('/', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { status = '' } = req.query;

    let query = supabase.from('events').select('*').order('event_date', { ascending: true });
    if (status && status !== 'ALL') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return res.json({ events: (data || []).map(mapEventRow) });
  } catch {
    return res.status(500).json({ message: 'Failed to load events' });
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
