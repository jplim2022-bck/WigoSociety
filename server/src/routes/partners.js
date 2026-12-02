import express from 'express';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { mapPartnerRow } from '../utils/mappers.js';

const router = express.Router();

// GET /api/partners - List club sponsors & partner car shops
router.get('/', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { q = '', category = '' } = req.query;

    let query = supabase
      .from('partners')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (category && category !== 'ALL') {
      query = query.eq('category', category);
    }
    if (q.trim()) {
      const term = q.trim();
      query = query.or(
        `name.ilike.%${term}%,location.ilike.%${term}%,discount_offer.ilike.%${term}%,perks.ilike.%${term}%`
      );
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return res.json({ partners: (data || []).map(mapPartnerRow) });
  } catch (err) {
    console.error('[Partners List Error]', err);
    return res.status(500).json({ message: 'Failed to load club sponsors and partners' });
  }
});

// POST /api/partners - Admin/Officer post a new sponsor or car shop partner
router.post(
  '/',
  requireAuth,
  requireRoles('SUPER_ADMIN', 'OFFICER'),
  [
    body('name').trim().notEmpty().withMessage('Shop or sponsor name is required'),
    body('location').trim().notEmpty().withMessage('Shop location is required'),
    body('discountOffer').trim().notEmpty().withMessage('Discount offer is required'),
    body('perks').trim().notEmpty().withMessage('Member perks description is required'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('partners')
        .insert({
          name: req.body.name,
          category: req.body.category || 'Car Shop & PMS',
          tier: req.body.tier || 'OFFICIAL PARTNER',
          location: req.body.location,
          discount_offer: req.body.discountOffer,
          perks: req.body.perks,
          contact_info: req.body.contactInfo || '',
          map_url: req.body.mapUrl || '',
          is_active: true,
          created_by: req.user.fullName,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return res.status(201).json({
        message: 'Sponsor / Partner car shop published',
        partner: mapPartnerRow(data),
      });
    } catch (err) {
      console.error('[Create Partner Error]', err);
      return res.status(500).json({ message: 'Failed to add sponsor / partner' });
    }
  }
);

// PUT /api/partners/:id
router.put('/:id', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const updates = { updated_at: new Date().toISOString() };
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.category !== undefined) updates.category = req.body.category;
    if (req.body.tier !== undefined) updates.tier = req.body.tier;
    if (req.body.location !== undefined) updates.location = req.body.location;
    if (req.body.discountOffer !== undefined) updates.discount_offer = req.body.discountOffer;
    if (req.body.perks !== undefined) updates.perks = req.body.perks;
    if (req.body.contactInfo !== undefined) updates.contact_info = req.body.contactInfo;
    if (req.body.mapUrl !== undefined) updates.map_url = req.body.mapUrl;

    const { data, error } = await supabase
      .from('partners')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return res.status(404).json({ message: 'Partner not found' });
    }
    return res.json({ message: 'Partner updated', partner: mapPartnerRow(data) });
  } catch {
    return res.status(500).json({ message: 'Failed to update partner' });
  }
});

// DELETE /api/partners/:id
router.delete('/:id', requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('partners')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return res.status(404).json({ message: 'Partner not found' });
    }
    return res.json({ message: 'Partner removed' });
  } catch {
    return res.status(500).json({ message: 'Failed to delete partner' });
  }
});

export default router;

