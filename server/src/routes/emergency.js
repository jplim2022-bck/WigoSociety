import express from 'express';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { mapEmergencyRow } from '../utils/mappers.js';

const router = express.Router();

router.use(requireAuth, requireRoles('SUPER_ADMIN', 'OFFICER'));

// GET /api/emergency
router.get('/', async (req, res) => {
  try {
    const supabase = getSupabase();
    const { q = '' } = req.query;

    const { data, error } = await supabase
      .from('emergency_contacts')
      .select(
        '*, member:members(id, control_number, full_name, phone, home_address, profile_picture, vehicle_make, vehicle_model, vehicle_variant, vehicle_year, vehicle_color, vehicle_plate_number, vehicle_chapter, status)'
      )
      .order('control_number', { ascending: true });

    if (error) throw new Error(error.message);

    const mapped = (data || []).map((row) => mapEmergencyRow(row, row.member));
    const filtered = q.trim()
      ? mapped.filter((rec) => {
          const term = q.trim().toLowerCase();
          return (
            rec.controlNumber.toLowerCase().includes(term) ||
            (rec.member?.fullName || '').toLowerCase().includes(term) ||
            rec.contactPerson.toLowerCase().includes(term) ||
            (rec.member?.vehicle?.plateNumber || '').toLowerCase().includes(term)
          );
        })
      : mapped;

    return res.json({ records: filtered });
  } catch (err) {
    console.error('[Emergency List Error]', err);
    return res.status(500).json({ message: 'Failed to fetch emergency records' });
  }
});

// GET /api/emergency/:controlNumber
router.get('/:controlNumber', async (req, res) => {
  try {
    const supabase = getSupabase();
    const cn = req.params.controlNumber.trim().toUpperCase();

    const { data: row } = await supabase
      .from('emergency_contacts')
      .select(
        '*, member:members(id, control_number, full_name, phone, home_address, profile_picture, vehicle_make, vehicle_model, vehicle_variant, vehicle_year, vehicle_color, vehicle_plate_number, vehicle_chapter, status)'
      )
      .eq('control_number', cn)
      .maybeSingle();

    if (!row) {
      return res.status(404).json({ message: 'Emergency record not found' });
    }

    return res.json({ record: mapEmergencyRow(row, row.member) });
  } catch {
    return res.status(500).json({ message: 'Failed to load emergency record' });
  }
});

// PUT /api/emergency/:controlNumber
router.put(
  '/:controlNumber',
  [
    body('contactPerson').trim().notEmpty().withMessage('Emergency contact person is required'),
    body('relationship').trim().notEmpty().withMessage('Relationship is required'),
    body('contactNumber').trim().notEmpty().withMessage('Emergency contact number is required'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const cn = req.params.controlNumber.trim().toUpperCase();

      const { data: member } = await supabase
        .from('members')
        .select('*')
        .eq('control_number', cn)
        .maybeSingle();

      if (!member) {
        return res.status(404).json({ message: 'Member not found' });
      }

      const { contactPerson, relationship, contactNumber, bloodType, medicalConditions, notes } =
        req.body;

      const { data: updated, error } = await supabase
        .from('emergency_contacts')
        .upsert(
          {
            member_id: member.id,
            control_number: cn,
            contact_person: contactPerson,
            relationship,
            contact_number: contactNumber,
            blood_type: bloodType || 'Unspecified',
            medical_conditions: medicalConditions || 'None declared',
            notes: notes || '',
            last_updated_by: `${req.user.fullName} (${req.user.role})`,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'control_number' }
        )
        .select('*')
        .single();

      if (error) throw new Error(error.message);

      return res.json({
        message: 'Emergency record updated',
        record: mapEmergencyRow(updated, member),
      });
    } catch {
      return res.status(500).json({ message: 'Failed to update emergency record' });
    }
  }
);

export default router;
