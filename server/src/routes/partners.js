import express from 'express';
import nodemailer from 'nodemailer';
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

// GET /api/partners/proposals - List pending sponsor proposals (Officers & Super Admins)
router.get(
  '/proposals',
  requireAuth,
  requireRoles('SUPER_ADMIN', 'OFFICER'),
  async (_req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('partners')
        .select('*')
        .eq('is_active', false)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return res.json({ proposals: (data || []).map(mapPartnerRow) });
    } catch (err) {
      console.error('[Sponsor Proposals List Error]', err);
      return res.status(500).json({ message: 'Failed to load pending sponsor proposals' });
    }
  }
);

// POST /api/partners/propose - Public sponsor / promo proposal submission (pending approval)
const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

router.post(
  '/propose',
  [
    body('name').trim().notEmpty().withMessage('Shop or sponsor name is required'),
    body('location').trim().notEmpty().withMessage('Shop location is required'),
    body('discountOffer').trim().notEmpty().withMessage('Discount or promo offer is required'),
    body('perks').trim().notEmpty().withMessage('Member perks description is required'),
    body('contactPerson').trim().notEmpty().withMessage('Contact person name is required'),
    body('contactInfo').trim().notEmpty().withMessage('Contact number, email, or FB page is required'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const {
        name,
        category,
        tier,
        location,
        discountOffer,
        perks,
        contactPerson,
        contactInfo,
        mapUrl,
      } = req.body;

      const { data, error } = await supabase
        .from('partners')
        .insert({
          name,
          category: category || 'Car Shop & PMS',
          tier: tier || 'OFFICIAL PARTNER',
          location,
          discount_offer: discountOffer,
          perks,
          contact_info: contactInfo,
          map_url: mapUrl || '',
          is_active: false,
          created_by: `Proposal • ${contactPerson}`,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);

      if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        try {
          const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: Number(process.env.SMTP_PORT || 465),
            secure: Number(process.env.SMTP_PORT || 465) === 465,
            auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
            },
          });
          await transporter.sendMail({
            from: `"WIGO SOCIETY" <${process.env.SMTP_USER}>`,
            to: process.env.SMTP_USER,
            subject: `WIGO SOCIETY — New Sponsor Proposal: ${name}`,
            html: `
              <div style="font-family: Arial, sans-serif; background: #050811; color: #f1f5f9; padding: 24px; border-radius: 12px;">
                <h2 style="color: #60a5fa; margin-top: 0;">New Sponsor / Partner Proposal</h2>
                <p><strong>Shop / Brand:</strong> ${escapeHtml(name)}</p>
                <p><strong>Category:</strong> ${escapeHtml(category || 'Car Shop & PMS')}</p>
                <p><strong>Proposed Tier:</strong> ${escapeHtml(tier || 'OFFICIAL PARTNER')}</p>
                <p><strong>Discount / Promo:</strong> ${escapeHtml(discountOffer)}</p>
                <p><strong>Perks:</strong> ${escapeHtml(perks)}</p>
                <p><strong>Location:</strong> ${escapeHtml(location)}</p>
                <p><strong>Contact Person:</strong> ${escapeHtml(contactPerson)}</p>
                <p><strong>Contact Info:</strong> ${escapeHtml(contactInfo)}</p>
                <p style="margin-top: 16px; color: #94a3b8; font-size: 12px;">Sign in as an Officer or Super Admin on the Sponsors page to approve or reject this proposal.</p>
              </div>
            `,
          });
        } catch (mailErr) {
          console.warn('[Sponsor Proposal Email Warning]', mailErr.message);
        }
      }

      return res.status(201).json({
        message:
          'Thank you! Your sponsorship proposal has been submitted and is pending WIGO SOCIETY Officer approval.',
        proposal: mapPartnerRow(data),
      });
    } catch (err) {
      console.error('[Submit Sponsor Proposal Error]', err);
      return res.status(500).json({ message: 'Failed to submit sponsorship proposal' });
    }
  }
);

// PATCH /api/partners/:id/approve - Approve & publish a pending sponsor proposal
router.patch(
  '/:id/approve',
  requireAuth,
  requireRoles('SUPER_ADMIN', 'OFFICER'),
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('partners')
        .update({
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', req.params.id)
        .select('*')
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (!data) {
        return res.status(404).json({ message: 'Sponsor proposal not found' });
      }
      return res.json({
        message: `${data.name} has been approved and published to Sponsors!`,
        partner: mapPartnerRow(data),
      });
    } catch {
      return res.status(500).json({ message: 'Failed to approve sponsor proposal' });
    }
  }
);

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

