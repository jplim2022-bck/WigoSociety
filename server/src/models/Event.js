import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Event location is required'],
      trim: true,
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true,
    },
    category: {
      type: String,
      enum: ['Car Meet', 'Fun Run', 'Charity Drive', 'Track Day', 'Tech Clinic', 'General Assembly'],
      default: 'Car Meet',
    },
    chapter: {
      type: String,
      default: 'All Chapters',
      trim: true,
    },
    status: {
      type: String,
      enum: ['UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED'],
      default: 'UPCOMING',
    },
    coverImage: {
      type: String,
      default: '',
    },
    createdBy: {
      type: String,
      default: 'WIGO SOCIETY Admin',
    },
  },
  {
    timestamps: true,
    collection: 'events',
  }
);

const Event = mongoose.model('Event', eventSchema);

export default Event;

