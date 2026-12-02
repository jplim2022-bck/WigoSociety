import express from 'express';
import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { generateNextControlNumber } from '../utils/seed.js';
import { generateMemberQrDataUrl } from '../utils/qr.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { mapMemberRow } from '../utils/mappers.js';

const router = express.Router();

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email address is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const { email, password, portal } = req.body;
      const supabase = getSupabase();

      if (portal !== 'member') {
        const { data: admin } = await supabase
          .from('admins')
          .select('*')
          .eq('email', email)
          .maybeSingle();

        if (admin) {
          if (!admin.is_active) {
            return res.status(403).json({ message: 'This administrator account is disabled' });
          }
          const valid = await bcrypt.compare(password, admin.password_hash);
          if (!valid) {
            return res.status(401).json({ message: 'Invalid email or password' });
          }

          await supabase
            .from('admins')
            .update({ last_login_at: new Date().toISOString() })
            .eq('id', admin.id);

          const token = signToken({
            id: admin.id,
            userType: 'ADMIN',
            role: admin.role,
          });

          return res.json({
            token,
            user: {
              id: admin.id,
              userType: 'ADMIN',
              role: admin.role,
              fullName: admin.full_name,
              email: admin.email,
              title: admin.title,
              linkedControlNumber: admin.linked_control_number,
            },
          });
        }
      }

      const { data: member } = await supabase
        .from('members')
        .select('*')
        .eq('email', email)
        .maybeSingle();

      if (!member) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      if (member.status === 'PENDING') {
        return res.status(403).json({
          message:
            'Your membership application is still pending Officer/Admin approval. Please wait for confirmation.',
        });
      }
      if (member.status === 'DEACTIVATED') {
        return res.status(403).json({
          message: 'Your membership is deactivated. Please contact a WIGO SOCIETY officer.',
        });
      }

      const valid = await bcrypt.compare(password, member.password_hash);
      if (!valid) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const token = signToken({
        id: member.id,
        userType: 'MEMBER',
        role: 'MEMBER',
        controlNumber: member.control_number,
      });

      return res.json({
        token,
        user: {
          ...mapMemberRow(member, { includePrivate: true }),
          userType: 'MEMBER',
          role: 'MEMBER',
        },
      });
    } catch (err) {
      console.error('[Auth Login Error]', err);
      return res.status(500).json({ message: 'Login failed due to a server error' });
    }
  }
);

// POST /api/auth/register
router.post(
  '/register',
  [
    body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
    body('phone').trim().notEmpty().withMessage('Contact number is required'),
    body('cityProvince').optional().trim(),
    body('vehicle.variant').trim().notEmpty().withMessage('Toyota Wigo variant is required'),
    body('vehicle.year').isInt({ min: 2012, max: 2030 }).withMessage('Valid vehicle year is required'),
    body('vehicle.color').trim().notEmpty().withMessage('Vehicle color is required'),
    body('vehicle.plateNumber').trim().notEmpty().withMessage('Plate number is required'),
    body('emergency.contactPerson').trim().notEmpty().withMessage('Emergency contact person is required'),
    body('emergency.relationship').trim().notEmpty().withMessage('Emergency relationship is required'),
    body('emergency.contactNumber').trim().notEmpty().withMessage('Emergency contact number is required'),
    body('dpaConsent')
      .custom((val) => val === true)
      .withMessage('You must accept the Philippine Data Privacy Act (RA 10173) consent to register'),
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
        cityProvince,
        homeAddress,
        profilePicture,
        vehicle,
        emergency,
      } = req.body;

      const resolvedLocation = (cityProvince || vehicle?.chapter || homeAddress || 'Philippines').trim();

      const { data: existing } = await supabase
        .from('members')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists' });
      }

      const controlNumber = await generateNextControlNumber();
      const passwordHash = await bcrypt.hash(password, 12);
      const { qrDataUrl } = await generateMemberQrDataUrl(controlNumber);

      const { data: member, error: insertErr } = await supabase
        .from('members')
        .insert({
          control_number: controlNumber,
          full_name: fullName,
          email,
          password_hash: passwordHash,
          phone,
          home_address: homeAddress || resolvedLocation,
          profile_picture: profilePicture || '',
          vehicle_make: 'Toyota',
          vehicle_model: 'Wigo',
          vehicle_variant: vehicle.variant,
          vehicle_year: Number(vehicle.year),
          vehicle_color: vehicle.color,
          vehicle_plate_number: vehicle.plateNumber.toUpperCase(),
          vehicle_chapter: resolvedLocation,
          vehicle_image: vehicle.image || '',
          status: 'PENDING',
          sticker_issued: false,
          qr_data_url: qrDataUrl,
          dpa_consent_accepted: true,
          dpa_consent_accepted_at: new Date().toISOString(),
          dpa_consent_version: 'RA-10173-v1',
        })
        .select('*')
        .single();

      if (insertErr) {
        throw new Error(insertErr.message);
      }

      await supabase.from('emergency_contacts').insert({
        member_id: member.id,
        control_number: controlNumber,
        contact_person: emergency.contactPerson,
        relationship: emergency.relationship,
        contact_number: emergency.contactNumber,
        blood_type: emergency.bloodType || 'Unspecified',
        medical_conditions: emergency.medicalConditions || 'None declared',
        notes: emergency.notes || '',
        last_updated_by: 'Member Registration',
      });

      return res.status(201).json({
        pendingApproval: true,
        controlNumber,
        message:
          'Application submitted! Please wait for an Officer or Super Admin to approve your membership before logging in.',
      });
    } catch (err) {
      console.error('[Auth Register Error]', err);
      return res.status(500).json({ message: 'Registration failed' });
    }
  }
);

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  try {
    if (req.user.userType === 'ADMIN') {
      return res.json({ user: req.user });
    }

    const supabase = getSupabase();
    const { data: member } = await supabase
      .from('members')
      .select('*')
      .eq('id', req.user.id)
      .maybeSingle();

    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    return res.json({
      user: {
        ...mapMemberRow(member, { includePrivate: true }),
        userType: 'MEMBER',
        role: 'MEMBER',
      },
    });
  } catch {
    return res.status(500).json({ message: 'Failed to load profile' });
  }
});

export default router;
