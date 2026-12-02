import express from 'express';
import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { generateNextControlNumber } from '../utils/seed.js';
import { generateMemberQrDataUrl, getClientBaseUrl } from '../utils/qr.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { mapAdminRow, mapMemberRow } from '../utils/mappers.js';

const router = express.Router();

router.use(requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'));

// GET /api/admin/members
router.get('/members', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { q = '', status = '' } = req.query;

    let query = supabase
      .from('members')
      .select('*')
      .order('control_number', { ascending: true });

    if (status && status !== 'ALL') {
      query = query.eq('status', status);
    }
    if (q.trim()) {
      const term = q.trim();
      query = query.or(
        `full_name.ilike.%${term}%,control_number.ilike.%${term}%,email.ilike.%${term}%,vehicle_plate_number.ilike.%${term}%`
      );
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const { data: adminRows } = await supabase
      .from('admins')
      .select('linked_control_number, role, title')
      .eq('is_active', true);
    const roleByControl = {};
    for (const a of adminRows || []) {
      if (a.linked_control_number)
        roleByControl[a.linked_control_number] = { role: a.role, title: a.title || '' };
    }

    return res.json({
      members: (data || []).map((row) => {
        const info = roleByControl[row.control_number];
        const titleLower = (info?.title || '').toLowerCase();
        const isVP = titleLower.includes('vice president');
        const isPres = info?.role === 'SUPER_ADMIN' && titleLower.includes('president') && !isVP;
        return {
          ...mapMemberRow(row, { includePrivate: true }),
          isOfficer: Boolean(row.is_og) || info?.role === 'OFFICER' || titleLower === 'og',
          isPresident: isPres,
          isVicePresident: Boolean(isVP),
        };
      }),
    });
  } catch {
    return res.status(500).json({ message: 'Failed to load members' });
  }
});

// POST /api/admin/members
router.post(
  '/members',
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('email')
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail({ gmail_remove_dots: false }),
    body('phone').trim().notEmpty().withMessage('Contact number is required'),
    body('homeAddress').trim().notEmpty().withMessage('Home address is required'),
    body('vehicle.variant').trim().notEmpty().withMessage('Vehicle variant is required'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const {
        fullName,
        email,
        password,
        phone,
        homeAddress,
        profilePicture,
        vehicle,
        status,
        stickerIssued,
        emergency,
      } = req.body;

      const { data: existing } = await supabase
        .from('members')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (existing) {
        return res.status(409).json({ message: 'A member with this email already exists' });
      }

      const controlNumber = await generateNextControlNumber();
      const passwordHash = await bcrypt.hash(password || 'WigoMember2026!', 12);
      const { qrDataUrl } = await generateMemberQrDataUrl(controlNumber, getClientBaseUrl(req));

      const { data: member, error: insertErr } = await supabase
        .from('members')
        .insert({
          control_number: controlNumber,
          full_name: fullName,
          email,
          password_hash: passwordHash,
          phone,
          home_address: homeAddress,
          profile_picture: profilePicture || '',
          vehicle_make: vehicle?.make || 'Toyota',
          vehicle_model: vehicle?.model || 'Wigo',
          vehicle_variant: vehicle?.variant || '1.0 G CVT',
          vehicle_year: Number(vehicle?.year || 2024),
          vehicle_color: vehicle?.color || 'Silver Metallic',
          vehicle_plate_number: (vehicle?.plateNumber || '').toUpperCase(),
          vehicle_chapter: vehicle?.chapter || 'Metro Manila',
          vehicle_image: vehicle?.image || '',
          status: status || 'ACTIVE',
          sticker_issued: stickerIssued !== undefined ? Boolean(stickerIssued) : true,
          is_og: Boolean(req.body.isOg),
          qr_data_url: qrDataUrl,
          dpa_consent_accepted: true,
          dpa_consent_accepted_at: new Date().toISOString(),
          dpa_consent_version: 'RA-10173-v1',
        })
        .select('*')
        .single();

      if (insertErr) throw new Error(insertErr.message);

      await supabase.from('emergency_contacts').insert({
        member_id: member.id,
        control_number: controlNumber,
        contact_person: emergency?.contactPerson || 'Pending Update',
        relationship: emergency?.relationship || 'Family',
        contact_number: emergency?.contactNumber || phone,
        blood_type: emergency?.bloodType || 'Unspecified',
        medical_conditions: emergency?.medicalConditions || 'None declared',
        notes: emergency?.notes || '',
        last_updated_by: `${req.user.fullName} (${req.user.role})`,
      });

      return res.status(201).json({
        message: `Member created with Control Number ${controlNumber}`,
        member: mapMemberRow(member, { includePrivate: true }),
      });
    } catch (err) {
      console.error('[Admin Add Member Error]', err);
      return res.status(500).json({ message: 'Failed to add member' });
    }
  }
);

// PUT /api/admin/members/:id
router.put('/members/:id', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data: existing } = await supabase
      .from('members')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!existing) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const { fullName, email, phone, homeAddress, profilePicture, vehicle, status, stickerIssued } =
      req.body;

    const updates = { updated_at: new Date().toISOString() };
    if (fullName !== undefined) updates.full_name = fullName;
    if (email !== undefined) updates.email = email.toLowerCase();
    if (phone !== undefined) updates.phone = phone;
    if (homeAddress !== undefined) {
      updates.home_address = homeAddress;
      if (!vehicle?.chapter || vehicle.chapter === existing.vehicle_chapter) {
        updates.vehicle_chapter = homeAddress;
      }
    }
    if (profilePicture !== undefined) updates.profile_picture = profilePicture;
    if (status !== undefined) updates.status = status;
    if (stickerIssued !== undefined) updates.sticker_issued = Boolean(stickerIssued);
    if (req.body.isOg !== undefined) updates.is_og = Boolean(req.body.isOg);
    if (vehicle) {
      if (vehicle.make !== undefined) updates.vehicle_make = vehicle.make;
      if (vehicle.model !== undefined) updates.vehicle_model = vehicle.model;
      if (vehicle.variant !== undefined) updates.vehicle_variant = vehicle.variant;
      if (vehicle.year !== undefined) updates.vehicle_year = Number(vehicle.year);
      if (vehicle.color !== undefined) updates.vehicle_color = vehicle.color;
      if (vehicle.plateNumber !== undefined)
        updates.vehicle_plate_number = vehicle.plateNumber.toUpperCase();
      if (vehicle.chapter !== undefined) updates.vehicle_chapter = vehicle.chapter;
      if (vehicle.image !== undefined) updates.vehicle_image = vehicle.image;
    }

    const { data: updated, error } = await supabase
      .from('members')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .single();

    if (error) throw new Error(error.message);

    // Keep linked Admin/Officer account name in sync with Member record
    if (fullName !== undefined && updated.control_number) {
      await supabase
        .from('admins')
        .update({ full_name: updated.full_name, updated_at: new Date().toISOString() })
        .eq('linked_control_number', updated.control_number);
    }

    return res.json({
      message: 'Member updated successfully',
      member: mapMemberRow(updated, { includePrivate: true }),
    });
  } catch {
    return res.status(500).json({ message: 'Failed to update member' });
  }
});

// POST /api/admin/members/:id/qr
router.post('/members/:id/qr', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data: member } = await supabase
      .from('members')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const { verificationUrl, qrDataUrl } = await generateMemberQrDataUrl(
      member.control_number,
      getClientBaseUrl(req)
    );
    await supabase.from('members').update({ qr_data_url: qrDataUrl }).eq('id', member.id);

    return res.json({
      message: `QR code generated for ${member.control_number}`,
      controlNumber: member.control_number,
      verificationUrl,
      qrDataUrl,
    });
  } catch {
    return res.status(500).json({ message: 'Failed to generate QR code' });
  }
});

// PATCH /api/admin/members/:id/approve - Approve a PENDING member registration
router.patch('/members/:id/approve', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data: member, error } = await supabase
      .from('members')
      .update({ status: 'ACTIVE', updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }
    return res.json({
      message: `${member.full_name} (${member.control_number}) has been approved and is now ACTIVE!`,
      member: mapMemberRow(member, { includePrivate: true }),
    });
  } catch {
    return res.status(500).json({ message: 'Failed to approve member' });
  }
});

// POST /api/admin/members/:id/make-officer - Promote an active member to Club Officer (SUPER_ADMIN only)
router.post('/members/:id/make-officer', requireRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data: member } = await supabase
      .from('members')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const { data: existingAdmin } = await supabase
      .from('admins')
      .select('*')
      .or(`email.eq.${member.email},linked_control_number.eq.${member.control_number}`)
      .maybeSingle();

    if (existingAdmin) {
      await supabase
        .from('admins')
        .update({
          full_name: member.full_name,
          role: 'OFFICER',
          is_active: true,
          linked_control_number: member.control_number,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingAdmin.id);
    } else {
      const { error: insertErr } = await supabase.from('admins').insert({
        full_name: member.full_name,
        email: member.email,
        password_hash: member.password_hash,
        role: 'OFFICER',
        title: 'Club Officer',
        linked_control_number: member.control_number,
        is_active: true,
      });
      if (insertErr) throw new Error(insertErr.message);
    }

    return res.json({
      message: `${member.full_name} (${member.control_number}) is now a Club Officer!`,
    });
  } catch (err) {
    console.error('[Make Officer Error]', err);
    return res.status(500).json({ message: 'Failed to promote member to Officer' });
  }
});

// PATCH /api/admin/members/:id/deactivate
router.patch('/members/:id/deactivate', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data: member, error } = await supabase
      .from('members')
      .update({ status: 'DEACTIVATED', updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }
    return res.json({
      message: `Member ${member.control_number} deactivated. Control Number remains permanently retired.`,
      member: mapMemberRow(member, { includePrivate: true }),
    });
  } catch {
    return res.status(500).json({ message: 'Failed to deactivate member' });
  }
});

// DELETE /api/admin/members/:id
router.delete('/members/:id', requireRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const { data: deleted, error } = await supabase
      .from('members')
      .delete()
      .eq('id', req.params.id)
      .select('control_number')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!deleted) {
      return res.status(404).json({ message: 'Member not found' });
    }
    return res.json({
      message: `Member ${deleted.control_number} deleted. Control Number will never be reassigned.`,
    });
  } catch {
    return res.status(500).json({ message: 'Failed to delete member' });
  }
});

// ---- Admin Accounts Management (SUPER_ADMIN only) ----
router.get('/accounts', requireRoles('SUPER_ADMIN'), async (_req, res) => {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .order('role', { ascending: true })
      .order('full_name', { ascending: true });

    if (error) throw new Error(error.message);

    const linkedCodes = (data || [])
      .map((a) => a.linked_control_number)
      .filter(Boolean);

    let memberNames = {};
    if (linkedCodes.length > 0) {
      const { data: members } = await supabase
        .from('members')
        .select('control_number, full_name')
        .in('control_number', linkedCodes);
      for (const m of members || []) {
        memberNames[m.control_number] = m.full_name;
      }
    }

    return res.json({
      admins: (data || []).map((row) => ({
        ...mapAdminRow(row),
        fullName:
          (row.linked_control_number && memberNames[row.linked_control_number]) || row.full_name,
      })),
    });
  } catch {
    return res.status(500).json({ message: 'Failed to load admin accounts' });
  }
});

router.post(
  '/accounts',
  requireRoles('SUPER_ADMIN'),
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('email')
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail({ gmail_remove_dots: false }),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('role').isIn(['SUPER_ADMIN', 'OFFICER']).withMessage('Role must be SUPER_ADMIN or OFFICER'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const { data: existing } = await supabase
        .from('admins')
        .select('id')
        .eq('email', req.body.email)
        .maybeSingle();

      if (existing) {
        return res.status(409).json({ message: 'An admin account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(req.body.password, 12);
      const { data: admin, error } = await supabase
        .from('admins')
        .insert({
          full_name: req.body.fullName,
          email: req.body.email,
          password_hash: passwordHash,
          role: req.body.role,
          title:
            req.body.title || (req.body.role === 'SUPER_ADMIN' ? 'Administrator' : 'Club Officer'),
          linked_control_number: req.body.linkedControlNumber || '',
          is_active: true,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return res.status(201).json({ message: 'Admin account created', admin: mapAdminRow(admin) });
    } catch {
      return res.status(500).json({ message: 'Failed to create admin account' });
    }
  }
);

router.patch('/accounts/:id', requireRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    const supabase = getSupabase();
    const updates = { updated_at: new Date().toISOString() };
    if (req.body.fullName !== undefined) updates.full_name = req.body.fullName;
    if (req.body.role !== undefined) updates.role = req.body.role;
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.linkedControlNumber !== undefined)
      updates.linked_control_number = req.body.linkedControlNumber;
    if (req.body.isActive !== undefined) updates.is_active = Boolean(req.body.isActive);

    const { data: admin, error } = await supabase
      .from('admins')
      .update(updates)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found' });
    }
    return res.json({ message: 'Admin account updated', admin: mapAdminRow(admin) });
  } catch {
    return res.status(500).json({ message: 'Failed to update admin account' });
  }
});

// DELETE /api/admin/accounts/:id - Remove Officer/Admin role (member record remains intact)
router.delete('/accounts/:id', requireRoles('SUPER_ADMIN'), async (req, res) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: 'You cannot remove your own active Super Admin account' });
    }
    const supabase = getSupabase();
    const { data: deleted, error } = await supabase
      .from('admins')
      .delete()
      .eq('id', req.params.id)
      .select('full_name')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!deleted) {
      return res.status(404).json({ message: 'Admin account not found' });
    }
    return res.json({
      message: `${deleted.full_name} removed from Officer/Admin role (now a regular Member).`,
    });
  } catch {
    return res.status(500).json({ message: 'Failed to remove admin/officer account' });
  }
});

export default router;
