import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const memberSchema = new mongoose.Schema(
  {
    controlNumber: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      match: /^WS-\d{4,}$/,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    phone: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
    },
    homeAddress: {
      type: String,
      required: [true, 'Home address is required'],
      trim: true,
    },
    profilePicture: {
      type: String,
      default: '',
    },
    vehicle: {
      make: { type: String, default: 'Toyota', trim: true },
      model: { type: String, default: 'Wigo', trim: true },
      variant: { type: String, default: '1.0 G AT', trim: true },
      year: { type: Number, min: 2012, max: 2030, default: 2023 },
      color: { type: String, default: 'Silver Metallic', trim: true },
      plateNumber: { type: String, trim: true, uppercase: true, default: '' },
      chapter: { type: String, default: 'Metro Manila', trim: true },
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'PENDING', 'INACTIVE', 'DEACTIVATED'],
      default: 'ACTIVE',
      index: true,
    },
    stickerIssued: {
      type: Boolean,
      default: true,
    },
    qrDataUrl: {
      type: String,
      default: '',
    },
    dpaConsent: {
      accepted: { type: Boolean, required: true },
      acceptedAt: { type: Date, default: Date.now },
      version: { type: String, default: 'RA-10173-v1' },
    },
    dateRegistered: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'members',
  }
);

memberSchema.methods.comparePassword = async function comparePassword(plainText) {
  return bcrypt.compare(plainText, this.passwordHash);
};

memberSchema.statics.hashPassword = async function hashPassword(plainText) {
  return bcrypt.hash(plainText, 12);
};

const Member = mongoose.model('Member', memberSchema);

export default Member;

