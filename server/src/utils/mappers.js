export function mapMemberRow(row, { includePrivate = true } = {}) {
  if (!row) return null;
  const base = {
    _id: row.id,
    id: row.id,
    controlNumber: row.control_number,
    fullName: row.full_name,
    profilePicture: row.profile_picture,
    vehicle: {
      make: row.vehicle_make,
      model: row.vehicle_model,
      variant: row.vehicle_variant,
      year: row.vehicle_year,
      color: row.vehicle_color,
      plateNumber: row.vehicle_plate_number,
      chapter: row.vehicle_chapter,
      image: row.vehicle_image || '',
    },
    status: row.status,
    stickerIssued: row.sticker_issued,
    isOg: Boolean(row.is_og),
    dateRegistered: row.date_registered,
    createdAt: row.created_at,
  };

  if (includePrivate) {
    base.email = row.email;
    base.phone = row.phone;
    base.homeAddress = row.home_address;
    base.qrDataUrl = row.qr_data_url;
  }

  return base;
}

export function mapEmergencyRow(row, memberRow = null) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    member: memberRow ? mapMemberRow(memberRow, { includePrivate: true }) : row.member_id,
    controlNumber: row.control_number,
    contactPerson: row.contact_person,
    relationship: row.relationship,
    contactNumber: row.contact_number,
    bloodType: row.blood_type,
    medicalConditions: row.medical_conditions,
    notes: row.notes,
    lastUpdatedBy: row.last_updated_by,
    updatedAt: row.updated_at,
  };
}

export function mapAdminRow(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    title: row.title,
    linkedControlNumber: row.linked_control_number,
    isActive: row.is_active,
    lastLoginAt: row.last_login_at,
  };
}

export function mapEventRow(row) {
  if (!row) return null;
  const isPast = new Date(row.event_date).getTime() < Date.now();
  const effectiveStatus =
    row.status === 'UPCOMING' && isPast ? 'DONE' : row.status === 'COMPLETED' ? 'DONE' : row.status;

  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    description: row.description,
    location: row.location,
    eventDate: row.event_date,
    category: row.category,
    chapter: row.chapter,
    status: effectiveStatus,
    coverImage: row.cover_image,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export function mapAnnouncementRow(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    content: row.content,
    priority: row.priority,
    pinned: row.pinned,
    publishedAt: row.published_at,
    authorName: row.author_name,
  };
}


export function mapPartnerRow(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    category: row.category,
    tier: row.tier,
    location: row.location,
    discountOffer: row.discount_offer,
    perks: row.perks,
    contactInfo: row.contact_info,
    mapUrl: row.map_url,
    isActive: row.is_active,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}
