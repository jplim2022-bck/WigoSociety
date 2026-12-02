import express from 'express';
import bcrypt from 'bcryptjs';
import dns from 'node:dns/promises';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { body } from 'express-validator';
import { getSupabase } from '../config/supabase.js';
import { generateNextControlNumber } from '../utils/seed.js';
import { generateMemberQrDataUrl, getClientBaseUrl } from '../utils/qr.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validate.js';
import { mapMemberRow } from '../utils/mappers.js';

const router = express.Router();

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email')
      .isEmail()
      .withMessage('Valid email address is required')
      .normalizeEmail({ gmail_remove_dots: false }),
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

          let resolvedName = admin.full_name;
          if (admin.linked_control_number) {
            const { data: linkedMember } = await supabase
              .from('members')
              .select('full_name')
              .eq('control_number', admin.linked_control_number)
              .maybeSingle();
            if (linkedMember?.full_name) {
              resolvedName = linkedMember.full_name;
            }
          }

          return res.json({
            token,
            user: {
              id: admin.id,
              userType: 'ADMIN',
              role: admin.role,
              fullName: resolvedName,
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
    body('email')
      .isEmail()
      .withMessage('Valid email is required')
      .normalizeEmail({ gmail_remove_dots: false }),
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

      // Verify email domain is not disposable/fake and has valid MX mail servers
      const domain = (email.split('@')[1] || '').toLowerCase();
      const blockedDomains = new Set([
        'example.com',
        'test.com',
        'fake.com',
        'mailinator.com',
        'tempmail.com',
        '10minutemail.com',
        'yopmail.com',
      ]);
      if (!domain || blockedDomains.has(domain)) {
        return res.status(400).json({
          message: 'Please enter a real, active email address (e.g. Gmail, Yahoo, Outlook).',
        });
      }
      try {
        const mxRecords = await dns.resolveMx(domain);
        if (!mxRecords || mxRecords.length === 0) {
          return res.status(400).json({
            message: 'Email domain does not have a valid mail server. Please use a real email.',
          });
        }
      } catch {
        return res.status(400).json({
          message: 'Email domain could not be verified. Please use a real, active email address.',
        });
      }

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
      const { qrDataUrl } = await generateMemberQrDataUrl(controlNumber, getClientBaseUrl(req));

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

// POST /api/auth/forgot-password - Send password reset link to member/admin Gmail
router.post(
  '/forgot-password',
  [
    body('email')
      .isEmail()
      .withMessage('Valid email address is required')
      .normalizeEmail({ gmail_remove_dots: false }),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const { email } = req.body;

      const [{ data: member }, { data: admin }] = await Promise.all([
        supabase.from('members').select('id, full_name, email').eq('email', email).maybeSingle(),
        supabase.from('admins').select('id, full_name, email').eq('email', email).maybeSingle(),
      ]);

      const account = member || admin;
      if (!account) {
        return res.status(404).json({ message: 'No account found with that email address.' });
      }

      const resetToken = jwt.sign(
        { email, purpose: 'password_reset' },
        process.env.JWT_SECRET || 'wigo_society_dev_secret',
        { expiresIn: '15m' }
      );

      const clientUrl = getClientBaseUrl(req);
      const resetLink = `${clientUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;

      if (process.env.SMTP_USER && process.env.SMTP_PASS) {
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
          to: email,
          subject: 'WIGO SOCIETY — Password Reset Request',
          html: `
            <div style="font-family: Arial, sans-serif; background: #050811; color: #f1f5f9; padding: 32px; border-radius: 12px;">
              <h2 style="color: #60a5fa; margin-top: 0;">WIGO SOCIETY Password Reset</h2>
              <p>Hi <strong>${account.full_name}</strong>,</p>
              <p>We received a request to reset your WIGO SOCIETY Member Portal password. Click the button below to set a new password (valid for 15 minutes):</p>
              <p style="margin: 24px 0;">
                <a href="${resetLink}" style="background: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">Reset Password</a>
              </p>
              <p style="font-size: 12px; color: #94a3b8;">If you did not request this, you can safely ignore this email.</p>
            </div>
          `,
        });

        return res.json({
          message: `Password reset link sent to ${email}. Please check your Gmail inbox or spam folder.`,
        });
      }

      console.log(`[Password Reset Link for ${email}]: ${resetLink}`);
      return res.json({
        message:
          'SMTP Gmail credentials are not yet set in server/.env. Reset link was logged to the server console for testing.',
      });
    } catch (err) {
      console.error('[Forgot Password Error]', err);
      return res.status(500).json({ message: 'Failed to send password reset email' });
    }
  }
);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const { token, newPassword } = req.body;
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'wigo_society_dev_secret');
      if (decoded.purpose !== 'password_reset' || !decoded.email) {
        return res.status(400).json({ message: 'Invalid or expired reset token' });
      }

      const supabase = getSupabase();
      const passwordHash = await bcrypt.hash(newPassword, 12);

      await Promise.all([
        supabase
          .from('members')
          .update({ password_hash: passwordHash, updated_at: new Date().toISOString() })
          .eq('email', decoded.email),
        supabase
          .from('admins')
          .update({ password_hash: passwordHash, updated_at: new Date().toISOString() })
          .eq('email', decoded.email),
      ]);

      return res.json({
        message: 'Password has been reset successfully! You can now sign in with your new password.',
      });
    } catch {
      return res.status(400).json({ message: 'Reset link is invalid or has expired.' });
    }
  }
);

// POST /api/auth/change-password - Logged-in user changes their own password
router.post(
  '/change-password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long'),
    handleValidationErrors,
  ],
  async (req, res) => {
    try {
      const supabase = getSupabase();
      const { currentPassword, newPassword } = req.body;
      const table = req.user.userType === 'ADMIN' ? 'admins' : 'members';

      const { data: account } = await supabase
        .from(table)
        .select('id, email, password_hash')
        .eq('id', req.user.id)
        .maybeSingle();

      if (!account) {
        return res.status(404).json({ message: 'Account not found' });
      }

      const valid = await bcrypt.compare(currentPassword, account.password_hash);
      if (!valid) {
        return res.status(401).json({ message: 'Current password is incorrect' });
      }

      const newHash = await bcrypt.hash(newPassword, 12);
      await Promise.all([
        supabase
          .from('members')
          .update({ password_hash: newHash, updated_at: new Date().toISOString() })
          .eq('email', account.email),
        supabase
          .from('admins')
          .update({ password_hash: newHash, updated_at: new Date().toISOString() })
          .eq('email', account.email),
      ]);

      return res.json({ message: 'Password updated successfully!' });
    } catch {
      return res.status(500).json({ message: 'Failed to change password' });
    }
  }
);

export default router;
