import jwt from 'jsonwebtoken';
import { getSupabase } from '../config/supabase.js';

export function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET || 'wigo_society_dev_secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'wigo_society_dev_secret');
    const supabase = getSupabase();

    if (decoded.userType === 'ADMIN') {
      const { data: admin, error } = await supabase
        .from('admins')
        .select('*')
        .eq('id', decoded.id)
        .maybeSingle();

      if (error || !admin || !admin.is_active) {
        return res.status(401).json({ message: 'Admin account is inactive or not found' });
      }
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
      req.user = {
        id: admin.id,
        userType: 'ADMIN',
        role: admin.role,
        fullName: resolvedName,
        email: admin.email,
        title: admin.title,
        linkedControlNumber: admin.linked_control_number,
      };
      return next();
    }

    if (decoded.userType === 'MEMBER') {
      const { data: member, error } = await supabase
        .from('members')
        .select('*')
        .eq('id', decoded.id)
        .maybeSingle();

      if (error || !member) {
        return res.status(401).json({ message: 'Member account not found' });
      }
      if (member.status === 'DEACTIVATED') {
        return res.status(403).json({ message: 'Membership has been deactivated' });
      }
      req.user = {
        id: member.id,
        userType: 'MEMBER',
        role: 'MEMBER',
        fullName: member.full_name,
        email: member.email,
        controlNumber: member.control_number,
        status: member.status,
      };
      return next();
    }

    return res.status(401).json({ message: 'Invalid token payload' });
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session token' });
  }
}

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Forbidden: insufficient permissions for this resource',
      });
    }
    return next();
  };
}
