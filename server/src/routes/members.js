import express from 'express';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { generateMemberQrDataUrl, getClientBaseUrl } from '../utils/qr.js';
import { mapEmergencyRow, mapMemberRow } from '../utils/mappers.js';

const router = express.Router();

// GET /api/members - Searchable member directory (authenticated members & admins)
router.get('/', requireAuth, async (req, res) => {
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
        `full_name.ilike.%${term}%,control_number.ilike.%${term}%,vehicle_variant.ilike.%${term}%,vehicle_chapter.ilike.%${term}%,vehicle_plate_number.ilike.%${term}%`
      );
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const memberIds = (data || []).map((m) => m.id);
    const controlNumbers = (data || []).map((m) => m.control_number).filter(Boolean);
    let attendanceByMember = {};
    let roleByControl = {};

    if (controlNumbers.length > 0) {
      const { data: adminRows } = await supabase
        .from('admins')
        .select('linked_control_number, role, title')
        .eq('is_active', true)
        .in('linked_control_number', controlNumbers);
      for (const a of adminRows || []) {
        roleByControl[a.linked_control_number] = { role: a.role, title: a.title || '' };
      }
    }

    if (memberIds.length > 0) {
      const { data: attRows } = await supabase
        .from('event_attendance')
        .select('member_id, checked_in_at, event:events(id, title, event_date, category)')
        .in('member_id', memberIds)
        .order('checked_in_at', { ascending: false });

      for (const row of attRows || []) {
        if (!attendanceByMember[row.member_id]) attendanceByMember[row.member_id] = [];
        if (row.event) {
          attendanceByMember[row.member_id].push({
            id: row.event.id,
            title: row.event.title,
            eventDate: row.event.event_date,
            category: row.event.category,
            checkedInAt: row.checked_in_at,
          });
        }
      }
    }

    return res.json({
      members: (data || []).map((row) => {
        const info = roleByControl[row.control_number];
        const titleLower = (info?.title || '').toLowerCase();
        const isVP = titleLower.includes('vice president');
        const isPres = info?.role === 'SUPER_ADMIN' && titleLower.includes('president') && !isVP;
        return {
          ...mapMemberRow(row, { includePrivate: false }),
          isOfficer: Boolean(row.is_og) || info?.role === 'OFFICER' || titleLower === 'og',
          isPresident: isPres,
          isVicePresident: Boolean(isVP),
          attendedMeets: attendanceByMember[row.id] || [],
        };
      }),
    });
  } catch (err) {
    console.error('[Members List Error]', err);
    return res.status(500).json({ message: 'Failed to load member directory' });
  }
});

// GET /api/members/me/card
router.get('/me/card', requireAuth, async (req, res) => {
  try {
    const supabase = getSupabase();
    let member = null;

    if (req.user.userType === 'MEMBER') {
      const { data } = await supabase
        .from('members')
        .select('*')
        .eq('id', req.user.id)
        .maybeSingle();
      member = data;
    } else if (req.user.linkedControlNumber) {
      const { data } = await supabase
        .from('members')
        .select('*')
        .eq('control_number', req.user.linkedControlNumber)
        .maybeSingle();
      member = data;
    }

    if (!member) {
      return res.status(404).json({ message: 'No linked member card found for this account' });
    }

    if (!member.qr_data_url) {
      const { qrDataUrl } = await generateMemberQrDataUrl(
        member.control_number,
        getClientBaseUrl(req)
      );
      await supabase.from('members').update({ qr_data_url: qrDataUrl }).eq('id', member.id);
      member.qr_data_url = qrDataUrl;
    }

    const { data: emergency } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('member_id', member.id)
      .maybeSingle();

    return res.json({
      member: mapMemberRow(member, { includePrivate: true }),
      emergency: mapEmergencyRow(emergency),
    });
  } catch {
    return res.status(500).json({ message: 'Failed to load digital member ID' });
  }
});

// GET /api/members/me/attendance - Meets attended by the logged-in member
router.get('/me/attendance', requireAuth, async (req, res) => {
  try {
    const supabase = getSupabase();
    let memberId = req.user.userType === 'MEMBER' ? req.user.id : null;

    if (!memberId && req.user.linkedControlNumber) {
      const { data: linked } = await supabase
        .from('members')
        .select('id')
        .eq('control_number', req.user.linkedControlNumber)
        .maybeSingle();
      memberId = linked?.id || null;
    }

    if (!memberId) {
      return res.json({ attendance: [] });
    }

    const { data, error } = await supabase
      .from('event_attendance')
      .select('id, checked_in_at, checked_in_by, event:events(id, title, location, event_date, category, chapter)')
      .eq('member_id', memberId)
      .order('checked_in_at', { ascending: false });

    if (error) throw new Error(error.message);
    return res.json({ attendance: data || [] });
  } catch {
    return res.status(500).json({ message: 'Failed to load attendance history' });
  }
});

// PUT /api/members/me
router.put(
  '/me',
  requireAuth,
  [
    body('phone').optional().trim().notEmpty().withMessage('Phone cannot be empty'),
    body('homeAddress').optional().trim().notEmpty().withMessage('Address cannot be empty'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      let member = null;

      if (req.user.userType === 'MEMBER') {
        const { data } = await supabase
          .from('members')
          .select('*')
          .eq('id', req.user.id)
          .maybeSingle();
        member = data;
      } else if (req.user.linkedControlNumber) {
        const { data } = await supabase
          .from('members')
          .select('*')
          .eq('control_number', req.user.linkedControlNumber)
          .maybeSingle();
        member = data;
      }

      if (!member) {
        return res.status(404).json({ message: 'No linked member profile found for this account' });
      }

      const { phone, homeAddress, profilePicture, vehicle, emergency } = req.body;
      const updates = { updated_at: new Date().toISOString() };
      if (phone !== undefined) updates.phone = phone;
      if (homeAddress !== undefined) {
        updates.home_address = homeAddress;
        if (!vehicle?.chapter) {
          updates.vehicle_chapter = homeAddress;
        }
      }
      if (profilePicture !== undefined) updates.profile_picture = profilePicture;
      if (vehicle) {
        if (vehicle.variant) updates.vehicle_variant = vehicle.variant;
        if (vehicle.year) updates.vehicle_year = Number(vehicle.year);
        if (vehicle.color) updates.vehicle_color = vehicle.color;
        if (vehicle.plateNumber) updates.vehicle_plate_number = vehicle.plateNumber.toUpperCase();
        if (vehicle.chapter) updates.vehicle_chapter = vehicle.chapter;
        if (vehicle.image !== undefined) updates.vehicle_image = vehicle.image;
      }

      const { data: updatedMember, error: updateErr } = await supabase
        .from('members')
        .update(updates)
        .eq('id', member.id)
        .select('*')
        .single();

      if (updateErr) throw new Error(updateErr.message);

      let updatedEmergency = null;
      if (emergency) {
        const { data: existingEmerg } = await supabase
          .from('emergency_contacts')
          .select('*')
          .eq('member_id', member.id)
          .maybeSingle();

        const emergPayload = {
          member_id: member.id,
          control_number: member.control_number,
          contact_person: emergency.contactPerson ?? existingEmerg?.contact_person ?? 'Unspecified',
          relationship: emergency.relationship ?? existingEmerg?.relationship ?? 'Unspecified',
          contact_number: emergency.contactNumber ?? existingEmerg?.contact_number ?? updatedMember.phone,
          blood_type: emergency.bloodType ?? existingEmerg?.blood_type ?? 'Unspecified',
          medical_conditions:
            emergency.medicalConditions ?? existingEmerg?.medical_conditions ?? 'None declared',
          notes: emergency.notes ?? existingEmerg?.notes ?? '',
          last_updated_by: updatedMember.full_name,
          updated_at: new Date().toISOString(),
        };

        const { data: savedEmerg } = await supabase
          .from('emergency_contacts')
          .upsert(emergPayload, { onConflict: 'member_id' })
          .select('*')
          .single();
        updatedEmergency = savedEmerg;
      }

      return res.json({
        message: 'Profile updated successfully',
        member: mapMemberRow(updatedMember, { includePrivate: true }),
        emergency: mapEmergencyRow(updatedEmergency),
      });
    } catch (err) {
      console.error('[Member Self Update Error]', err);
      return res.status(500).json({ message: 'Failed to update profile' });
    }
  }
);

export default router;
