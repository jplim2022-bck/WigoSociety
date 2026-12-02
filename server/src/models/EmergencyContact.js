import mongoose from 'mongoose';

const emergencyContactSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: true,
      unique: true,
      index: true,
    },
    controlNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    contactPerson: {
      type: String,
      required: [true, 'Emergency contact person is required'],
      trim: true,
    },
    relationship: {
      type: String,
      required: [true, 'Relationship is required'],
      trim: true,
    },
    contactNumber: {
      type: String,
      required: [true, 'Emergency contact number is required'],
      trim: true,
    },
    bloodType: {
      type: String,
      trim: true,
      default: 'Unspecified',
    },
    medicalConditions: {
      type: String,
      trim: true,
      default: 'None declared',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    lastUpdatedBy: {
      type: String,
      default: 'Member Self-Service',
    },
  },
  {
    timestamps: true,
    collection: 'emergency_contacts',
  }
);

const EmergencyContact = mongoose.model('EmergencyContact', emergencyContactSchema);

export default EmergencyContact;

