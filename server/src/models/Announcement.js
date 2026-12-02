import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      maxlength: 160,
    },
    content: {
      type: String,
      required: [true, 'Announcement content is required'],
      trim: true,
    },
    priority: {
      type: String,
      enum: ['NORMAL', 'IMPORTANT', 'URGENT'],
      default: 'NORMAL',
    },
    pinned: {
      type: Boolean,
      default: false,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    authorName: {
      type: String,
      default: 'WIGO SOCIETY Secretariat',
    },
  },
  {
    timestamps: true,
    collection: 'announcements',
  }
);

const Announcement = mongoose.model('Announcement', announcementSchema);

export default Announcement;

