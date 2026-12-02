import express from 'express';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { mapAnnouncementRow } from '../utils/mappers.js';

const router = express.Router();

// GET /api/announcements
router.get('/', async (_req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .order('pinned', { ascending: false })
      .order('published_at', { ascending: false });

    if (error) throw new Error(error.message);
    return res.json({ announcements: (data || []).map(mapAnnouncementRow) });
  } catch {
    return res.status(500).json({ message: 'Failed to load announcements' });
  }
});

// POST /api/announcements
router.post(
  '/',
  requireAuth,
  requireRoles('SUPER_ADMIN', 'OFFICER'),
  [
    body('title').trim().notEmpty().withMessage('Announcement title is required'),
    body('content').trim().notEmpty().withMessage('Announcement content is required'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('announcements')
        .insert({
          title: req.body.title,
          content: req.body.content,
          priority: req.body.priority || 'NORMAL',
          pinned: Boolean(req.body.pinned),
          published_at: new Date().toISOString(),
          author_name: `${req.user.fullName} (${req.user.title || req.user.role})`,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return res
        .status(201)
        .json({ message: 'Announcement posted', announcement: mapAnnouncementRow(data) });
    } catch {
      return res.status(500).json({ message: 'Failed to post announcement' });
    }
  }
);

// PUT /api/announcements/:id
router.put('/:id', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const updates = { updated_at: new Date().toISOString() };
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.content !== undefined) updates.content = req.body.content;
    if (req.body.priority !== undefined) updates.priority = req.body.priority;
    if (req.body.pinned !== undefined) updates.pinned = Boolean(req.body.pinned);

    const { data, error } = await supabase
      .from('announcements')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return res.status(404).json({ message: 'Announcement not found' });
    }
    return res.json({ message: 'Announcement updated', announcement: mapAnnouncementRow(data) });
  } catch {
    return res.status(500).json({ message: 'Failed to update announcement' });
  }
});

// DELETE /api/announcements/:id
router.delete('/:id', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('announcements')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return res.status(404).json({ message: 'Announcement not found' });
    }
    return res.json({ message: 'Announcement deleted' });
  } catch {
    return res.status(500).json({ message: 'Failed to delete announcement' });
  }
});

export default router;
